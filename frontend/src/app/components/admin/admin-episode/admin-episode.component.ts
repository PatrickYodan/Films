import { HttpEventType } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription, switchMap } from 'rxjs';
import {
	FichierVideo,
	FilmAdminDetail,
	MOTIF_CHEMIN_HLS,
	MOTIF_LANGUE,
	TAILLE_MAX_IMAGE,
	TAILLE_MAX_VIDEO,
	TYPES_IMAGE,
} from '../../../models/admin-film.model';
import { messageErreur } from '../../../models/application-erreur.model';
import { QUALITES, Qualite } from '../../../models/qualite.model';
import { EpisodeAdmin } from '../../../models/serie.model';
import { AdminSerieService } from '../../../services/admin-serie.service';
import { ApplicationMessageService } from '../../../services/message.service';
import { IconeComponent } from '../../shared/icone/icone.component';

/** « 1,2 Go » ou « 350 Mo ». */
export function formaterTaille(octets: number | null | undefined): string | null {
	if (!octets) {
		return null;
	}
	return octets >= 1e9
		? `${(octets / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go`
		: `${Math.max(1, Math.round(octets / 1e6))} Mo`;
}

/**
 * Panneau d'un épisode dans le back-office : informations, vignette, vidéos (une par qualité) et sous-titres.
 * Les fichiers sont enregistrés dès l'envoi ; « Enregistrer l'épisode » enregistre les informations et les liens.
 */
@Component({
	selector: 'app-admin-episode',
	imports: [ReactiveFormsModule, IconeComponent],
	templateUrl: './admin-episode.component.html',
	styleUrl: './admin-episode.component.scss',
})
export class AdminEpisodeComponent {
	readonly film = input.required<FilmAdminDetail>();
	readonly episode = input.required<EpisodeAdmin>();
	/** Fiche de la série renvoyée par le serveur après chaque modification. */
	readonly misAJour = output<FilmAdminDetail>();
	readonly fermer = output<void>();

	private readonly serieService = inject(AdminSerieService);
	private readonly messageService = inject(ApplicationMessageService);
	private readonly fb = inject(NonNullableFormBuilder);

