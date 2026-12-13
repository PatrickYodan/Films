package com.films.ngoma.integration;

import com.films.ngoma.domain.Film;
import com.films.ngoma.domain.Utilisateur;
import com.films.ngoma.repository.FilmRepository;
import com.films.ngoma.repository.GenreRepository;
import com.films.ngoma.repository.UtilisateurRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Séries de bout en bout sur une vraie base PostgreSQL : back-office (saisons, épisodes, vidéos),
 * fiche publique et lecture (épisode gratuit, épisode payant, épisode suivant).
 * Activé si NGOMA_TEST_DB_URL est défini ; tout est annulé en fin de test.
 */
@SpringBootTest(properties = "spring.datasource.url=${NGOMA_TEST_DB_URL}")
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("dev")
@EnabledIfEnvironmentVariable(named = "NGOMA_TEST_DB_URL", matches = ".+")
@WithMockUser(username = "test-admin", roles = "ADMIN")
class SerieApiIntegrationTest {

	private static final String SPECTATEUR = "test-serie@ngoma.test";

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private FilmRepository filmRepository;

	@Autowired
	private GenreRepository genreRepository;

	@Autowired
	private UtilisateurRepository utilisateurRepository;

	private String json(MockHttpServletRequestBuilder requete, String corps) throws Exception {
		return executer(requete.contentType(MediaType.APPLICATION_JSON).content(corps))
				.andExpect(status().is2xxSuccessful())
				.andReturn().getResponse().getContentAsString();
	}

	private ResultActions executer(MockHttpServletRequestBuilder requete) throws Exception {
		return mockMvc.perform(requete);
	}

	private static long id(String reponse, String chemin) {
		return ((Number) JsonPath.read(reponse, chemin)).longValue();
	}

	private static String episode(String titre, boolean gratuit) {
		return "{\"titre\": \"" + titre + "\", \"dureeMinutes\": 42, \"gratuit\": " + gratuit + "}";
	}

	@Test
	void parcoursCompletDUneSerie() throws Exception {
		// 1. Back-office : la série, une saison, trois épisodes (le premier offert)
		long genre = genreRepository.findAll().get(0).getId();
		String fiche = json(post("/ws/admin/film"), """
				{"titre": "Zz Série API", "type": "SERIE", "synopsis": "Une série d'essai", "genreIds": [%d],
				 "paysCodes": ["CI"], "gratuit": false, "exclusivite": false, "telechargeable": false}
				""".formatted(genre));
		long filmId = id(fiche, "$.id");
		String base = "/ws/admin/film/" + filmId;

		fiche = json(post(base + "/saisons"), "{\"annee\": 2026}");
		long saisonId = id(fiche, "$.saisons[0].id");
		json(post(base + "/saisons/" + saisonId + "/episodes"), episode("Pilote", true));
		json(post(base + "/saisons/" + saisonId + "/episodes"), episode("Deuxième", false));
		fiche = json(post(base + "/saisons/" + saisonId + "/episodes"), episode("Troisième", false));
		long e1 = id(fiche, "$.saisons[0].episodes[0].id");
		long e2 = id(fiche, "$.saisons[0].episodes[1].id");
		long e3 = id(fiche, "$.saisons[0].episodes[2].id");

		executer(post(base + "/episodes/" + e3 + "/deplacer").param("position", "1"))
				.andExpect(jsonPath("$.saisons[0].episodes[0].titre").value("Troisième"))
				.andExpect(jsonPath("$.saisons[0].episodes[1].code").value("S1 É2"));
		executer(post(base + "/episodes/" + e3 + "/deplacer").param("position", "3"))
				.andExpect(jsonPath("$.saisons[0].episodes[2].titre").value("Troisième"));

		// Vidéos des deux premiers épisodes : la règle de publication est satisfaite
		for (long e : new long[]{e1, e2}) {
			fiche = json(put(base + "/episodes/" + e + "/videos"),
					"[{\"qualite\": \"STANDARD_480P\", \"cheminHls\": \"https://cdn.exemple.com/zz-" + e + ".m3u8\"}]");
		}
		executer(get(base)).andExpect(jsonPath("$.elementsManquants", not(hasItem("au moins un épisode avec une vidéo"))));

		// Une série qui a des saisons ne peut pas redevenir un film
		executer(put(base).contentType(MediaType.APPLICATION_JSON).content("""
				{"titre": "Zz Série API", "type": "FILM", "genreIds": [%d], "paysCodes": ["CI"],
				 "gratuit": false, "exclusivite": false, "telechargeable": false, "version": %d}
				""".formatted(genre, id(fiche, "$.version"))))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value(7108));

