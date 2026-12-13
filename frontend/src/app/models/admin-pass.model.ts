import { Qualite } from './qualite.model';

/** Pass vu du back-office (voir PassAdminDto côté backend). */
export interface PassAdmin {
	id: number;
	/** Référence technique fixée à la création (utilisée lors de l'achat). */
	code: string;
	nom: string;
	dureeHeures: number;
	prixFcfa: number;
	ecransMax: number;
	qualiteMax: Qualite;
	etiquette: string | null;
	description: string | null;
	/** En vente sur la page Abonnement. */
	actif: boolean;
	abonnesActifs: number;
	ventes: number;
	revenusFcfa: number;
	/** Vrai si le pass n'a jamais été acheté. */
	supprimable: boolean;
	version: number;
	modifieLe: string | null;
}

/** Données envoyées pour créer ou modifier un pass (voir PassEditionDto). */
export interface PassEdition {
	nom: string;
	dureeHeures: number;
	prixFcfa: number;
	ecransMax: number;
	qualiteMax: Qualite;
	etiquette: string | null;
	description: string | null;
	actif: boolean;
	version: number | null;
}

export const PRIX_MIN = 100;
export const PRIX_MAX = 1_000_000;
export const DUREE_MAX_HEURES = 8760;
export const ECRANS_MAX = 5;
