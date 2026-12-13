import { Component, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Qualite } from '../../../models/qualite.model';
import { Saison } from '../../../models/serie.model';
import { formaterDuree } from '../../../services/format';
import { IconeComponent } from '../../shared/icone/icone.component';
import { FluxDirective } from '../../shared/flux/flux.directive';

/**
 * Fiche d'une série : choix de la saison et liste de ses épisodes (seuls les épisodes lisibles sont fournis par l'API).
 */
@Component({
	selector: 'app-liste-episodes',
	imports: [RouterLink, IconeComponent, FluxDirective],
	templateUrl: './liste-episodes.component.html',
	styleUrl: './liste-episodes.component.scss',
})
export class ListeEpisodesComponent {
	readonly slug = input.required<string>();
	readonly saisons = input.required<Saison[]>();
	/** Qualité choisie sur la fiche, transmise au lecteur. */
	readonly qualite = input<Qualite>('STANDARD_480P');
	/** Épisode en cours (reprise), mis en évidence et dont la saison est ouverte par défaut. */
	readonly episodeEnCours = input<number | null>(null);

	protected readonly visibles = computed(() => this.saisons().filter((s) => s.episodes.length > 0));
	protected readonly saisonChoisie = linkedSignal(() => {
		const enCours = this.episodeEnCours();
		const saisons = this.visibles();
		return (saisons.find((s) => s.episodes.some((e) => e.id === enCours)) ?? saisons[0])?.id ?? null;
	});
	protected readonly saison = computed(() => this.visibles().find((s) => s.id === this.saisonChoisie()) ?? null);

	protected duree(minutes: number | null): string {
		return formaterDuree(minutes);
	}

	choisir(id: number): void {
		this.saisonChoisie.set(id);
	}
}
