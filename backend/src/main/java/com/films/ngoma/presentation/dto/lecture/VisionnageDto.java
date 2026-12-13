package com.films.ngoma.presentation.dto.lecture;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Position de lecture d'un film ou d'un épisode (reprise de lecture).
 *
 * @param episodeId        épisode regardé (série), null pour un film
 * @param positionSecondes position atteinte dans la vidéo
 * @param termine          vidéo regardée jusqu'au bout
 */
public record VisionnageDto(Long episodeId, @PositiveOrZero @Max(86_400) int positionSecondes, boolean termine) {
}
