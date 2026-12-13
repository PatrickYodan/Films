package com.films.ngoma.presentation.dto.admin;

import com.films.ngoma.domain.InformationsPass;
import com.films.ngoma.enums.Qualite;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Données saisies pour créer ou modifier un pass.
 * {@code version} est obligatoire en modification (verrou optimiste) et ignorée à la création.
 */
public record PassEditionDto(
		@NotBlank @Size(max = 80) String nom,
		@Min(value = 1, message = "Durée entre 1 heure et 365 jours")
		@Max(value = 8760, message = "Durée entre 1 heure et 365 jours") int dureeHeures,
		@Min(value = 100, message = "Prix entre 100 et 1 000 000 FCFA")
		@Max(value = 1_000_000, message = "Prix entre 100 et 1 000 000 FCFA") int prixFcfa,
		@Min(value = 1, message = "Entre 1 et 5 écrans") @Max(value = 5, message = "Entre 1 et 5 écrans") int ecransMax,
		@NotNull Qualite qualiteMax,
		@Size(max = 50) String etiquette,
		@Size(max = 255) String description,
		boolean actif,
		Long version) {

	public InformationsPass versInformations() {
		return new InformationsPass(nom, dureeHeures, prixFcfa, ecransMax, qualiteMax, etiquette, description);
	}
}
