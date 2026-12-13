package com.films.ngoma.integration;

import com.jayway.jsonpath.DocumentContext;
import com.jayway.jsonpath.JsonPath;
import com.films.ngoma.domain.Pass;
import com.films.ngoma.repository.PassRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Gestion des pass sur une vraie base PostgreSQL (activé seulement si NGOMA_TEST_DB_URL est défini).
 * Chaque test est annulé en fin d'exécution (@Transactional).
 */
@SpringBootTest(properties = "spring.datasource.url=${NGOMA_TEST_DB_URL}")
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("dev")
@EnabledIfEnvironmentVariable(named = "NGOMA_TEST_DB_URL", matches = ".+")
@WithMockUser(username = "test-admin", roles = "ADMIN")
class AdminPassIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private PassRepository passRepository;

	private static String edition(String nom, int prix, boolean actif, Long version) {
		return """
				{"nom": "%s", "dureeHeures": 72, "prixFcfa": %d, "ecransMax": 2, "qualiteMax": "STANDARD_480P",
				 "etiquette": "  ", "description": "3 jours d'accès", "actif": %s, "version": %s}
				""".formatted(nom, prix, actif, version);
	}

	private DocumentContext creer(String nom, boolean actif) throws Exception {
		String reponse = mockMvc.perform(post("/ws/admin/pass").contentType(MediaType.APPLICATION_JSON).content(edition(nom, 500, actif, null)))
				.andExpect(status().isCreated())
				.andReturn().getResponse().getContentAsString();
		return JsonPath.parse(reponse);
	}

	@Test
	void creationCodeUniqueEtVisibiliteSelonMiseEnVente() throws Exception {
		DocumentContext cache = creer("Pass Zz Essai", false);
		assertThat(cache.read("$.code", String.class)).isEqualTo("PASS_ZZ_ESSAI");
		assertThat(cache.read("$.etiquette") == null).isTrue();
		assertThat(cache.read("$.supprimable", Boolean.class)).isTrue();
		mockMvc.perform(get("/ws/pass/lister")).andExpect(jsonPath("$[*].code", not(hasItem("PASS_ZZ_ESSAI"))));

		DocumentContext visible = creer("Pass Zz Essai", true);
		assertThat(visible.read("$.code", String.class)).isEqualTo("PASS_ZZ_ESSAI_2");
		mockMvc.perform(get("/ws/pass/lister")).andExpect(jsonPath("$[*].code", hasItem("PASS_ZZ_ESSAI_2")));

		mockMvc.perform(post("/ws/admin/pass/{id}/activer", cache.read("$.id", Long.class)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.actif").value(true));
		mockMvc.perform(get("/ws/admin/pass/lister")).andExpect(jsonPath("$[*].code", hasItem("PASS_ZZ_ESSAI")));
	}

	@Test
	void modificationAvecVerrouOptimiste() throws Exception {
		DocumentContext pass = creer("Pass Zz Modif", true);
		long id = pass.read("$.id", Long.class);
		long version = pass.read("$.version", Long.class);

		mockMvc.perform(put("/ws/admin/pass/{id}", id).contentType(MediaType.APPLICATION_JSON).content(edition("Pass Zz Modifié", 750, true, version)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.prixFcfa").value(750))
				.andExpect(jsonPath("$.code").value("PASS_ZZ_MODIF"));

		mockMvc.perform(put("/ws/admin/pass/{id}", id).contentType(MediaType.APPLICATION_JSON).content(edition("Pass Zz Conflit", 800, true, version)))
				.andExpect(status().isConflict());
	}

	@Test
	void suppressionSeulementSiJamaisVendu() throws Exception {
		DocumentContext pass = creer("Pass Zz Suppr", false);
		mockMvc.perform(delete("/ws/admin/pass/{id}", pass.read("$.id", Long.class))).andExpect(status().isNoContent());
		assertThat(passRepository.existsByCode("PASS_ZZ_SUPPR")).isFalse();
	}

	@Test
	void auMoinsUnPassResteEnVente() throws Exception {
		var enVente = passRepository.findByActifTrueOrderByDureeHeuresAsc();
		for (Pass p : enVente.subList(1, enVente.size())) {
			mockMvc.perform(post("/ws/admin/pass/{id}/desactiver", p.getId())).andExpect(status().isOk());
		}
		mockMvc.perform(post("/ws/admin/pass/{id}/desactiver", enVente.get(0).getId()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value(7204));
	}
}
