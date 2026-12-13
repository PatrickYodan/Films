package com.films.ngoma.domain;

import com.films.ngoma.enums.Qualite;
import com.films.ngoma.enums.StatutFilm;
import com.films.ngoma.enums.TypeContenu;
import com.films.ngoma.exception.FilmException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Séries : saisons, épisodes, numérotation, épisodes gratuits et règle de publication (sans base de données).
 */
class SerieTest {

	private static InformationsFilm informations(TypeContenu type, boolean gratuit) {
		return new InformationsFilm("Ma série", type, null, "Synopsis", 2025, null, null, null,
				gratuit, false, false, null);
	}

	private static Film serie() {
		Film film = Film.creer("ma-serie", informations(TypeContenu.SERIE, false));
		film.changerAffiche("/medias/affiche.jpg");
		film.changerBandeau("/medias/bandeau.jpg");
		return film;
	}

	private static InformationsEpisode episode(String titre, boolean gratuit) {
		return new InformationsEpisode(titre, null, 42, gratuit);
	}

	private static List<String> titres(Saison saison) {
		return saison.getEpisodes().stream().map(e -> e.getNumero() + ":" + e.getTitre()).toList();
	}

	@Test
	void saisonsEtEpisodesNumerotesAutomatiquement() {
		Film film = serie();
		Saison s1 = film.ajouterSaison(new InformationsSaison(null, null, 2025));
		Saison s2 = film.ajouterSaison(new InformationsSaison("  Le retour ", null, 2026));
		s1.ajouterEpisode(episode("Le départ", false));
		Episode e2 = s1.ajouterEpisode(episode("La traversée", false));

		assertEquals(1, s1.getNumero());
		assertEquals("Saison 1", s1.libelle());
		assertEquals("Saison 2 · Le retour", s2.libelle());
		assertEquals("S1 É2", e2.code());
		assertEquals(2, film.nombreEpisodes());
	}

	@Test
	void deplacerEtRetirerRenumerotent() {
		Saison saison = serie().ajouterSaison(new InformationsSaison(null, null, null));
		Episode a = saison.ajouterEpisode(episode("A", false));
		saison.ajouterEpisode(episode("B", false));
		Episode c = saison.ajouterEpisode(episode("C", false));

		saison.deplacerEpisode(c, 1);
		assertEquals(List.of("1:C", "2:A", "3:B"), titres(saison));

		saison.retirerEpisode(a);
		assertEquals(List.of("1:C", "2:B"), titres(saison));

		saison.deplacerEpisode(c, 99);
		assertEquals(List.of("1:B", "2:C"), titres(saison));
	}

	@Test
	void retirerUneSaisonRenumeroteLesSuivantes() {
		Film film = serie();
		Saison s1 = film.ajouterSaison(new InformationsSaison(null, null, null));
		Saison s2 = film.ajouterSaison(new InformationsSaison(null, null, null));
		film.retirerSaison(s1);
		assertEquals(1, s2.getNumero());
		assertEquals(List.of(s2), film.getSaisons());
	}

	@Test
	void uneSerieSePublieAvecAuMoinsUnEpisodeLisible() {
		Film film = serie();
		assertEquals(List.of("au moins un épisode avec une vidéo"), film.elementsManquantsPourPublication());

		Episode ep = film.ajouterSaison(new InformationsSaison(null, null, null)).ajouterEpisode(episode("Pilote", false));
		assertEquals(List.of("au moins un épisode avec une vidéo"), film.elementsManquantsPourPublication());

		ep.definirVideo(Qualite.HD_1080P, "https://cdn.exemple.com/pilote.m3u8", null);
		film.publier();
		assertEquals(StatutFilm.PUBLIE, film.getStatut());
		assertTrue(film.getVideos().isEmpty(), "les vidéos d'épisode ne sont pas celles du film");
	}

	@Test
	void episodeGratuitOuSerieGratuite() {
		Film film = serie();
		Saison saison = film.ajouterSaison(new InformationsSaison(null, null, null));
		Episode offert = saison.ajouterEpisode(episode("Pilote", true));
		Episode payant = saison.ajouterEpisode(episode("Suite", false));
		assertTrue(offert.estAccessibleSansPass());
		assertFalse(payant.estAccessibleSansPass());

		film.modifier(informations(TypeContenu.SERIE, true));
		assertTrue(payant.estAccessibleSansPass());
	}

	@Test
	void videosEtSousTitresParEpisode() {
		Episode ep = serie().ajouterSaison(new InformationsSaison(null, null, null)).ajouterEpisode(episode("Pilote", false));
		ep.definirVideo(Qualite.ECO_240P, " /videos/eco.mp4 ", 10L);
		ep.definirVideo(Qualite.ECO_240P, "/videos/eco-v2.mp4", 12L);
		ep.definirSousTitre(" FR ", "Français", "/st/fr.vtt");

		assertEquals(1, ep.getVideos().size());
		assertEquals("/videos/eco-v2.mp4", ep.getVideos().get(0).getCheminHls());
		assertEquals(ep, ep.getVideos().get(0).getEpisode());
		assertEquals("fr", ep.getSousTitres().get(0).getLangue());
	}

	@Test
	void seulesLesSeriesOntDesSaisons() {
		Film film = Film.creer("un-film", informations(TypeContenu.FILM, false));
		FilmException erreur = assertThrows(FilmException.class, () -> film.ajouterSaison(new InformationsSaison(null, null, null)));
		assertEquals(7109L, erreur.getApplicationErreur().getCode());

		Film serie = serie();
		serie.ajouterSaison(new InformationsSaison(null, null, null));
		erreur = assertThrows(FilmException.class, () -> serie.modifier(informations(TypeContenu.FILM, false)));
		assertEquals(7108L, erreur.getApplicationErreur().getCode());
		assertEquals(TypeContenu.SERIE, serie.getType());
	}
}
