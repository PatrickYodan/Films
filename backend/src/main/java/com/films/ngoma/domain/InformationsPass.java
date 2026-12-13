package com.films.ngoma.domain;

import com.films.ngoma.enums.Qualite;

/**
 * Caractéristiques modifiables d'un pass (saisies dans le back-office).
 */
public record InformationsPass(String nom, int dureeHeures, int prixFcfa, int ecransMax, Qualite qualiteMax,
							   String etiquette, String description) {
}
