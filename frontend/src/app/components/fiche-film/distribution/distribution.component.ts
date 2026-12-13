import { Component, computed, input } from '@angular/core';
import { MembreDistribution } from '../../../models/film.model';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { FluxDirective } from '../../shared/flux/flux.directive';

/**
 * Fiche film : distribution (acteurs, réalisation…) dans l'ordre saisi au back-office.
 * Rien n'est affiché si la distribution n'a pas été renseignée.
 */
@Component({
	selector: 'app-distribution',
	imports: [AvatarComponent, FluxDirective],
	templateUrl: './distribution.component.html',
	styleUrl: './distribution.component.scss',
})
export class DistributionComponent {
	readonly membres = input<MembreDistribution[]>([]);

	/** Réalisation, scénario et production, regroupés par fonction (« Réalisation : A, B »). */
	protected readonly equipe = computed(() => {
		const groupes = new Map<string, string[]>();
		for (const m of this.membres()) {
			if (m.fonction !== 'ACTEUR') {
				groupes.set(m.fonctionLibelle, [...(groupes.get(m.fonctionLibelle) ?? []), m.nom]);
			}
		}
		return [...groupes].map(([fonction, noms]) => ({ fonction, noms: noms.join(', ') }));
	});
	protected readonly acteurs = computed(() => this.membres().filter((m) => m.fonction === 'ACTEUR'));
}
