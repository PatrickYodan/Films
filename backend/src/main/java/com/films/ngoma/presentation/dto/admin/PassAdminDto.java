package com.films.ngoma.presentation.dto.admin;

import com.films.ngoma.domain.Pass;
import com.films.ngoma.enums.Qualite;

import java.time.LocalDateTime;

/**
 * Pass vu du back-office : caractéristiques, statistiques de vente et version (verrou optimiste).
 *
 * @param abonnesActifs abonnements en cours sur ce pass
 * @param ventes        paiements confirmés
 * @param revenusFcfa   montant total encaissé (au prix payé lors de chaque achat)
 * @param supprimable   vrai si le pass n'a jamais été acheté
 */
public record PassAdminDto(Long id, String code, String nom, int dureeHeures, int prixFcfa, int ecransMax,
						   Qualite qualiteMax, String etiquette, String description, boolean actif,
						   long abonnesActifs, long ventes, long revenusFcfa, boolean supprimable,
						   long version, LocalDateTime modifieLe) {

	public PassAdminDto(Pass p, long abonnesActifs, long ventes, long revenusFcfa, boolean supprimable) {
		this(p.getId(), p.getCode(), p.getNom(), p.getDureeHeures(), p.getPrixFcfa(), p.getEcransMax(),
				p.getQualiteMax(), p.getEtiquette(), p.getDescription(), p.isActif(),
				abonnesActifs, ventes, revenusFcfa, supprimable, p.getVersion(),
				p.getUpdateAt() != null ? p.getUpdateAt() : p.getCreateAt());
	}
}
