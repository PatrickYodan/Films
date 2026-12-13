package com.films.ngoma.presentation.dto.serie;

import com.films.ngoma.domain.Episode;
import com.films.ngoma.presentation.dto.admin.FichierVideoDto;
import com.films.ngoma.presentation.dto.admin.SousTitreDto;

import java.util.List;

/**
 * Épisode dans le back-office, avec ses vidéos et sous-titres.
 *
 * @param gratuit coché sur l'épisode (indépendamment de la série)
 */
public record EpisodeAdminDto(Long id, int numero, String code, String titre, String synopsis, Integer dureeMinutes,
							  String vignetteUrl, boolean gratuit, List<FichierVideoDto> videos,
							  List<SousTitreDto> sousTitres) {

	public EpisodeAdminDto(Episode e) {
		this(e.getId(), e.getNumero(), e.code(), e.getTitre(), e.getSynopsis(), e.getDureeMinutes(), e.getVignetteUrl(),
				e.isGratuit(), e.getVideos().stream().map(FichierVideoDto::new).toList(),
				e.getSousTitres().stream().map(SousTitreDto::new).toList());
	}
}
