package com.films.ngoma.presentation.dto.serie;

import com.films.ngoma.domain.Saison;

import java.util.List;

/**
 * Saison dans le back-office, avec tous ses épisodes (y compris ceux sans vidéo).
 */
public record SaisonAdminDto(Long id, int numero, String titre, String libelle, String synopsis, Integer annee,
							 List<EpisodeAdminDto> episodes) {

	public SaisonAdminDto(Saison s) {
		this(s.getId(), s.getNumero(), s.getTitre(), s.libelle(), s.getSynopsis(), s.getAnnee(),
				s.getEpisodes().stream().map(EpisodeAdminDto::new).toList());
	}
}
