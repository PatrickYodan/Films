package com.films.ngoma.presentation.dto.serie;

import com.films.ngoma.domain.Episode;
import com.films.ngoma.domain.Saison;

import java.util.List;

/**
 * Saison d'une série sur la fiche publique : seuls les épisodes déjà lisibles (avec une vidéo) y figurent.
 *
 * @param libelle « Saison 2 » ou « Saison 2 · Le retour »
 */
public record SaisonDto(Long id, int numero, String titre, String libelle, String synopsis, Integer annee,
						List<EpisodeDto> episodes) {

	public SaisonDto(Saison s) {
		this(s.getId(), s.getNumero(), s.getTitre(), s.libelle(), s.getSynopsis(), s.getAnnee(),
				s.getEpisodes().stream().filter(Episode::aUneVideo).map(EpisodeDto::new).toList());
	}

	/** Saisons visibles du public : celles qui ont au moins un épisode lisible. */
	public static List<SaisonDto> visibles(List<Saison> saisons) {
		return saisons.stream().filter(Saison::aUnEpisodeLisible).map(SaisonDto::new).toList();
	}
}
