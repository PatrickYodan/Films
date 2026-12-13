import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { PassAdmin, PassEdition } from '../models/admin-pass.model';
import { PassService } from './pass.service';

/** API du back-office des pass (réservée aux administrateurs). */
@Injectable({
	providedIn: 'root',
})
export class AdminPassService {
	private readonly url = '/ws/admin/pass';
	private readonly http = inject(HttpClient);
	private readonly passService = inject(PassService);

	lister(): Observable<PassAdmin[]> {
		return this.http.get<PassAdmin[]>(this.url + '/lister');
	}

	creer(edition: PassEdition): Observable<PassAdmin> {
		return this.http.post<PassAdmin>(this.url, edition).pipe(tap(() => this.passService.invalider()));
	}

	modifier(id: number, edition: PassEdition): Observable<PassAdmin> {
		return this.http.put<PassAdmin>(`${this.url}/${id}`, edition).pipe(tap(() => this.passService.invalider()));
	}

	mettreEnVente(id: number, enVente: boolean): Observable<PassAdmin> {
		return this.http
			.post<PassAdmin>(`${this.url}/${id}/${enVente ? 'activer' : 'desactiver'}`, null)
			.pipe(tap(() => this.passService.invalider()));
	}

	supprimer(id: number): Observable<void> {
		return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.passService.invalider()));
	}
}
