package com.films.ngoma.presentation.dto.film;

import com.films.ngoma.enums.TypeContenu;

/**
 * Critères de recherche du catalogue (tous optionnels).
 */
public record RechercheFilmDto(String motCle, Long genreId, String paysCode, Boolean gratuit, TypeContenu type) {
}
