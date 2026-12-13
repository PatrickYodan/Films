package com.films.ngoma.integration;

import com.films.ngoma.domain.Episode;
import com.films.ngoma.domain.Film;
import com.films.ngoma.domain.InformationsEpisode;
import com.films.ngoma.domain.InformationsFilm;
import com.films.ngoma.domain.InformationsSaison;
import com.films.ngoma.domain.Saison;
import com.films.ngoma.enums.Qualite;
import com.films.ngoma.enums.TypeContenu;
import com.films.ngoma.repository.FilmRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Séries sur une vraie base PostgreSQL : correspondance entités / tables de la migration V0.0.2_04.
 * Activé seulement si NGOMA_TEST_DB_URL est défini ; chaque test est annulé en fin d'exécution.
 */
@SpringBootTest(properties = "spring.datasource.url=${NGOMA_TEST_DB_URL}")
@Transactional
@ActiveProfiles("dev")
@EnabledIfEnvironmentVariable(named = "NGOMA_TEST_DB_URL", matches = ".+")
class SerieIntegrationTest {

	@Autowired
	private FilmRepository filmRepository;

	@Autowired
	private EntityManager entityManager;

	@Autowired
	private JdbcTemplate jdbc;

	private Long creerSerie() {
		Film film = Film.creer("zz-serie-essai", new InformationsFilm("Zz Série Essai", TypeContenu.SERIE, null, "Synopsis",
				2025, null, null, null, false, false, false, null));
		Saison s1 = film.ajouterSaison(new InformationsSaison(null, null, 2025));
		Episode pilote = s1.ajouterEpisode(new InformationsEpisode("Pilote", null, 45, true));
		s1.ajouterEpisode(new InformationsEpisode("Deuxième", null, 44, false));
		s1.ajouterEpisode(new InformationsEpisode("Troisième", null, 43, false));
		film.ajouterSaison(new InformationsSaison("Le retour", null, 2026));
		pilote.definirVideo(Qualite.HD_1080P, "https://cdn.exemple.com/pilote.m3u8", null);
		pilote.definirSousTitre("fr", "Français", "https://cdn.exemple.com/pilote-fr.vtt");
		Long id = filmRepository.saveAndFlush(film).getId();
		entityManager.clear();
		return id;
	}

	@Test
	void serieEnregistreeEtRelue() {
		Film film = filmRepository.findById(creerSerie()).orElseThrow();

		assertThat(film.getSaisons()).extracting(Saison::libelle).containsExactly("Saison 1", "Saison 2 · Le retour");
		Episode pilote = film.getSaisons().get(0).getEpisodes().get(0);
		assertThat(pilote.isGratuit()).isTrue();
		assertThat(pilote.getVideos()).hasSize(1);
		assertThat(pilote.getSousTitres()).hasSize(1);
		// Les médias de l'épisode ne remontent pas dans ceux du film
		assertThat(film.getVideos()).isEmpty();
		assertThat(film.getSousTitres()).isEmpty();
		assertThat(film.elementsManquantsPourPublication()).containsExactly("l'affiche", "le bandeau");
	}

	@Test
	void reordonnerLesEpisodesRespecteLUnicite() {
		Long id = creerSerie();
		Saison saison = filmRepository.findById(id).orElseThrow().getSaisons().get(0);
		Episode troisieme = saison.getEpisodes().get(2);
		saison.deplacerEpisode(troisieme, 1);
		entityManager.flush();
		// Contraintes d'unicité différées : vérifiées maintenant plutôt qu'à la validation de la transaction
		jdbc.execute("SET CONSTRAINTS ALL IMMEDIATE");
		entityManager.clear();

		List<String> titres = filmRepository.findById(id).orElseThrow().getSaisons().get(0).getEpisodes().stream()
				.map(e -> e.getNumero() + ":" + e.getTitre()).toList();
		assertThat(titres).containsExactly("1:Troisième", "2:Pilote", "3:Deuxième");
	}

	@Test
	void supprimerLaSerieSupprimeSaisonsEpisodesEtMedias() {
		Long id = creerSerie();
		filmRepository.delete(filmRepository.findById(id).orElseThrow());
		filmRepository.flush();
		assertThat(jdbc.queryForObject("select count(*) from saison where film_id = ?", Integer.class, id)).isZero();
		assertThat(jdbc.queryForObject("select count(*) from fichier_video where chemin_hls = 'https://cdn.exemple.com/pilote.m3u8'",
				Integer.class)).isZero();
	}
}
