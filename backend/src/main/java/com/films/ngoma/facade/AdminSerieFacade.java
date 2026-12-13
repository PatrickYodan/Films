package com.films.ngoma.facade;

import com.films.ngoma.domain.Episode;
import com.films.ngoma.domain.Film;
import com.films.ngoma.domain.Saison;
import com.films.ngoma.enums.Qualite;
import com.films.ngoma.exception.FilmException;
import com.films.ngoma.presentation.dto.admin.FichierVideoDto;
import com.films.ngoma.presentation.dto.admin.FilmAdminDetailDto;
import com.films.ngoma.presentation.dto.admin.SousTitreDto;
import com.films.ngoma.presentation.dto.serie.EpisodeEditionDto;
import com.films.ngoma.presentation.dto.serie.SaisonEditionDto;
import com.films.ngoma.repository.FilmRepository;
import com.films.ngoma.service.StockageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Back-office des séries : saisons, épisodes, et pour chaque épisode ses vidéos, sous-titres et vignette.
 * Chaque opération renvoie la fiche complète de la série (avec ses saisons et ce qui manque pour la publier).
 */
@Service
public class AdminSerieFacade {

	private final FilmRepository filmRepository;
	private final StockageService stockageService;
	private final StockageMedias medias;
	private final TransactionTemplate transaction;

	public AdminSerieFacade(FilmRepository filmRepository, StockageService stockageService,
							PlatformTransactionManager transactionManager,
							@Value("${ngoma.video.taille_max:4GB}") DataSize tailleMaxVideo) {
		this.filmRepository = filmRepository;
		this.stockageService = stockageService;
		this.medias = new StockageMedias(stockageService, tailleMaxVideo);
		this.transaction = new TransactionTemplate(transactionManager);
	}

	// ------------------------------------------------------------------ saisons

	@Transactional
	public FilmAdminDetailDto ajouterSaison(Long filmId, SaisonEditionDto dto) {
		Film film = chargerFilm(filmId);
		film.ajouterSaison(dto.versInformations());
		return enregistrer(film);
	}

	@Transactional
	public FilmAdminDetailDto modifierSaison(Long filmId, Long saisonId, SaisonEditionDto dto) {
		Film film = chargerFilm(filmId);
		saison(film, saisonId).modifier(dto.versInformations());
		return enregistrer(film);
	}

	/** Supprime la saison, ses épisodes et leurs fichiers ; les saisons suivantes sont renumérotées. */
	@Transactional
	public FilmAdminDetailDto supprimerSaison(Long filmId, Long saisonId) {
		Film film = chargerFilm(filmId);
		Saison saison = saison(film, saisonId);
		List<String> fichiers = new ArrayList<>();
		saison.getEpisodes().forEach(e -> fichiers.addAll(fichiers(e)));
		film.retirerSaison(saison);
		FilmAdminDetailDto resultat = enregistrer(film);
		supprimerFichiers(fichiers);
		return resultat;
	}

	// ------------------------------------------------------------------ épisodes

	/** Ajoute un épisode à la fin de la saison. */
	@Transactional
	public FilmAdminDetailDto ajouterEpisode(Long filmId, Long saisonId, EpisodeEditionDto dto) {
		Film film = chargerFilm(filmId);
		saison(film, saisonId).ajouterEpisode(dto.versInformations());
		return enregistrer(film);
	}

	@Transactional
	public FilmAdminDetailDto modifierEpisode(Long filmId, Long episodeId, EpisodeEditionDto dto) {
		Film film = chargerFilm(filmId);
		episode(film, episodeId).modifier(dto.versInformations());
		return enregistrer(film);
	}

	/** Déplace l'épisode à la position donnée dans sa saison (1 = premier). */
	@Transactional
	public FilmAdminDetailDto deplacerEpisode(Long filmId, Long episodeId, int position) {
		Film film = chargerFilm(filmId);
		Episode episode = episode(film, episodeId);
		episode.getSaison().deplacerEpisode(episode, position);
		return enregistrer(film);
	}

	/** Supprime l'épisode et ses fichiers ; les épisodes suivants sont renumérotés. */
	@Transactional
	public FilmAdminDetailDto supprimerEpisode(Long filmId, Long episodeId) {
		Film film = chargerFilm(filmId);
		Episode episode = episode(film, episodeId);
		List<String> fichiers = fichiers(episode);
		episode.getSaison().retirerEpisode(episode);
		FilmAdminDetailDto resultat = enregistrer(film);
		supprimerFichiers(fichiers);
		return resultat;
	}

	@Transactional
	public FilmAdminDetailDto changerVignette(Long filmId, Long episodeId, MultipartFile fichier) {
		Film film = chargerFilm(filmId);
		Episode episode = episode(film, episodeId);
		String ancienne = episode.getVignetteUrl();
		String url = medias.stockerImage(dossier(film, episode), "vignette", fichier);
		episode.changerVignette(url);
		FilmAdminDetailDto resultat = enregistrer(film);
		if (ancienne != null && !ancienne.equals(url)) {
			stockageService.supprimer(ancienne);
		}
		return resultat;
	}

	// ------------------------------------------------------------------ vidéos et sous-titres d'un épisode

	@Transactional
	public FilmAdminDetailDto remplacerVideos(Long filmId, Long episodeId, List<FichierVideoDto> lignes) {
		Film film = chargerFilm(filmId);
		Episode episode = episode(film, episodeId);
		Set<String> anciennes = episode.getVideos().stream().map(v -> v.getCheminHls()).collect(Collectors.toSet());
		Map<Qualite, Film.VideoSaisie> parQualite = new LinkedHashMap<>();
		lignes.forEach(l -> parQualite.put(l.qualite(), new Film.VideoSaisie(l.cheminHls().trim(), l.tailleOctets())));
		episode.remplacerVideos(parQualite);
		FilmAdminDetailDto resultat = enregistrer(film);
		anciennes.removeAll(parQualite.values().stream().map(Film.VideoSaisie::cheminHls).collect(Collectors.toSet()));
		supprimerFichiers(anciennes);
		return resultat;
	}

