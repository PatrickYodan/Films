import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Visionnage } from '../models/visionnage.model';
import { VisionnageService } from './visionnage.service';

describe('VisionnageService', () => {
	let service: VisionnageService;
	let http: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
		service = TestBed.inject(VisionnageService);
		http = TestBed.inject(HttpTestingController);
	});

	afterEach(() => http.verify());

	it('lit la position d’un épisode', () => {
		let resultat: Visionnage | null | undefined;
		service.position('ma-serie', 12).subscribe((v) => (resultat = v));
		const requete = http.expectOne('/ws/visionnage/ma-serie?episodeId=12');
		requete.flush({ episodeId: 12, positionSecondes: 90, termine: false });
		expect(resultat).toEqual({ episodeId: 12, positionSecondes: 90, termine: false });
	});

	it('renvoie null si jamais regardé (204) ou en cas d’erreur', () => {
		const resultats: (Visionnage | null)[] = [];
		service.position('film').subscribe((v) => resultats.push(v));
		http.expectOne('/ws/visionnage/film').flush(null, { status: 204, statusText: 'No Content' });
		service.position('film').subscribe((v) => resultats.push(v));
		http.expectOne('/ws/visionnage/film').flush(null, { status: 500, statusText: 'Erreur' });
		expect(resultats).toEqual([null, null]);
	});

	it('enregistre la position', () => {
		service.enregistrer('film', { episodeId: null, positionSecondes: 300, termine: false }).subscribe();
		const requete = http.expectOne('/ws/visionnage/film');
		expect(requete.request.method).toBe('PUT');
		expect(requete.request.body).toEqual({ episodeId: null, positionSecondes: 300, termine: false });
		requete.flush(null);
	});
});
