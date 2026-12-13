import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Pass } from '../models/pass.model';

@Injectable({
	providedIn: 'root',
})
export class PassService {
	private readonly url = '/ws/pass';
	private readonly http = inject(HttpClient);

	/** Référentiel mis en cache pour la durée de la session (rechargé après une modification dans le back-office). */
	private liste$ = this.charger();

	lister(): Observable<Pass[]> {
		return this.liste$;
	}

	/** Oublie la liste en cache : la page Abonnement affichera les nouveaux prix sans recharger le site. */
	invalider(): void {
		this.liste$ = this.charger();
	}

	private charger(): Observable<Pass[]> {
		return this.http.get<Pass[]>(this.url + '/lister').pipe(shareReplay(1));
	}
}
