import { FichierVideo, SousTitre } from './admin-film.model';

/** Épisode sur la fiche publique d'une série (voir EpisodeDto). */
export interface Episode {
	id: number;
	numero: number;
	/** « S1 É3 » */
	code: string;
	titre: string;
	synopsis: string | null;
	dureeMinutes: number | null;
	vignetteUrl: string | null;
	/** Visible sans pass (épisode offert, ou série gratuite). */
	gratuit: boolean;
}

/** Saison sur la fiche publique : seuls les épisodes lisibles y figurent (voir SaisonDto). */
export interface Saison {
	id: number;
	numero: number;
	titre: string | null;
	/** « Saison 2 » ou « Saison 2 · Le retour » */
	libelle: string;
	synopsis: string | null;
	annee: number | null;
	episodes: Episode[];
}

/** Épisode lu ou suivant, renvoyé par la lecture (voir EpisodeLectureDto). */
export interface EpisodeLecture {
	id: number;
	saison: number;
	numero: number;
	code: string;
	titre: string;
	vignetteUrl: string | null;
}

/** Épisode dans le back-office, avec ses vidéos et sous-titres (voir EpisodeAdminDto). */
export interface EpisodeAdmin {
	id: number;
	numero: number;
	code: string;
	titre: string;
	synopsis: string | null;
	dureeMinutes: number | null;
	vignetteUrl: string | null;
	/** Coché sur l'épisode (indépendamment de la série). */
	gratuit: boolean;
	videos: FichierVideo[];
	sousTitres: SousTitre[];
}

/** Saison dans le back-office, avec tous ses épisodes (voir SaisonAdminDto). */
export interface SaisonAdmin {
	id: number;
	numero: number;
	titre: string | null;
	libelle: string;
	synopsis: string | null;
	annee: number | null;
	episodes: EpisodeAdmin[];
}

/** Saisie d'une saison (voir SaisonEditionDto). */
export interface SaisonEdition {
	titre: string | null;
	synopsis: string | null;
	annee: number | null;
}

/** Saisie d'un épisode (voir EpisodeEditionDto). */
export interface EpisodeEdition {
	titre: string;
	synopsis: string | null;
	dureeMinutes: number | null;
	gratuit: boolean;
}
