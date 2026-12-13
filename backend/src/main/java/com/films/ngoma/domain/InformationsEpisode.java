package com.films.ngoma.domain;

/**
 * Informations saisies pour un épisode.
 *
 * @param gratuit épisode visible sans pass (ex. le premier épisode offert)
 */
public record InformationsEpisode(String titre, String synopsis, Integer dureeMinutes, boolean gratuit) {
}
