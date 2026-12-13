package com.films.ngoma.facade;

import com.films.ngoma.domain.Pass;
import com.films.ngoma.exception.PassException;
import com.films.ngoma.presentation.dto.admin.PassAdminDto;
import com.films.ngoma.presentation.dto.admin.PassEditionDto;
import com.films.ngoma.repository.AbonnementRepository;
import com.films.ngoma.repository.PaiementRepository;
import com.films.ngoma.repository.PassRepository;
import com.films.ngoma.utils.SlugUtils;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Gestion des pass (formules d'accès) par les administrateurs : prix, durée, écrans, qualité, mise en vente.
 */
@Service
public class AdminPassFacade {

	/** Longueur maximale du code (colonne de 30 caractères, en gardant la place d'un suffixe « _99 »). */
	private static final int LONGUEUR_CODE = 26;

	private final PassRepository passRepository;
	private final AbonnementRepository abonnementRepository;
	private final PaiementRepository paiementRepository;

	public AdminPassFacade(PassRepository passRepository, AbonnementRepository abonnementRepository,
						   PaiementRepository paiementRepository) {
		this.passRepository = passRepository;
		this.abonnementRepository = abonnementRepository;
		this.paiementRepository = paiementRepository;
	}

	/**
	 * Tous les pass (en vente ou retirés), avec leurs statistiques.
	 */
	@Transactional(readOnly = true)
	public List<PassAdminDto> lister() {
		Statistiques stats = statistiques();
		return passRepository.findAllByOrderByActifDescDureeHeuresAscIdAsc().stream().map(stats::versDto).toList();
	}

	@Transactional
	public PassAdminDto creer(PassEditionDto dto) {
		return enregistrer(Pass.creer(codeUnique(dto.nom()), dto.versInformations(), dto.actif()));
	}

	/**
	 * Les changements de prix ou de durée valent pour les achats suivants : les abonnements
	 * en cours gardent leurs dates et les paiements déjà faits leur montant.
	 */
	@Transactional
	public PassAdminDto modifier(Long id, PassEditionDto dto) {
		Pass pass = charger(id);
		if (!Objects.equals(dto.version(), pass.getVersion())) {
			// Quelqu'un a modifié ce pass depuis son chargement : renvoie 409 (voir ExceptionHandlers).
			throw new ObjectOptimisticLockingFailureException(Pass.class, id);
		}
		pass.modifier(dto.versInformations());
		changerMiseEnVente(pass, dto.actif());
		return enregistrer(pass);
	}

	/** Met le pass en vente ou l'en retire. Les abonnements déjà achetés restent valables jusqu'à leur fin. */
	@Transactional
	public PassAdminDto mettreEnVente(Long id, boolean actif) {
		Pass pass = charger(id);
		changerMiseEnVente(pass, actif);
		return enregistrer(pass);
	}

	/**
	 * Supprime un pass qui n'a jamais été acheté. Sinon, il faut le retirer de la vente : l'historique en dépend.
	 */
	@Transactional
	public void supprimer(Long id) {
		Pass pass = charger(id);
		if (paiementRepository.existsByPassId(id) || abonnementRepository.existsByPassId(id)) {
			throw PassException.passDejaVendu();
		}
		changerMiseEnVente(pass, false);
		passRepository.delete(pass);
	}

	// ------------------------------------------------------------------ outils

	private Pass charger(Long id) {
		return passRepository.findById(id).orElseThrow(() -> PassException.passIntrouvable(id));
	}

	private void changerMiseEnVente(Pass pass, boolean actif) {
		if (pass.isActif() && !actif && passRepository.countByActifTrue() <= 1) {
			throw PassException.dernierPassEnVente();
		}
		pass.definirActif(actif);
	}

	/** Enregistre et synchronise avec la base pour renvoyer la version à jour. */
	private PassAdminDto enregistrer(Pass pass) {
		Pass enregistre = passRepository.saveAndFlush(pass);
		return statistiques().versDto(enregistre);
	}

	/** « Pass Week-end » → PASS_WEEK_END (PASS_WEEK_END_2… s'il existe déjà). */
	private String codeUnique(String nom) {
		String base = SlugUtils.slugifier(nom).replace('-', '_').toUpperCase(Locale.ROOT);
		if (base.isEmpty()) {
			base = "PASS";
		}
		base = base.substring(0, Math.min(base.length(), LONGUEUR_CODE));
		String code = base;
		for (int i = 2; passRepository.existsByCode(code); i++) {
			code = base + "_" + i;
		}
		return code;
	}

	private Statistiques statistiques() {
		Map<Long, Long> abonnes = abonnementRepository.compterActifsParPass(LocalDateTime.now()).stream()
				.collect(Collectors.toMap(AbonnementRepository.NombreParPass::getPassId, AbonnementRepository.NombreParPass::getNombre));
		Map<Long, PaiementRepository.VentesParPass> ventes = paiementRepository.ventesParPass().stream()
				.collect(Collectors.toMap(PaiementRepository.VentesParPass::getPassId, Function.identity()));
		Set<Long> utilises = new HashSet<>(paiementRepository.passAvecPaiement());
		utilises.addAll(abonnementRepository.passAvecAbonnement());
		return new Statistiques(abonnes, ventes, utilises);
	}

	private record Statistiques(Map<Long, Long> abonnes, Map<Long, PaiementRepository.VentesParPass> ventes,
								Set<Long> utilises) {

		PassAdminDto versDto(Pass pass) {
			PaiementRepository.VentesParPass v = ventes.get(pass.getId());
			return new PassAdminDto(pass, abonnes.getOrDefault(pass.getId(), 0L),
					v != null ? v.getNombre() : 0, v != null ? v.getMontant() : 0,
					!utilises.contains(pass.getId()));
		}
	}
}
