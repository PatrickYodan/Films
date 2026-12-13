package com.films.ngoma.presentation.dto.lecture;

import com.films.ngoma.domain.Episode;

/**
 * Épisode en cours de lecture, ou épisode suivant.
 *
 * @param code « S1 É3 »
 */
public record EpisodeLectureDto(Long id, int saison, int numero, String code, String titre, String vignetteUrl) {

	public EpisodeLectureDto(Episode e) {
		this(e.getId(), e.getSaison().getNumero(), e.getNumero(), e.code(), e.getTitre(), e.getVignetteUrl());
	}
}
