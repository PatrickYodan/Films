package com.films.ngoma.repository;

import com.films.ngoma.domain.Abonnement;
import com.films.ngoma.enums.StatutAbonnement;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface AbonnementRepository extends JpaRepository<Abonnement, Long> {

	@EntityGraph(attributePaths = "pass")
	Optional<Abonnement> findFirstByUtilisateurIdAndStatutAndDateFinAfterOrderByDateFinDesc(
			Long utilisateurId, StatutAbonnement statut, LocalDateTime maintenant);

	@Modifying
	@Query("update Abonnement a set a.statut = com.films.ngoma.enums.StatutAbonnement.EXPIRE "
			+ "where a.statut = com.films.ngoma.enums.StatutAbonnement.ACTIF and a.dateFin <= :maintenant")
	int expirerAbonnementsEchus(@Param("maintenant") LocalDateTime maintenant);

	/** Nombre d'abonnements en cours par pass (statistiques du back-office). */
	@Query("select a.pass.id as passId, count(a) as nombre from Abonnement a "
			+ "where a.statut = com.films.ngoma.enums.StatutAbonnement.ACTIF and a.dateFin > :maintenant group by a.pass.id")
	java.util.List<NombreParPass> compterActifsParPass(@Param("maintenant") LocalDateTime maintenant);

	/** Identifiants des pass ayant au moins un abonnement, quel que soit son statut. */
	@Query("select distinct a.pass.id from Abonnement a")
	java.util.List<Long> passAvecAbonnement();

	boolean existsByPassId(Long passId);

	interface NombreParPass {
		Long getPassId();

		long getNombre();
	}
}
