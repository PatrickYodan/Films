import { Genre } from './genre.model';
import { Pays } from './pays.model';
import { Saison } from './serie.model';

export type TypeContenu = 'FILM' | 'SERIE';

/** Carte film (rails, catalogue). */
export interface FilmResume {
	id: number;
	slug: string;
	titre: string;
	synopsisCourt: string | null;
	annee: number | null;
	dureeMinutes: number | null;
	classificationAge: string | null;
	afficheUrl: string | null;
	bandeauUrl: string | null;
	gratuit: boolean;
	exclusivite: boolean;
	genres: string[];
	pays: string[];
	/** Absent dans les anciennes réponses : considéré comme un film. */
	type?: TypeContenu;
	/** Série : nombre de saisons visibles (0 pour un film). */
	nombreSaisons?: number;
}

/** Personne de la distribution sur la fiche publique (voir MembreDistributionDto). */
export interface MembreDistribution {
	nom: string;
	fonction: 'ACTEUR' | 'REALISATEUR' | 'SCENARISTE' | 'PRODUCTEUR';
	/** « Acteur », « Réalisateur »… */
	fonctionLibelle: string;
	/** Rôle joué (acteurs). */
	role: string | null;
	photoUrl: string | null;
}

/** Fiche film complète. */
export interface FilmDetail {
	id: number;
	slug: string;
	titre: string;
	synopsisCourt: string | null;
	synopsis: string | null;
	annee: number | null;
	dureeMinutes: number | null;
	classificationAge: string | null;
	type: TypeContenu;
	gratuit: boolean;
	exclusivite: boolean;
	telechargeable: boolean;
	afficheUrl: string | null;
	bandeauUrl: string | null;
	bandeAnnonceUrl: string | null;
	dateSortie: string | null;
	genres: Genre[];
	pays: Pays[];
	/** Acteurs, réalisation… dans l'ordre d'affichage (absent dans les anciennes réponses). */
	distribution?: MembreDistribution[];
	/** Série : saisons et épisodes lisibles (vide pour un film). */
	saisons?: Saison[];
}

/** Critères de recherche du catalogue. */
export interface RechercheFilm {
	motCle?: string | null;
	genreId?: number | null;
	paysCode?: string | null;
	gratuit?: boolean | null;
	/** Films seuls, séries seules, ou tout si absent. */
	type?: TypeContenu | null;
}
