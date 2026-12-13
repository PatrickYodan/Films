import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { messageErreur } from '../../models/application-erreur.model';
import { FilmDetail } from '../../models/film.model';
import { QUALITES, Qualite } from '../../models/qualite.model';
import { AuthService } from '../../services/auth.service';
import { FilmService } from '../../services/film.service';
import { formaterDuree } from '../../services/format';
import { VisionnageService } from '../../services/visionnage.service';
import { FilmRailComponent } from '../shared/film-rail/film-rail.component';
import { IconeComponent } from '../shared/icone/icone.component';
import { SqueletteComponent } from '../shared/squelette/squelette.component';
import { DistributionComponent } from './distribution/distribution.component';
import { ListeEpisodesComponent } from './liste-episodes/liste-episodes.component';
import { FluxDirective } from '../shared/flux/flux.directive';

export const CLE_QUALITE = 'ngoma_qualite';

@Component({
	selector: 'app-fiche-film',
	imports: [RouterLink, FilmRailComponent, IconeComponent, SqueletteComponent, DistributionComponent, ListeEpisodesComponent, FluxDirective],
	templateUrl: './fiche-film.component.html',
	styleUrl: './fiche-film.component.scss',
})
export class FicheFilmComponent {
	/** Paramètre de route :slug (withComponentInputBinding). */
	readonly slug = input.required<string>();

	private readonly filmService = inject(FilmService);
	private readonly router = inject(Router);
	private readonly auth = inject(AuthService);
	private readonly visionnageService = inject(VisionnageService);

	protected readonly erreur = signal<string | null>(null);
	protected readonly film = toSignal(
		toObservable(this.slug).pipe(
			tap(() => this.erreur.set(null)),
			switchMap((slug) =>
				this.filmService.detail(slug).pipe(
					catchError((err) => {
						this.erreur.set(messageErreur(err, 'Ce film est introuvable.'));
						return of(null);
					})
				)
			)
		),
		{ initialValue: null }
	);

	protected readonly similaires = toSignal(
		toObservable(this.film).pipe(
			switchMap((film) =>
				film?.genres.length
					? this.filmService.lister({ genreId: film.genres[0].id }, 0, 13).pipe(
							map((page) => page.contenu.filter((f) => f.id !== film.id).slice(0, 12)),
							catchError(() => of([]))
						)
					: of([])
			)
		),
		{ initialValue: [] }
	);

	protected readonly duree = computed(() => formaterDuree(this.film()?.dureeMinutes));
	protected readonly estSerie = computed(() => this.film()?.type === 'SERIE');
	/** Épisodes lisibles de la série, dans l'ordre (saison puis numéro). */
	private readonly episodes = computed(() => (this.film()?.saisons ?? []).flatMap((s) => s.episodes));
	protected readonly nombreSaisons = computed(() => (this.film()?.saisons ?? []).filter((s) => s.episodes.length).length);

	/** Dernière position de l'utilisateur connecté (reprise). */
	protected readonly visionnage = toSignal(
		toObservable(this.film).pipe(
			switchMap((film) => (film && this.auth.connecte() ? this.visionnageService.position(film.slug) : of(null)))
		),
		{ initialValue: null }
	);

	/**
	 * Bouton principal. Film : « Regarder » ou « Reprendre ». Série : premier épisode, épisode commencé,
	 * ou épisode suivant le dernier terminé.
	 */
	protected readonly aLire = computed<{ libelle: string; episodeId: number | null }>(() => {
		const v = this.visionnage();
		if (!this.estSerie()) {
			return { libelle: v && !v.termine && v.positionSecondes > 5 ? 'Reprendre' : 'Regarder', episodeId: null };
		}
		const episodes = this.episodes();
		const index = v ? episodes.findIndex((e) => e.id === v.episodeId) : -1;
		if (index >= 0 && !v!.termine) {
			return { libelle: 'Reprendre ' + episodes[index].code, episodeId: episodes[index].id };
		}
		const suivant = index >= 0 ? episodes[index + 1] : undefined;
		const episode = suivant ?? episodes[0];
		return episode ? { libelle: 'Regarder ' + episode.code, episodeId: episode.id } : { libelle: 'Regarder', episodeId: null };
	});
	protected readonly bandeauCharge = signal(false);
	protected readonly afficheChargee = signal(false);

	protected readonly qualites = QUALITES;
	protected readonly qualite = signal<Qualite>((localStorage.getItem(CLE_QUALITE) as Qualite) ?? 'STANDARD_480P');

	choisirQualite(qualite: Qualite): void {
		this.qualite.set(qualite);
		localStorage.setItem(CLE_QUALITE, qualite);
	}

	regarder(film: FilmDetail): void {
		const episodeId = this.aLire().episodeId;
		const chemin = episodeId !== null ? ['/regarder', film.slug, 'episode', episodeId] : ['/regarder', film.slug];
		this.router.navigate(chemin, { queryParams: { qualite: this.qualite() } });
	}
}
