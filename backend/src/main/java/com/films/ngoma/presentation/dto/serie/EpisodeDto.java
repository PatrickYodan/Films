package com.films.ngoma.presentation.dto.serie;

import com.films.ngoma.domain.Episode;

/**
 * Épisode tel qu'affiché sur la fiche d'une série.
 *
 * @param code    « S1 É3 »
 * @param gratuit visible sans pass (épisode offert, ou série gratuite)
 */
public record EpisodeDto(Long id, int numero, String code, String titre, String synopsis, Integer dureeMinutes,
						 String vignetteUrl, boolean gratuit) {

	public EpisodeDto(Episode e) {
		this(e.getId(), e.getNumero(), e.code(), e.getTitre(), e.getSynopsis(), e.getDureeMinutes(),
				e.getVignetteUrl(), e.estAccessibleSansPass());
	}
}
