package com.films.ngoma.domain;

import com.films.ngoma.domain.Film.SousTitreSaisi;
import com.films.ngoma.domain.Film.VideoSaisie;
import com.films.ngoma.enums.Qualite;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.function.Function;

/**
 * Règles communes aux vidéos et sous-titres d'un film et d'un épisode.
 * Les lignes existantes sont mises à jour sur place plutôt que supprimées puis recréées :
 * Hibernate exécute les INSERT avant les DELETE, ce qui violerait les contraintes d'unicité.
 */
final class Medias {

	private Medias() {
	}

	/** Remplace les renditions vidéo (une par qualité). */
	static void remplacerVideos(List<FichierVideo> videos, Map<Qualite, VideoSaisie> parQualite,
								BiFunction<Qualite, VideoSaisie, FichierVideo> creer) {
		Map<Qualite, FichierVideo> existantes = indexer(videos, FichierVideo::getQualite);
		videos.removeIf(v -> !parQualite.containsKey(v.getQualite()));
		parQualite.forEach((qualite, saisie) -> {
			VideoSaisie propre = new VideoSaisie(saisie.cheminHls().trim(), saisie.tailleOctets());
			FichierVideo video = existantes.get(qualite);
			if (video == null) {
				videos.add(creer.apply(qualite, propre));
			} else {
				video.modifier(propre.cheminHls(), propre.tailleOctets());
			}
		});
	}

	/** Définit (ou remplace) la vidéo d'une seule qualité, sans toucher aux autres. */
	static void definirVideo(List<FichierVideo> videos, Qualite qualite, VideoSaisie saisie,
							 BiFunction<Qualite, VideoSaisie, FichierVideo> creer) {
		Map<Qualite, VideoSaisie> parQualite = new LinkedHashMap<>();
		videos.forEach(v -> parQualite.put(v.getQualite(), new VideoSaisie(v.getCheminHls(), v.getTailleOctets())));
		parQualite.put(qualite, saisie);
		remplacerVideos(videos, parQualite, creer);
	}

	/** Remplace les sous-titres (un par langue, langue en minuscules). */
	static void remplacerSousTitres(List<SousTitre> sousTitres, List<SousTitreSaisi> saisis,
									Function<SousTitreSaisi, SousTitre> creer) {
		Map<String, SousTitre> existants = indexer(sousTitres, SousTitre::getLangue);
		Map<String, SousTitreSaisi> parLangue = new LinkedHashMap<>();
		saisis.forEach(s -> {
			String langue = s.langue().trim().toLowerCase(Locale.ROOT);
			parLangue.put(langue, new SousTitreSaisi(langue, s.libelle().trim(), s.fichierVttUrl().trim()));
		});
		sousTitres.removeIf(s -> !parLangue.containsKey(s.getLangue()));
		parLangue.forEach((langue, saisi) -> {
			SousTitre st = existants.get(langue);
			if (st == null) {
				sousTitres.add(creer.apply(saisi));
			} else {
				st.modifier(saisi.libelle(), saisi.fichierVttUrl());
			}
		});
	}

	/** Définit (ou remplace) la piste de sous-titres d'une langue, sans toucher aux autres. */
	static void definirSousTitre(List<SousTitre> sousTitres, SousTitreSaisi saisi, Function<SousTitreSaisi, SousTitre> creer) {
		List<SousTitreSaisi> saisis = new ArrayList<>();
		sousTitres.forEach(s -> saisis.add(new SousTitreSaisi(s.getLangue(), s.getLibelle(), s.getFichierVttUrl())));
		saisis.add(saisi);
		remplacerSousTitres(sousTitres, saisis, creer);
	}

	/** Texte saisi nettoyé : null si vide. */
	static String vide(String valeur) {
		return valeur == null || valeur.isBlank() ? null : valeur.trim();
	}

	static <K, V> Map<K, V> indexer(Iterable<V> valeurs, Function<V, K> cle) {
		Map<K, V> index = new LinkedHashMap<>();
		valeurs.forEach(v -> index.put(cle.apply(v), v));
		return index;
	}
}
