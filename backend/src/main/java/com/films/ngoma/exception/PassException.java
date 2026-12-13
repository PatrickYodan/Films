package com.films.ngoma.exception;

import com.films.ngoma.exception.configuration.AbstractApplicationException;
import com.films.ngoma.exception.configuration.EntiteNonConnueException;

import java.util.Collection;

import static java.util.Collections.singleton;

public class PassException extends AbstractApplicationException {

	private PassException(CodeErreur code, String message, Collection<String> parametres) {
		super(code, message, parametres);
	}

	public static PassException passInconnu(String code) {
		return new PassException(CodeErreur.PASS_INCONNU, "Le pass %s n'existe pas ou n'est plus disponible", singleton(code));
	}

	public static EntiteNonConnueException passIntrouvable(Long id) {
		return new EntiteNonConnueException("Aucun pass trouvé avec l'identifiant %s", singleton(String.valueOf(id)));
	}

	public static PassException passDejaVendu() {
		return new PassException(CodeErreur.PASS_DEJA_VENDU,
				"Ce pass a déjà été acheté : il ne peut pas être supprimé. Retirez-le de la vente à la place.", null);
	}

	public static PassException dernierPassEnVente() {
		return new PassException(CodeErreur.DERNIER_PASS_EN_VENTE,
				"Au moins un pass doit rester en vente, sinon plus personne ne peut s'abonner.", null);
	}
}
