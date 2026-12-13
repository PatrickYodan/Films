import { DatePipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Observable } from 'rxjs';
import { PassAdmin } from '../../../models/admin-pass.model';
import { messageErreur } from '../../../models/application-erreur.model';
import { QUALITES } from '../../../models/qualite.model';
import { AdminPassService } from '../../../services/admin-pass.service';
import { ConfirmationService } from '../../../services/confirmation.service';
import { formaterDureePass, formaterFcfa } from '../../../services/format';
import { ApplicationMessageService } from '../../../services/message.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { SqueletteComponent } from '../../shared/squelette/squelette.component';
import { AdminPassFormComponent } from '../admin-pass-form/admin-pass-form.component';

/** Pass en cours d'édition : « nouveau » en création, sinon le pass modifié. */
type Edition = 'nouveau' | PassAdmin | null;

/**
 * Back-office : formules d'accès (prix, durée, écrans, qualité), mise en vente et statistiques.
 */
@Component({
	selector: 'app-admin-pass',
	imports: [DatePipe, IconeComponent, SqueletteComponent, AdminPassFormComponent],
	templateUrl: './admin-pass.component.html',
	styleUrl: './admin-pass.component.scss',
})
export class AdminPassComponent {
	private readonly adminPassService = inject(AdminPassService);
	private readonly messageService = inject(ApplicationMessageService);
	private readonly confirmation = inject(ConfirmationService);
	private readonly haut = viewChild<ElementRef<HTMLElement>>('haut');

	protected readonly liste = signal<PassAdmin[] | null>(null);
	protected readonly chargement = signal(true);
	protected readonly erreur = signal<string | null>(null);
	protected readonly actionEnCours = signal<number | null>(null);
	protected readonly edition = signal<Edition>(null);
	protected readonly passEdite = computed(() => {
		const e = this.edition();
		return e && e !== 'nouveau' ? e : null;
	});

	protected readonly totaux = computed(() => {
		const liste = this.liste() ?? [];
		return {
			enVente: liste.filter((p) => p.actif).length,
			abonnes: liste.reduce((somme, p) => somme + p.abonnesActifs, 0),
			ventes: liste.reduce((somme, p) => somme + p.ventes, 0),
			revenus: liste.reduce((somme, p) => somme + p.revenusFcfa, 0),
		};
	});

	protected readonly duree = formaterDureePass;
	protected readonly fcfa = formaterFcfa;

	constructor() {
		this.charger();
	}

	charger(): void {
		this.chargement.set(true);
		this.erreur.set(null);
		this.adminPassService.lister().subscribe({
			next: (liste) => {
				this.liste.set(liste);
				this.chargement.set(false);
				// Après un conflit, le formulaire repart de la version à jour du pass.
				const edite = this.passEdite();
				if (edite) {
					this.edition.set(liste.find((p) => p.id === edite.id) ?? null);
				}
			},
			error: (err) => {
				this.chargement.set(false);
				this.erreur.set(messageErreur(err, 'Impossible de charger les pass.'));
			},
		});
	}

	qualite(code: string): string {
		return QUALITES.find((q) => q.code === code)?.libelle ?? code;
	}

	ouvrir(edition: Exclude<Edition, null>): void {
		this.edition.set(edition);
		this.haut()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	enregistre(pass: PassAdmin): void {
		const creation = this.edition() === 'nouveau';
		this.edition.set(null);
		this.messageService.succes(creation ? `« ${pass.nom} » a été créé.` : `« ${pass.nom} » a été enregistré.`);
		this.charger();
	}

	async basculerVente(pass: PassAdmin): Promise<void> {
		if (pass.actif) {
			const confirme = await this.confirmation.confirmer({
				titre: 'Retirer ce pass de la vente ?',
				message:
					`« ${pass.nom} » ne sera plus proposé sur la page Abonnement.` +
					(pass.abonnesActifs ? ` Les ${pass.abonnesActifs} abonnement(s) en cours restent valables jusqu'à leur fin.` : ''),
				libelleConfirmer: 'Retirer de la vente',
			});
			if (!confirme) {
				return;
			}
		}
		this.executer(
			pass,
			this.adminPassService.mettreEnVente(pass.id, !pass.actif),
			pass.actif ? `« ${pass.nom} » est retiré de la vente.` : `« ${pass.nom} » est en vente.`
		);
	}

	async supprimer(pass: PassAdmin): Promise<void> {
		const confirme = await this.confirmation.confirmer({
			titre: 'Supprimer ce pass ?',
			message: `« ${pass.nom} » n'a jamais été acheté : il sera supprimé définitivement.`,
			libelleConfirmer: 'Supprimer',
			danger: true,
		});
		if (confirme) {
			this.executer(pass, this.adminPassService.supprimer(pass.id), `« ${pass.nom} » a été supprimé.`);
		}
	}

	private executer(pass: PassAdmin, action: Observable<unknown>, succes: string): void {
		this.actionEnCours.set(pass.id);
		action.subscribe({
			next: () => {
				this.actionEnCours.set(null);
				if (this.passEdite()?.id === pass.id) {
					this.edition.set(null);
				}
				this.messageService.succes(succes);
				this.charger();
			},
			error: (err) => {
				this.actionEnCours.set(null);
				this.messageService.erreur(messageErreur(err));
			},
		});
	}
}
