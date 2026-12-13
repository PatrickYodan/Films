package com.films.ngoma.presentation.dto.serie;

import com.films.ngoma.domain.InformationsSaison;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/**
 * Saisie d'une saison : tout est facultatif (le numéro est attribué automatiquement).
 */
public record SaisonEditionDto(
		@Size(max = 255) String titre,
		@Size(max = 2000) String synopsis,
		@Min(1900) @Max(2100) Integer annee) {

	public InformationsSaison versInformations() {
		return new InformationsSaison(titre, synopsis, annee);
	}
}
