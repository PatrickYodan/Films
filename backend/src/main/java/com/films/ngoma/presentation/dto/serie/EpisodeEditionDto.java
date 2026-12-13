package com.films.ngoma.presentation.dto.serie;

import com.films.ngoma.domain.InformationsEpisode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * Saisie d'un épisode (le numéro est attribué automatiquement, puis modifiable par déplacement).
 *
 * @param gratuit épisode visible sans pass (ex. le premier, pour faire découvrir la série)
 */
public record EpisodeEditionDto(
		@NotBlank @Size(max = 255) String titre,
		@Size(max = 2000) String synopsis,
		@Positive @Max(600) Integer dureeMinutes,
		boolean gratuit) {

	public InformationsEpisode versInformations() {
		return new InformationsEpisode(titre, synopsis, dureeMinutes, gratuit);
	}
}
