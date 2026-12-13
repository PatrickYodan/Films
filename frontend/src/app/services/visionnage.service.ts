import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { Visionnage } from '../models/visionnage.model';

/** Reprise de lecture : position enregistrée par le lecteur, relue par la fiche et à l'ouverture du lecteur. */
@Injectable({
	providedIn: 'root',
})
export class VisionnageService {
	private readonly url = '/ws/visionnage';
	private readonly http = inject(HttpClient);

	/**
	 * Dernière position (dernier épisode regardé pour une série), ou celle d'un épisode.
	 * null si jamais regardé ; une erreur est sans gravité (on démarre au début).
	 */
	position(slug: string, episodeId?: number | null): Observable<Visionnage | null> {
		let params = new HttpParams();
		if (episodeId != null) {
			params = params.set('episodeId', episodeId);
		}
		return this.http.get<Visionnage | null>(`${this.url}/${encodeURIComponent(slug)}`, { params }).pipe(
			map((v) => v ?? null),
			catchError(() => of(null)),
		);
	}

	enregistrer(slug: string, visionnage: Visionnage): Observable<void> {
		return this.http.put<void>(`${this.url}/${encodeURIComponent(slug)}`, visionnage);
	}
}
