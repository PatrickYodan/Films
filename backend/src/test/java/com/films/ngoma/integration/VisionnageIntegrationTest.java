package com.films.ngoma.integration;

import com.films.ngoma.domain.Film;
import com.films.ngoma.domain.Utilisateur;
import com.films.ngoma.repository.FilmRepository;
import com.films.ngoma.repository.GenreRepository;
import com.films.ngoma.repository.UtilisateurRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Reprise de lecture (film et épisodes d'une série) sur une vraie base PostgreSQL.
 * Activé si NGOMA_TEST_DB_URL est défini ; tout est annulé en fin de test.
 */
@SpringBootTest(properties = "spring.datasource.url=${NGOMA_TEST_DB_URL}")
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("dev")
@EnabledIfEnvironmentVariable(named = "NGOMA_TEST_DB_URL", matches = ".+")
@WithMockUser(username = "test-admin", roles = "ADMIN")
class VisionnageIntegrationTest {

	private static final String SPECTATEUR = "test-visionnage@ngoma.test";

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private FilmRepository filmRepository;

	@Autowired
	private GenreRepository genreRepository;

	@Autowired
	private UtilisateurRepository utilisateurRepository;

	@BeforeEach
	void spectateur() {
		utilisateurRepository.saveAndFlush(new Utilisateur("Test Visionnage", SPECTATEUR, null, "inutilise"));
	}

	private static MockHttpServletRequestBuilder spectateur(MockHttpServletRequestBuilder requete) {
		return requete.with(user(SPECTATEUR).roles("ABONNE"));
	}

	private void enregistrer(String slug, String corps) throws Exception {
		mockMvc.perform(spectateur(put("/ws/visionnage/" + slug)).contentType(MediaType.APPLICATION_JSON).content(corps))
				.andExpect(status().isNoContent());
	}

	private String json(MockHttpServletRequestBuilder requete, String corps) throws Exception {
		return mockMvc.perform(requete.contentType(MediaType.APPLICATION_JSON).content(corps))
				.andExpect(status().is2xxSuccessful())
				.andReturn().getResponse().getContentAsString();
	}

	@Test
	void positionDUnFilm() throws Exception {
		mockMvc.perform(spectateur(get("/ws/visionnage/lagos-express"))).andExpect(status().isNoContent());

		enregistrer("lagos-express", "{\"positionSecondes\": 120, \"termine\": false}");
		enregistrer("lagos-express", "{\"positionSecondes\": 300, \"termine\": false}");

		mockMvc.perform(spectateur(get("/ws/visionnage/lagos-express")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.positionSecondes").value(300))
				.andExpect(jsonPath("$.termine").value(false))
				.andExpect(jsonPath("$.episodeId").doesNotExist());

		// Position invalide refusée, film inconnu en 404
		mockMvc.perform(spectateur(put("/ws/visionnage/lagos-express")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"positionSecondes\": -5, \"termine\": false}")).andExpect(status().isBadRequest());
		mockMvc.perform(spectateur(get("/ws/visionnage/film-qui-n-existe-pas"))).andExpect(status().isNotFound());
	}

	@Test
	void positionParEpisodeDUneSerie() throws Exception {
		long genre = genreRepository.findAll().get(0).getId();
		String fiche = json(post("/ws/admin/film"), """
				{"titre": "Zz Série Reprise", "type": "SERIE", "synopsis": "Essai", "genreIds": [%d],
				 "paysCodes": ["CI"], "gratuit": true, "exclusivite": false, "telechargeable": false}
				""".formatted(genre));
		long filmId = ((Number) JsonPath.read(fiche, "$.id")).longValue();
		String base = "/ws/admin/film/" + filmId;
		fiche = json(post(base + "/saisons"), "{}");
		long saisonId = ((Number) JsonPath.read(fiche, "$.saisons[0].id")).longValue();
		json(post(base + "/saisons/" + saisonId + "/episodes"), "{\"titre\": \"Un\", \"dureeMinutes\": 42, \"gratuit\": false}");
		fiche = json(post(base + "/saisons/" + saisonId + "/episodes"), "{\"titre\": \"Deux\", \"dureeMinutes\": 42, \"gratuit\": false}");
		long e1 = ((Number) JsonPath.read(fiche, "$.saisons[0].episodes[0].id")).longValue();
		long e2 = ((Number) JsonPath.read(fiche, "$.saisons[0].episodes[1].id")).longValue();
		for (long e : new long[]{e1, e2}) {
			json(put(base + "/episodes/" + e + "/videos"),
					"[{\"qualite\": \"STANDARD_480P\", \"cheminHls\": \"https://cdn.exemple.com/zz-" + e + ".m3u8\"}]");
		}
		Film film = filmRepository.findById(filmId).orElseThrow();
		film.changerAffiche("https://cdn.exemple.com/affiche.jpg");
		film.changerBandeau("https://cdn.exemple.com/bandeau.jpg");
		film.publier();
		filmRepository.saveAndFlush(film);
		String slug = film.getSlug();

		// Pour une série, l'épisode est obligatoire et doit appartenir à la série
		mockMvc.perform(spectateur(put("/ws/visionnage/" + slug)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"positionSecondes\": 10, \"termine\": false}")).andExpect(status().isNotFound());
		mockMvc.perform(spectateur(put("/ws/visionnage/" + slug)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"episodeId\": 999999, \"positionSecondes\": 10, \"termine\": false}")).andExpect(status().isNotFound());

		enregistrer(slug, "{\"episodeId\": " + e1 + ", \"positionSecondes\": 2500, \"termine\": true}");
		enregistrer(slug, "{\"episodeId\": " + e2 + ", \"positionSecondes\": 90, \"termine\": false}");

		// Sans épisode : le dernier regardé ; avec : la position de cet épisode
		mockMvc.perform(spectateur(get("/ws/visionnage/" + slug)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.episodeId").value(e2))
				.andExpect(jsonPath("$.positionSecondes").value(90));
		mockMvc.perform(spectateur(get("/ws/visionnage/" + slug).param("episodeId", String.valueOf(e1))))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.termine").value(true))
				.andExpect(jsonPath("$.positionSecondes").value(2500));
	}
}
