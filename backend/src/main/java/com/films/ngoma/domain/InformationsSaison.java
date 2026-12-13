package com.films.ngoma.domain;

/**
 * Informations saisies pour une saison (toutes facultatives : « Saison 2 » suffit).
 */
public record InformationsSaison(String titre, String synopsis, Integer annee) {
}
