import { Component, computed, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { FilmAdminDetail } from '../../../models/admin-film.model';
import { messageErreur } from '../../../models/application-erreur.model';
import { EpisodeAdmin, SaisonAdmin } from '../../../models/serie.model';
import { AdminSerieService } from '../../../services/admin-serie.service';
import { ConfirmationService } from '../../../services/confirmation.service';
import { formaterDuree } from '../../../services/format';
import { ApplicationMessageService } from '../../../services/message.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { AdminEpisodeComponent } from '../admin-episode/admin-episode.component';

/**
 * Section « Saisons et épisodes » du formulaire d'une série : une saison par bloc dépliable,
 * la liste de ses épisodes (ordre modifiable) et le panneau de l'épisode ouvert.
 */
@Component({
	selector: 'app-admin-saisons',
	imports: [ReactiveFormsModule, IconeComponent, AdminEpisodeComponent],
	templateUrl: './admin-saisons.component.html',
	styleUrl: './admin-saisons.component.scss',
})
export class AdminSaisonsComponent {
	/** Série enregistrée (avec ses saisons). */
	readonly film = input.required<FilmAdminDetail>();
	/** Fiche renvoyée par le serveur après chaque modification. */
	readonly misAJour = output<FilmAdminDetail>();

	private readonly serieService = inject(AdminSerieService);
	private readonly messageService = inject(ApplicationMessageService);
	private readonly confirmation = inject(ConfirmationService);
	private readonly fb = inject(NonNullableFormBuilder);

	protected readonly saisons = computed(() => this.film().saisons ?? []);
	/** Saisons repliées (par défaut, toutes sont dépliées). */
	protected readonly repliees = signal<ReadonlySet<number>>(new Set());
	protected readonly episodeOuvert = signal<number | null>(null);
	/** Saison dont on modifie le titre, l'année et le résumé. */
	protected readonly saisonEditee = signal<number | null>(null);
	/** Formulaire de la nouvelle saison ouvert (renseigné avant de passer aux épisodes). */
	protected readonly creation = signal(false);
	/** Saison dans laquelle on ajoute un épisode. */
	protected readonly ajoutDans = signal<number | null>(null);
	protected readonly enCours = signal(false);

	protected readonly formSaison = this.fb.group({
		titre: ['', Validators.maxLength(255)],
		annee: this.fb.control<number | null>(null, [Validators.min(1900), Validators.max(2100)]),
		synopsis: ['', Validators.maxLength(2000)],
	});
	protected readonly formEpisode = this.fb.group({
		titre: ['', [Validators.required, Validators.maxLength(255)]],
		dureeMinutes: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(600)]),
		gratuit: [false],
	});

	protected readonly duree = formaterDuree;

	basculer(saison: SaisonAdmin): void {
		this.repliees.update((ids) => {
			const copie = new Set(ids);
			if (!copie.delete(saison.id)) {
				copie.add(saison.id);
			}
			return copie;
		});
	}

	ouvrirEpisode(episode: EpisodeAdmin): void {
		this.episodeOuvert.update((id) => (id === episode.id ? null : episode.id));
	}

	// ------------------------------------------------------------------ saisons

	/** Ouvre le formulaire de la nouvelle saison (tous les champs sont facultatifs ; l'année reprend celle de la précédente). */
	commencerSaison(): void {
		this.saisonEditee.set(null);
		this.creation.set(true);
		this.formSaison.reset({ titre: '', annee: this.saisons().at(-1)?.annee ?? null, synopsis: '' });
	}

	/** Crée la saison avec les informations saisies, puis ouvre l'ajout de son premier épisode. */
	ajouterSaison(): void {
		if (this.formSaison.invalid) {
			this.formSaison.markAllAsTouched();
			return;
		}
		const v = this.formSaison.getRawValue();
		this.executer(
			this.serieService.ajouterSaison(this.film().id, {
				titre: v.titre.trim() || null,
				synopsis: v.synopsis.trim() || null,
				annee: v.annee || null,
			}),
			`Saison ${this.saisons().length + 1} ajoutée.`,
			(film) => {
				this.creation.set(false);
				const nouvelle = film.saisons?.at(-1);
				if (nouvelle) {
					this.commencerAjout(nouvelle);
				}
			}
		);
	}

	modifierSaison(saison: SaisonAdmin): void {
		this.creation.set(false);
		this.saisonEditee.set(saison.id);
		this.formSaison.reset({ titre: saison.titre ?? '', annee: saison.annee, synopsis: saison.synopsis ?? '' });
	}

	enregistrerSaison(saison: SaisonAdmin): void {
		if (this.formSaison.invalid) {
			this.formSaison.markAllAsTouched();
			return;
		}
		const v = this.formSaison.getRawValue();
		this.executer(
			this.serieService.modifierSaison(this.film().id, saison.id, {
				titre: v.titre.trim() || null,
				synopsis: v.synopsis.trim() || null,
				annee: v.annee || null,
			}),
			'Saison enregistrée.',
			() => this.saisonEditee.set(null)
		);
	}

	async supprimerSaison(saison: SaisonAdmin): Promise<void> {
		const nombre = saison.episodes.length;
		const confirme = await this.confirmation.confirmer({
			titre: `Supprimer la saison ${saison.numero} ?`,
			message:
				(nombre ? `Ses ${nombre} épisode${nombre > 1 ? 's' : ''}, avec leurs vidéos et sous-titres, seront supprimés définitivement. ` : '') +
				'Les saisons suivantes seront renumérotées.',
			libelleConfirmer: 'Supprimer',
			danger: true,
		});
		if (confirme) {
			this.executer(this.serieService.supprimerSaison(this.film().id, saison.id), `Saison ${saison.numero} supprimée.`);
		}
	}

	// ------------------------------------------------------------------ épisodes

	commencerAjout(saison: SaisonAdmin): void {
		this.ajoutDans.set(saison.id);
		this.formEpisode.reset({ titre: '', dureeMinutes: saison.episodes.at(-1)?.dureeMinutes ?? null, gratuit: false });
		this.repliees.update((ids) => new Set([...ids].filter((id) => id !== saison.id)));
	}

	ajouterEpisode(saison: SaisonAdmin): void {
		if (this.formEpisode.invalid) {
			this.formEpisode.markAllAsTouched();
			return;
		}
		const v = this.formEpisode.getRawValue();
		this.executer(
			this.serieService.ajouterEpisode(this.film().id, saison.id, {
				titre: v.titre.trim(),
				synopsis: null,
				dureeMinutes: v.dureeMinutes || null,
				gratuit: v.gratuit,
			}),
			`Épisode « ${v.titre.trim()} » ajouté.`,
			// Prêt pour l'épisode suivant : même durée, case « offert » décochée.
			() => this.formEpisode.reset({ titre: '', dureeMinutes: v.dureeMinutes, gratuit: false })
		);
	}

	deplacer(episode: EpisodeAdmin, decalage: number): void {
		this.executer(this.serieService.deplacerEpisode(this.film().id, episode.id, episode.numero + decalage), null);
	}

	async supprimerEpisode(episode: EpisodeAdmin): Promise<void> {
		const confirme = await this.confirmation.confirmer({
			titre: `Supprimer l'épisode ${episode.code} ?`,
			message: `« ${episode.titre} », ses vidéos et ses sous-titres seront supprimés définitivement. Les épisodes suivants seront renumérotés.`,
			libelleConfirmer: 'Supprimer',
			danger: true,
		});
		if (confirme) {
			if (this.episodeOuvert() === episode.id) {
				this.episodeOuvert.set(null);
			}
			this.executer(this.serieService.supprimerEpisode(this.film().id, episode.id), `Épisode ${episode.code} supprimé.`);
		}
	}

	invalide(controle: { invalid: boolean; touched: boolean }): boolean {
		return controle.invalid && controle.touched;
	}

	private executer(action: Observable<FilmAdminDetail>, succes: string | null, ensuite?: (film: FilmAdminDetail) => void): void {
		this.enCours.set(true);
		action.subscribe({
			next: (film) => {
				this.enCours.set(false);
				this.misAJour.emit(film);
				if (succes) {
					this.messageService.succes(succes);
				}
				ensuite?.(film);
			},
			error: (err) => {
				this.enCours.set(false);
				this.messageService.erreur(messageErreur(err));
			},
		});
	}
}
