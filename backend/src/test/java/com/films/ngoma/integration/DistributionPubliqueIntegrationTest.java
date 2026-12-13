package com.films.ngoma.integration;

import com.films.ngoma.enums.StatutFilm;
import com.films.ngoma.repository.FilmRepository;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * La distribution saisie au back-office apparaît sur la fiche publique, dans l'ordre saisi.
 * Activé si NGOMA_TEST_DB_URL est défini ; tout est annulé en fin de test.
 */
@SpringBootTest(properties = "spring.datasource.url=${NGOMA_TEST_DB_URL}")
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("dev")
@EnabledIfEnvironmentVariable(named = "NGOMA_TEST_DB_URL", matches = ".+")
@WithMockUser(username = "test-admin", roles = "ADMIN")
class DistributionPubliqueIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private FilmRepository filmRepository;

	@Test
	void laFichePubliqueAfficheLaDistribution() throws Exception {
		long id = filmRepository.findBySlugAndStatut("lagos-express", StatutFilm.PUBLIE).orElseThrow().getId();
		mockMvc.perform(put("/ws/admin/film/" + id + "/distribution").contentType(MediaType.APPLICATION_JSON).content("""
						[{"nom": "Zz Réalisatrice", "fonction": "REALISATEUR"},
						 {"nom": "Zz Acteur Principal", "fonction": "ACTEUR", "role": "Le chauffeur"},
						 {"nom": "Zz Actrice", "fonction": "ACTEUR"}]
						"""))
				.andExpect(status().isOk());

		mockMvc.perform(get("/ws/film/lagos-express"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.distribution.length()").value(3))
				.andExpect(jsonPath("$.distribution[0].nom").value("Zz Réalisatrice"))
				.andExpect(jsonPath("$.distribution[0].fonctionLibelle").value("Réalisateur"))
				.andExpect(jsonPath("$.distribution[1].role").value("Le chauffeur"))
				.andExpect(jsonPath("$.distribution[2].fonction").value("ACTEUR"));
	}
}