		// 2. Publication (images posées directement)
		Film film = filmRepository.findById(filmId).orElseThrow();
		film.changerAffiche("https://cdn.exemple.com/affiche.jpg");
		film.changerBandeau("https://cdn.exemple.com/bandeau.jpg");
		film.publier();
		filmRepository.saveAndFlush(film);
		String slug = film.getSlug();

		// 3. Fiche publique : seuls les épisodes avec une vidéo
		executer(get("/ws/film/" + slug))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.saisons[0].libelle").value("Saison 1"))
				.andExpect(jsonPath("$.saisons[0].episodes.length()").value(2))
				.andExpect(jsonPath("$.saisons[0].episodes[0].gratuit").value(true))
				.andExpect(jsonPath("$.saisons[0].episodes[1].gratuit").value(false));

		// 4. Lecture par un spectateur sans pass
		utilisateurRepository.saveAndFlush(new Utilisateur("Test Série", SPECTATEUR, null, "inutilise"));
		executer(post("/ws/lecture/" + slug + "/episode/" + e1).with(user(SPECTATEUR).roles("ABONNE")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.episode.code").value("S1 É1"))
				.andExpect(jsonPath("$.suivant.code").value("S1 É2"))
				.andExpect(jsonPath("$.urlHls").value("https://cdn.exemple.com/zz-" + e1 + ".m3u8"));
		executer(post("/ws/lecture/" + slug).with(user(SPECTATEUR).roles("ABONNE")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.episode.id").value(e1));
		executer(post("/ws/lecture/" + slug + "/episode/" + e2).with(user(SPECTATEUR).roles("ABONNE")))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value(7401));
		executer(post("/ws/lecture/" + slug + "/episode/" + e3).with(user(SPECTATEUR).roles("ABONNE")))
				.andExpect(status().isNotFound());

		// 5. Suppression de la saison : la série n'a plus d'épisode lisible
		executer(delete(base + "/saisons/" + saisonId))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.saisons.length()").value(0))
				.andExpect(jsonPath("$.elementsManquants", hasItem("au moins un épisode avec une vidéo")));
	}

	@Test
	void unFilmNAPasDeSaisonEtLesIdentifiantsEtrangersSontRefuses() throws Exception {
		Film film = filmRepository.findBySlugAndStatut("lagos-express", com.films.ngoma.enums.StatutFilm.PUBLIE).orElseThrow();
		executer(post("/ws/admin/film/" + film.getId() + "/saisons").contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value(7109));
		executer(put("/ws/admin/film/" + film.getId() + "/episodes/999999").contentType(MediaType.APPLICATION_JSON)
				.content(episode("Intrus", false)))
				.andExpect(status().isNotFound());
		// La fiche publique d'un film n'a pas de saisons
		executer(get("/ws/film/lagos-express")).andExpect(jsonPath("$.saisons.length()").value(0));
	}

	@Test
	void abonneNAccedePasAuBackOfficeDesSeries() throws Exception {
		executer(post("/ws/admin/film/1/saisons").with(user(SPECTATEUR).roles("ABONNE"))
				.contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isForbidden());
	}
}