	/**
	 * Envoi d'un MP4 pour une qualité : copié par blocs hors transaction (plusieurs centaines de Mo),
	 * puis associé à l'épisode. Remplace la vidéo existante de cette qualité.
	 */
	public FilmAdminDetailDto envoyerVideo(Long filmId, Long episodeId, Qualite qualite, InputStream flux, Long tailleAnnoncee) {
		medias.verifierTailleVideo(tailleAnnoncee);
		String dossier = transaction.execute(statut -> {
			Film film = chargerFilm(filmId);
			return dossier(film, episode(film, episodeId)) + "/videos";
		});
		StockageService.FichierStocke fichier = medias.stockerVideo(dossier, qualite, flux);
		String[] ancienne = new String[1];
		try {
			FilmAdminDetailDto resultat = transaction.execute(statut -> {
				Film film = chargerFilm(filmId);
				Episode episode = episode(film, episodeId);
				episode.getVideos().stream().filter(v -> v.getQualite() == qualite).findFirst()
						.ifPresent(v -> ancienne[0] = v.getCheminHls());
				episode.definirVideo(qualite, fichier.url(), fichier.taille());
				return enregistrer(film);
			});
			if (ancienne[0] != null && !ancienne[0].equals(fichier.url())) {
				stockageService.supprimer(ancienne[0]);
			}
			return resultat;
		} catch (RuntimeException e) {
			stockageService.supprimer(fichier.url());
			throw e;
		}
	}

	@Transactional
	public FilmAdminDetailDto remplacerSousTitres(Long filmId, Long episodeId, List<SousTitreDto> lignes) {
		Film film = chargerFilm(filmId);
		Episode episode = episode(film, episodeId);
		Set<String> anciens = episode.getSousTitres().stream().map(s -> s.getFichierVttUrl()).collect(Collectors.toSet());
		episode.remplacerSousTitres(lignes.stream()
				.map(l -> new Film.SousTitreSaisi(l.langue(), l.libelle(), l.fichierVttUrl()))
				.toList());
		FilmAdminDetailDto resultat = enregistrer(film);
		anciens.removeAll(lignes.stream().map(l -> l.fichierVttUrl().trim()).collect(Collectors.toSet()));
		supprimerFichiers(anciens);
		return resultat;
	}

	/** Envoi d'un fichier .vtt ou .srt (converti en WebVTT) pour une langue de l'épisode. */
	@Transactional
	public FilmAdminDetailDto envoyerSousTitre(Long filmId, Long episodeId, String langue, String libelle, MultipartFile fichier) {
		String code = StockageMedias.verifierSousTitre(langue, libelle, fichier);
		String vtt = StockageMedias.convertirSousTitre(fichier);
		Film film = chargerFilm(filmId);
		Episode episode = episode(film, episodeId);
		String ancien = episode.getSousTitres().stream().filter(s -> s.getLangue().equals(code)).findFirst()
				.map(s -> s.getFichierVttUrl()).orElse(null);
		String url = medias.stockerSousTitre(dossier(film, episode) + "/sous-titres", code, vtt);
		try {
			episode.definirSousTitre(code, libelle.trim(), url);
			FilmAdminDetailDto resultat = enregistrer(film);
			if (ancien != null && !ancien.equals(url)) {
				stockageService.supprimer(ancien);
			}
			return resultat;
		} catch (RuntimeException e) {
			stockageService.supprimer(url);
			throw e;
		}
	}

	// ------------------------------------------------------------------ outils

	private Film chargerFilm(Long id) {
		return filmRepository.findById(id).orElseThrow(() -> FilmException.filmIntrouvable(id));
	}

	private static Saison saison(Film film, Long saisonId) {
		return film.getSaisons().stream().filter(s -> s.getId().equals(saisonId)).findFirst()
				.orElseThrow(() -> FilmException.saisonIntrouvable(saisonId));
	}

	/** Épisode de cette série (un épisode d'une autre série est introuvable ici). */
	private static Episode episode(Film film, Long episodeId) {
		return film.getSaisons().stream().flatMap(s -> s.getEpisodes().stream())
				.filter(e -> e.getId().equals(episodeId)).findFirst()
				.orElseThrow(() -> FilmException.episodeIntrouvable(episodeId));
	}

	/** Dossier de stockage d'un épisode : l'identifiant ne change pas si l'épisode est renuméroté. */
	private static String dossier(Film film, Episode episode) {
		return "films/" + film.getSlug() + "/episodes/" + episode.getId();
	}

	private static List<String> fichiers(Episode episode) {
		List<String> fichiers = new ArrayList<>();
		fichiers.add(episode.getVignetteUrl());
		episode.getVideos().forEach(v -> fichiers.add(v.getCheminHls()));
		episode.getSousTitres().forEach(s -> fichiers.add(s.getFichierVttUrl()));
		return fichiers;
	}

	/** Seuls les fichiers envoyés sur notre stockage sont effacés (les liens externes sont ignorés). */
	private void supprimerFichiers(java.util.Collection<String> urls) {
		urls.stream().filter(Objects::nonNull).forEach(stockageService::supprimer);
	}

	/** Enregistre et synchronise avec la base pour renvoyer la fiche à jour. */
	private FilmAdminDetailDto enregistrer(Film film) {
		return new FilmAdminDetailDto(filmRepository.saveAndFlush(film));
	}
}
