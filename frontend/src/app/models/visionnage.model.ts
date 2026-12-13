/** Position de lecture d'un film ou d'un épisode (voir VisionnageDto). */
export interface Visionnage {
	/** Épisode regardé (série), null pour un film. */
	episodeId: number | null;
	positionSecondes: number;
	/** Vidéo regardée jusqu'au bout. */
	termine: boolean;
}
