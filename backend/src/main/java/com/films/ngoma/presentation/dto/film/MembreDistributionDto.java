package com.films.ngoma.presentation.dto.film;

import com.films.ngoma.domain.Participation;
import com.films.ngoma.enums.Fonction;

/**
 * Personne de la distribution sur la fiche publique (acteurs, réalisation…), dans l'ordre saisi au back-office.
 *
 * @param fonctionLibelle « Acteur », « Réalisateur »…
 * @param role            rôle joué (acteurs), facultatif
 */
public record MembreDistributionDto(String nom, Fonction fonction, String fonctionLibelle, String role, String photoUrl) {

	public MembreDistributionDto(Participation p) {
		this(p.getPersonne().getNom(), p.getFonction(), p.getFonction().getLibelle(), p.getRole(),
				p.getPersonne().getPhotoUrl());
	}
}
