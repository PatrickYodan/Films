package com.films.ngoma.facade;

import com.films.ngoma.domain.Film;
import com.films.ngoma.enums.StatutFilm;
import com.films.ngoma.exception.FilmException;
import com.films.ngoma.presentation.dto.lecture.VisionnageDto;
import com.films.ngoma.repository.FilmRepository;
import com.films.ngoma.repository.VisionnageRepository;
import com.films.ngoma.service.SecurityService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * Reprise de lecture : le lecteur enregistre régulièrement la position atteinte, la fiche propose « Reprendre ».
 */
@Service
public class VisionnageFacade {

	private final FilmRepository filmRepository;
	private final VisionnageRepository visionnageRepository;
	private final SecurityService securityService;

	public VisionnageFacade(FilmRepository filmRepository, VisionnageRepository visionnageRepository,
							SecurityService securityService) {
		this.filmRepository = filmRepository;
		this.visionnageRepository = visionnageRepository;
		this.securityService = securityService;
	}

	/**
	 * Enregistre la position. Pour une série, l'épisode est obligatoire et doit appartenir à la série ;
	 * pour un film, il est ignoré.
	 */
	@Transactional
	public void enregistrer(String slug, VisionnageDto dto) {
		Film film = charger(slug);
		Long episodeId = null;
		if (film.estSerie()) {
			episodeId = dto.episodeId();
			boolean appartient = episodeId != null && film.getSaisons().stream()
					.flatMap(s -> s.getEpisodes().stream())
					.anyMatch(e -> e.getId().equals(dto.episodeId()));
			if (!appartient) {
				throw FilmException.episodeIntrouvable(dto.episodeId());
			}
		}
		visionnageRepository.enregistrer(securityService.utilisateurConnecte().getId(), film.getId(), episodeId,
				dto.positionSecondes(), dto.termine());
	}

	/**
	 * Dernière position : la plus récente pour une série (dernier épisode regardé),
	 * ou celle de l'épisode demandé.
	 */
	@Transactional(readOnly = true)
	public Optional<VisionnageDto> position(String slug, Long episodeId) {
		Film film = charger(slug);
		Long utilisateurId = securityService.utilisateurConnecte().getId();
		Optional<VisionnageRepository.Position> position = film.estSerie() && episodeId != null
				? visionnageRepository.position(utilisateurId, film.getId(), episodeId)
				: visionnageRepository.dernier(utilisateurId, film.getId());
		return position.map(p -> new VisionnageDto(p.episodeId(), p.positionSecondes(), p.termine()));
	}

	private Film charger(String slug) {
		return filmRepository.findBySlugAndStatut(slug, StatutFilm.PUBLIE)
				.orElseThrow(() -> FilmException.filmInconnu(slug));
	}
}
