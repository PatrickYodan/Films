import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { DUREE_MAX_HEURES, ECRANS_MAX, PRIX_MAX, PRIX_MIN, PassAdmin, PassEdition } from '../../../models/admin-pass.model';
import { messageErreur } from '../../../models/application-erreur.model';
import { QUALITES, Qualite } from '../../../models/qualite.model';
import { AdminPassService } from '../../../services/admin-pass.service';
import { formaterDureePass, formaterFcfa } from '../../../services/format';
import { IconeComponent } from '../../shared/icone/icone.component';

type Unite = 'heures' | 'jours';

/** Durée totale (en heures) comprise entre 1 h et 365 jours. */
function dureeValide(groupe: AbstractControl): ValidationErrors | null {
	const { duree, unite } = groupe.value as { duree: number | null; unite: Unite };
	const heures = enHeures(duree, unite);
	return heures >= 1 && heures <= DUREE_MAX_HEURES ? null : { duree: true };
}

function enHeures(duree: number | null, unite: Unite): number {
	return Math.round((duree ?? 0) * (unite === 'jours' ? 24 : 1));
}

/** Fabrique du formulaire, exportée pour les tests de validation. */
export function creerFormulairePass(fb: NonNullableFormBuilder) {
	return fb.group(
		{
			nom: ['', [Validators.required, Validators.maxLength(80)]],
			etiquette: ['', Validators.maxLength(50)],
			description: ['', Validators.maxLength(255)],
			prixFcfa: fb.control<number | null>(null, [Validators.required, Validators.min(PRIX_MIN), Validators.max(PRIX_MAX)]),
			duree: fb.control<number | null>(7, [Validators.required, Validators.min(1)]),
			unite: fb.control<Unite>('jours'),
			ecransMax: [1],
			qualiteMax: fb.control<Qualite>('HD_1080P'),
			actif: [true],
		},
		{ validators: dureeValide }
	);
}

/**
 * Création ou modification d'un pass, dans un panneau de la page « Pass » du back-office.
 * Un pass déjà vendu reste modifiable : les changements valent pour les achats suivants.
 */
@Component({
	selector: 'app-admin-pass-form',
	imports: [ReactiveFormsModule, IconeComponent],
	templateUrl: './admin-pass-form.component.html',
	styleUrl: './admin-pass-form.component.scss',
})
export class AdminPassFormComponent {
	/** Pass à modifier (absent en création). */
	readonly pass = input<PassAdmin | null>(null);
	readonly enregistre = output<PassAdmin>();
	readonly annule = output<void>();
	/** Demande de rechargement de la liste après un conflit de version. */
	readonly recharger = output<void>();

	private readonly adminPassService = inject(AdminPassService);
	private readonly fb = inject(NonNullableFormBuilder);

	protected readonly formulaire = creerFormulairePass(this.fb);
	protected readonly qualites = QUALITES;
	protected readonly ecrans = Array.from({ length: ECRANS_MAX }, (_, i) => i + 1);
	protected readonly prixMin = PRIX_MIN;
	protected readonly prixMax = PRIX_MAX;
	protected readonly enCours = signal(false);
	protected readonly erreur = signal<string | null>(null);
	protected readonly conflit = signal(false);
	/** Formulaire soumis au moins une fois : les erreurs s'affichent alors même sur les champs non touchés. */
	protected readonly soumis = signal(false);

	private readonly valeurs = toSignal(this.formulaire.valueChanges.pipe(startWith(this.formulaire.getRawValue())), {
		requireSync: true,
	});
	/** Phrase vue par les spectateurs sur la page Abonnement. */
	protected readonly apercu = computed(() => {
		const v = this.valeurs();
		const heures = enHeures(v.duree ?? null, v.unite ?? 'jours');
		const nom = v.nom?.trim() || 'Nouveau pass';
		const prix = v.prixFcfa ? formaterFcfa(v.prixFcfa) : '— FCFA';
		return `${nom} · ${prix} pour ${heures ? formaterDureePass(heures) : '—'}`;
	});

	constructor() {
		effect(() => {
			const pass = this.pass();
			untracked(() => this.remplir(pass));
		});
	}

	invalide(nom: 'nom' | 'etiquette' | 'description' | 'prixFcfa' | 'duree'): boolean {
		const champ = this.formulaire.controls[nom];
		const dureeKo = nom === 'duree' && this.formulaire.hasError('duree');
		return (champ.invalid || dureeKo) && (champ.touched || this.soumis());
	}

	enregistrer(): void {
		this.soumis.set(true);
		if (this.formulaire.invalid || this.enCours()) {
			this.formulaire.markAllAsTouched();
			return;
		}
		const v = this.formulaire.getRawValue();
		const edition: PassEdition = {
			nom: v.nom.trim(),
			dureeHeures: enHeures(v.duree, v.unite),
			prixFcfa: Number(v.prixFcfa),
			ecransMax: Number(v.ecransMax),
			qualiteMax: v.qualiteMax,
			etiquette: v.etiquette.trim() || null,
			description: v.description.trim() || null,
			actif: v.actif,
			version: this.pass()?.version ?? null,
		};
		const pass = this.pass();
		this.enCours.set(true);
		this.erreur.set(null);
		(pass ? this.adminPassService.modifier(pass.id, edition) : this.adminPassService.creer(edition)).subscribe({
			next: (enregistre) => {
				this.enCours.set(false);
				this.enregistre.emit(enregistre);
			},
			error: (err: unknown) => {
				this.enCours.set(false);
				const conflit = err instanceof HttpErrorResponse && err.status === 409;
				this.conflit.set(conflit);
				this.erreur.set(
					conflit
						? 'Ce pass a été modifié entre-temps (par un collègue ou dans un autre onglet). Rechargez la liste pour récupérer la dernière version.'
						: messageErreur(err, 'Le pass n’a pas pu être enregistré.')
				);
			},
		});
	}

	private remplir(pass: PassAdmin | null): void {
		this.soumis.set(false);
		this.erreur.set(null);
		this.conflit.set(false);
		if (!pass) {
			this.formulaire.reset();
			return;
		}
		const enJours = pass.dureeHeures % 24 === 0;
		this.formulaire.reset({
			nom: pass.nom,
			etiquette: pass.etiquette ?? '',
			description: pass.description ?? '',
			prixFcfa: pass.prixFcfa,
			duree: enJours ? pass.dureeHeures / 24 : pass.dureeHeures,
			unite: enJours ? 'jours' : 'heures',
			ecransMax: pass.ecransMax,
			qualiteMax: pass.qualiteMax,
			actif: pass.actif,
		});
	}
}