	protected readonly qualites = QUALITES;
	protected readonly formulaire = this.fb.group({
		titre: ['', [Validators.required, Validators.maxLength(255)]],
		dureeMinutes: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(600)]),
		synopsis: ['', Validators.maxLength(2000)],
		gratuit: [false],
		videos: this.fb.group({
			ECO_240P: ['', Validators.pattern(MOTIF_CHEMIN_HLS)],
			STANDARD_480P: ['', Validators.pattern(MOTIF_CHEMIN_HLS)],
			HD_1080P: ['', Validators.pattern(MOTIF_CHEMIN_HLS)],
		}),
	});
	protected readonly nouveauSousTitre = this.fb.group({
		langue: ['', [Validators.required, Validators.pattern(MOTIF_LANGUE)]],
		libelle: ['', [Validators.required, Validators.maxLength(50)]],
	});

	protected readonly enCours = signal(false);
	protected readonly envoiVignette = signal(false);
	protected readonly envoiSousTitre = signal(false);
	protected readonly envois = signal<Partial<Record<Qualite, number>>>({});
	protected readonly erreurs = signal<Partial<Record<Qualite | 'vignette' | 'sousTitre' | 'general', string>>>({});
	private readonly abonnements: Partial<Record<Qualite, Subscription>> = {};

	/** Le formulaire n'est rempli qu'en changeant d'épisode : les saisies en cours survivent aux envois de fichiers. */
	private readonly episodeId = computed(() => this.episode().id);
	protected readonly videos = computed(() => this.episode().videos);

	constructor() {
		effect(() => {
			this.episodeId();
			untracked(() => this.remplir(this.episode()));
		});
		inject(DestroyRef).onDestroy(() => Object.values(this.abonnements).forEach((a) => a?.unsubscribe()));
	}

	taille(qualite: Qualite): string | null {
		return formaterTaille(this.videos().find((v) => v.qualite === qualite)?.tailleOctets);
	}

	invalide(controle: { invalid: boolean; touched: boolean }): boolean {
		return controle.invalid && controle.touched;
	}

	// ------------------------------------------------------------------ informations et liens

	enregistrer(): void {
		if (this.formulaire.invalid) {
			this.formulaire.markAllAsTouched();
			return;
		}
		const v = this.formulaire.getRawValue();
		const filmId = this.film().id;
		const episodeId = this.episode().id;
		this.enCours.set(true);
		this.erreur('general', undefined);
		this.serieService
			.modifierEpisode(filmId, episodeId, {
				titre: v.titre.trim(),
				synopsis: v.synopsis.trim() || null,
				dureeMinutes: v.dureeMinutes || null,
				gratuit: v.gratuit,
			})
			.pipe(switchMap(() => this.serieService.remplacerVideos(filmId, episodeId, this.lignesVideos())))
			.subscribe({
				next: (film) => {
					this.enCours.set(false);
					this.formulaire.markAsPristine();
					this.misAJour.emit(film);
					this.messageService.succes(`Épisode « ${v.titre.trim()} » enregistré.`);
				},
				error: (err) => {
					this.enCours.set(false);
					this.erreur('general', messageErreur(err, 'L’épisode n’a pas pu être enregistré.'));
				},
			});
	}

	private lignesVideos(): FichierVideo[] {
		const liens = this.formulaire.controls.videos.getRawValue();
		return (Object.keys(liens) as Qualite[])
			.filter((q) => liens[q].trim())
			.map((q) => ({
				qualite: q,
				cheminHls: liens[q].trim(),
				// La taille n'est connue que pour un fichier envoyé, et reste valable tant que le lien ne change pas.
				tailleOctets: this.videos().find((x) => x.qualite === q && x.cheminHls === liens[q].trim())?.tailleOctets ?? null,
			}));
	}

	// ------------------------------------------------------------------ vignette

	choisirVignette(event: Event): void {
		const champ = event.target as HTMLInputElement;
		const fichier = champ.files?.[0];
		champ.value = '';
		if (!fichier) {
			return;
		}
		if (!TYPES_IMAGE.includes(fichier.type) || fichier.size > TAILLE_MAX_IMAGE) {
			this.erreur('vignette', 'Choisissez une image JPEG, PNG ou WebP de 5 Mo maximum.');
			return;
		}
		this.erreur('vignette', undefined);
		this.envoiVignette.set(true);
		this.serieService.envoyerVignette(this.film().id, this.episode().id, fichier).subscribe({
			next: (film) => {
				this.envoiVignette.set(false);
				this.misAJour.emit(film);
				this.messageService.succes('Vignette enregistrée.');
			},
			error: (err) => {
				this.envoiVignette.set(false);
				this.erreur('vignette', messageErreur(err));
			},
		});
	}

	// ------------------------------------------------------------------ vidéos

	choisirVideo(qualite: Qualite, event: Event): void {
		const champ = event.target as HTMLInputElement;
		const fichier = champ.files?.[0];
		champ.value = '';
		if (!fichier) {
			return;
		}
		const estMp4 = fichier.type === 'video/mp4' || fichier.name.toLowerCase().endsWith('.mp4');
		if (!estMp4 || fichier.size > TAILLE_MAX_VIDEO) {
			this.erreur(qualite, 'Choisissez un fichier vidéo MP4 de 4 Go maximum.');
			return;
		}
		this.erreur(qualite, undefined);
		this.majEnvoi(qualite, 0);
		this.abonnements[qualite] = this.serieService.envoyerVideo(this.film().id, this.episode().id, qualite, fichier).subscribe({
			next: (evenement) => {
				if (evenement.type === HttpEventType.UploadProgress && evenement.total) {
					this.majEnvoi(qualite, Math.round((100 * evenement.loaded) / evenement.total));
				} else if (evenement.type === HttpEventType.Response && evenement.body) {
					const episode = evenement.body.saisons?.flatMap((s) => s.episodes).find((e) => e.id === this.episode().id);
					const controle = this.formulaire.controls.videos.controls[qualite];
					controle.setValue(episode?.videos.find((v) => v.qualite === qualite)?.cheminHls ?? '');
					controle.markAsPristine();
					this.majEnvoi(qualite, undefined);
					delete this.abonnements[qualite];
					this.misAJour.emit(evenement.body);
					this.messageService.succes('Vidéo enregistrée.');
				}
			},
			error: (err) => {
				this.majEnvoi(qualite, undefined);
				delete this.abonnements[qualite];
				this.erreur(qualite, messageErreur(err, 'L’envoi de la vidéo a échoué.'));
			},
		});
	}

	annulerVideo(qualite: Qualite): void {
		this.abonnements[qualite]?.unsubscribe();
		delete this.abonnements[qualite];
		this.majEnvoi(qualite, undefined);
	}

	private majEnvoi(qualite: Qualite, pourcentage: number | undefined): void {
		this.envois.update((envois) => {
			const copie = { ...envois };
			if (pourcentage === undefined) {
				delete copie[qualite];
			} else {
				copie[qualite] = pourcentage;
			}
			return copie;
		});
	}

	// ------------------------------------------------------------------ sous-titres

	choisirSousTitre(event: Event): void {
		const champ = event.target as HTMLInputElement;
		const fichier = champ.files?.[0];
		champ.value = '';
		if (!fichier) {
			return;
		}
		if (this.nouveauSousTitre.invalid) {
			this.nouveauSousTitre.markAllAsTouched();
			this.erreur('sousTitre', 'Renseignez d’abord la langue (fr, en, wo…) et le libellé.');
			return;
		}
		const nom = fichier.name.toLowerCase();
		if (!(nom.endsWith('.vtt') || nom.endsWith('.srt')) || fichier.size > 1024 * 1024) {
			this.erreur('sousTitre', 'Choisissez un fichier .vtt ou .srt de 1 Mo maximum.');
			return;
		}
		const { langue, libelle } = this.nouveauSousTitre.getRawValue();
		this.erreur('sousTitre', undefined);
		this.envoiSousTitre.set(true);
		this.serieService
			.envoyerSousTitre(this.film().id, this.episode().id, langue.trim().toLowerCase(), libelle.trim(), fichier)
			.subscribe({
				next: (film) => {
					this.envoiSousTitre.set(false);
					this.nouveauSousTitre.reset();
					this.misAJour.emit(film);
					this.messageService.succes('Sous-titres enregistrés.');
				},
				error: (err) => {
					this.envoiSousTitre.set(false);
					this.erreur('sousTitre', messageErreur(err, 'L’envoi des sous-titres a échoué.'));
				},
			});
	}

	retirerSousTitre(langue: string): void {
		const restants = this.episode().sousTitres.filter((s) => s.langue !== langue);
		this.serieService.remplacerSousTitres(this.film().id, this.episode().id, restants).subscribe({
			next: (film) => this.misAJour.emit(film),
			error: (err) => this.erreur('sousTitre', messageErreur(err)),
		});
	}

	// ------------------------------------------------------------------ outils

	private erreur(cle: Qualite | 'vignette' | 'sousTitre' | 'general', texte: string | undefined): void {
		this.erreurs.update((e) => ({ ...e, [cle]: texte }));
	}

	private remplir(episode: EpisodeAdmin): void {
		const chemin = (q: Qualite) => episode.videos.find((v) => v.qualite === q)?.cheminHls ?? '';
		this.formulaire.reset({
			titre: episode.titre,
			dureeMinutes: episode.dureeMinutes,
			synopsis: episode.synopsis ?? '',
			gratuit: episode.gratuit,
			videos: { ECO_240P: chemin('ECO_240P'), STANDARD_480P: chemin('STANDARD_480P'), HD_1080P: chemin('HD_1080P') },
		});
		this.nouveauSousTitre.reset();
		this.erreurs.set({});
	}
}
