import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FilmResume } from '../../../models/film.model';
import { formaterDuree } from '../../../services/format';
import { IconeComponent } from '../icone/icone.component';
import { FluxDirective } from '../flux/flux.directive';

@Component({
	selector: 'app-film-card',
	imports: [RouterLink, IconeComponent, FluxDirective],
	templateUrl: './film-card.component.html',
	styleUrl: './film-card.component.scss',
})
export class FilmCardComponent {
	readonly film = input.required<FilmResume>();

	/** L'affiche apparaît en fondu une fois chargée. */
	protected readonly afficheChargee = signal(false);

	protected readonly meta = computed(() => {
		const f = this.film();
		if (f.type === 'SERIE') {
			const n = f.nombreSaisons ?? 0;
			return [f.annee, n > 0 ? `${n} saison${n > 1 ? 's' : ''}` : null, f.genres[0]].filter(Boolean).join(' · ');
		}
		return [f.annee, formaterDuree(f.dureeMinutes), f.genres[0]].filter(Boolean).join(' · ');
	});
}
