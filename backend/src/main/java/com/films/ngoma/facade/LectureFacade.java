package com.films.ngoma.facade;

import com.films.ngoma.domain.Episode;
import com.films.ngoma.domain.FichierVideo;
import com.films.ngoma.domain.Film;
import com.films.ngoma.domain.SousTitre;
import com.films.ngoma.enums.Qualite;
import com.films.ngoma.enums.StatutAbonnement;
import com.films.ngoma.enums.StatutFilm;
import com.films.ngoma.exception.FilmException;
import com.films.ngoma.exception.LectureException;
import com.films.ngoma.presentation.dto.lecture.EpisodeLectureDto;
import com.films.ngoma.presentation.dto.lecture.LectureDto;
import com.films.ngoma.presentation.dto.lecture.PisteSousTitreDto;
import com.films.ngoma.repository.AbonnementRepository;
import com.films.ngoma.repository.FilmRepository;
import com.films.ngoma.service.SecurityService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

/**
 * Ouverture de la lecture d'un film ou d'un épisode : contrôle des droits puis remise de l'adresse du flux.
 * Règle : contenu gratuit (film, série ou épisode offert), ou pass actif (la qualité est plafonnée par le pass).
 */
@Service
public class LectureFacade {

	private final FilmRepository filmRepository;
	private final AbonnementRepository abonnementRepository;
	private final SecurityService securityService;
	private final String baseCdn;

	public LectureFacade(FilmRepository filmRepository, AbonnementRepository abonnementRepository,
						 SecurityService securityService, @Value("${video.cdn.base_url}") String baseCdn) {
		this.filmRepository = filmRepository;
		this.abonnementRepository = abonnementRepository;
		this.securityService = securityService;
		this.baseCdn = baseCdn.replaceAll("/+$", "");
	}

	/**
	 * Film : sa vidéo. Série : son premier épisode lisible (le choix d'un épisode passe par {@link #ouvrirEpisode}).
	 */
	@Transactional(readOnly = true)
	public LectureDto ouvrir(String slug, Qualite demandee) {
		Film film = chargerPublie(slug);
		if (film.estSerie()) {
			Episode premier = episodesLisibles(film).stream().findFirst().orElseThrow(LectureException::videoIndisponible);
			return lireEpisode(film, premier, demandee);
		}
		return lire(film.getVideos(), film.getSousTitres(), demandee, film.isGratuit(), null, null);
	}

	/**
	 * Épisode d'une série publiée ; renvoie aussi l'épisode suivant pour l'enchaînement automatique.
	 */
	@Transactional(readOnly = true)
	public LectureDto ouvrirEpisode(String slug, Long episodeId, Qualite demandee) {
		Film film = chargerPublie(slug);
		Episode episode = episodesLisibles(film).stream().filter(e -> e.getId().equals(episodeId)).findFirst()
				.orElseThrow(() -> FilmException.episodeIntrouvable(episodeId));
		return lireEpisode(film, episode, demandee);
	}

	private LectureDto lireEpisode(Film film, Episode episode, Qualite demandee) {
		List<Episode> lisibles = episodesLisibles(film);
		int index = lisibles.indexOf(episode);
		Episode suivant = index + 1 < lisibles.size() ? lisibles.get(index + 1) : null;
		return lire(episode.getVideos(), episode.getSousTitres(), demandee, episode.estAccessibleSansPass(),
				new EpisodeLectureDto(episode), suivant == null ? null : new EpisodeLectureDto(suivant));
	}

	private LectureDto lire(List<FichierVideo> videos, List<SousTitre> sousTitres, Qualite demandee, boolean gratuit,
							EpisodeLectureDto episode, EpisodeLectureDto suivant) {
		Qualite plafond = gratuit ? Qualite.HD_1080P : qualiteDuPass();
		List<FichierVideo> autorisees = videos.stream()
				.filter(v -> v.getQualite().ordinal() <= plafond.ordinal())
				.sorted(Comparator.comparing(FichierVideo::getQualite))
				.toList();
		if (autorisees.isEmpty()) {
			throw LectureException.videoIndisponible();
		}

		// La qualité demandée (Standard par défaut), sinon la meilleure disponible en dessous, sinon la plus basse.
		Qualite cible = demandee == null ? Qualite.STANDARD_480P : demandee;
		FichierVideo choisie = autorisees.stream()
				.filter(v -> v.getQualite().ordinal() <= cible.ordinal())
				.reduce((a, b) -> b)
				.orElse(autorisees.get(0));

		String url = resoudre(choisie.getCheminHls());
		return new LectureDto(url, choisie.getQualite(),
				autorisees.stream().map(FichierVideo::getQualite).toList(),
				sousTitres.stream().map(PisteSousTitreDto::new).toList(),
				format(url), episode, suivant);
	}

	/** Qualité maximale du pass actif de l'utilisateur connecté (403 s'il n'en a pas). */
	private Qualite qualiteDuPass() {
		Long utilisateurId = securityService.utilisateurConnecte().getId();
		return abonnementRepository
				.findFirstByUtilisateurIdAndStatutAndDateFinAfterOrderByDateFinDesc(
						utilisateurId, StatutAbonnement.ACTIF, LocalDateTime.now())
				.orElseThrow(LectureException::passNecessaire)
				.getPass().getQualiteMax();
	}

	private Film chargerPublie(String slug) {
		return filmRepository.findBySlugAndStatut(slug, StatutFilm.PUBLIE)
				.orElseThrow(() -> FilmException.filmInconnu(slug));
	}

	/** Épisodes d'une série qui ont une vidéo, dans l'ordre de visionnage (saison puis numéro). */
	private static List<Episode> episodesLisibles(Film film) {
		return film.getSaisons().stream()
				.flatMap(s -> s.getEpisodes().stream())
				.filter(Episode::aUneVideo)
				.toList();
	}

	/**
	 * Chemin relatif → adresse sur le CDN ({@code video.cdn.base_url}) ; une adresse https complète est gardée telle quelle.
	 * Les URL signées et expirantes seront produites ici quand le CDN sera choisi.
	 */
	String resoudre(String chemin) {
		return chemin.matches("^https?://.*") ? chemin : baseCdn + "/" + chemin.replaceAll("^/+", "");
	}

	/** « MP4 » pour un fichier .mp4 (paramètres d'URL ignorés), sinon « HLS ». */
	static String format(String url) {
		return url.replaceAll("[?#].*$", "").toLowerCase().endsWith(".mp4") ? "MP4" : "HLS";
	}
}
