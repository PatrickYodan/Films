import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FilmAdminDetail } from '../../../models/admin-film.model';
import { AdminEpisodeComponent } from '../admin-episode/admin-episode.component';
import { AdminSaisonsComponent } from './admin-saisons.component';

const SERIE = {
	id: 7,
	type: 'SERIE',
	version: 2,
	elementsManquants: [],
	saisons: [
		{
			id: 11,
			numero: 1,
			titre: null,
			libelle: 'Saison 1',
			synopsis: null,
			annee: 2025,
			episodes: [
				{ id: 101, numero: 1, code: 'S1 É1', titre: 'Pilote', synopsis: null, dureeMinutes: 45, vignetteUrl: null, gratuit: true,
					videos: [{ qualite: 'HD_1080P', cheminHls: 'https://cdn.exemple.com/p.m3u8', tailleOctets: null }], sousTitres: [] },
				{ id: 102, numero: 2, code: 'S1 É2', titre: 'La suite', synopsis: null, dureeMinutes: 44, vignetteUrl: null, gratuit: false,
					videos: [], sousTitres: [] },
			],
		},
	],
} as unknown as FilmAdminDetail;

describe('AdminSaisonsComponent', () => {
	let http: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
		http = TestBed.inject(HttpTestingController);
	});

	function creer() {
		const fixture = TestBed.createComponent(AdminSaisonsComponent);
		fixture.componentRef.setInput('film', SERIE);
		fixture.detectChanges();
		return fixture;
	}

	it('affiche les saisons, les épisodes et ce qui leur manque', () => {
		const texte = creer().nativeElement.textContent as string;
		expect(texte).toContain('Saison 1');
		expect(texte).toContain('2 épisodes · 2025');
		expect(texte).toContain('Pilote');
		expect(texte).toContain('Offert');
		expect(texte).toContain('Sans vidéo');
		expect(texte).toContain('Ajouter la saison 2');
	});

	it("ajoute un épisode à la saison puis transmet la fiche à jour", () => {
		const fixture = creer();
		const composant = fixture.componentInstance;
		const misAJour = vi.fn();
		composant.misAJour.subscribe(misAJour);

		composant.commencerAjout(SERIE.saisons![0]);
		composant['formEpisode'].setValue({ titre: ' Le final ', dureeMinutes: 50, gratuit: false });
		composant.ajouterEpisode(SERIE.saisons![0]);

		const requete = http.expectOne('/ws/admin/film/7/saisons/11/episodes');
		expect(requete.request.method).toBe('POST');
		expect(requete.request.body).toEqual({ titre: 'Le final', synopsis: null, dureeMinutes: 50, gratuit: false });
		requete.flush(SERIE);
		expect(misAJour).toHaveBeenCalledWith(SERIE);
	});

	it('déplace un épisode vers le haut (position = numéro - 1)', () => {
		const fixture = creer();
		fixture.componentInstance.deplacer(SERIE.saisons![0].episodes[1], -1);
		const requete = http.expectOne((r) => r.url === '/ws/admin/film/7/episodes/102/deplacer');
		expect(requete.request.params.get('position')).toBe('1');
	});

	it("ouvre le panneau de l'épisode, qui enregistre les informations puis les liens vidéo", () => {
		const fixture = creer();
		fixture.componentInstance.ouvrirEpisode(SERIE.saisons![0].episodes[0]);
		fixture.detectChanges();
		const panneau = fixture.debugElement.query((e) => e.componentInstance instanceof AdminEpisodeComponent);
		expect(panneau).toBeTruthy();

		(panneau.componentInstance as AdminEpisodeComponent).enregistrer();
		const fiche = http.expectOne('/ws/admin/film/7/episodes/101');
		expect(fiche.request.body).toEqual({ titre: 'Pilote', synopsis: null, dureeMinutes: 45, gratuit: true });
		fiche.flush(SERIE);
		const videos = http.expectOne('/ws/admin/film/7/episodes/101/videos');
		expect(videos.request.body).toEqual([{ qualite: 'HD_1080P', cheminHls: 'https://cdn.exemple.com/p.m3u8', tailleOctets: null }]);
	});

	it('renseigne la saison (facultatif) avant de passer à ses épisodes', () => {
		const fixture = creer();
		const composant = fixture.componentInstance;
		const bouton = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find((b) =>
			b.textContent?.includes('Ajouter la saison 2')
		)!;
		bouton.click();
		fixture.detectChanges();
		expect(fixture.nativeElement.textContent).toContain('Créer la saison et ajouter les épisodes');
		expect(composant['formSaison'].getRawValue()).toEqual({ titre: '', annee: 2025, synopsis: '' });
		http.expectNone('/ws/admin/film/7/saisons');

		composant['formSaison'].patchValue({ titre: ' Le retour ', synopsis: ' La suite. ' });
		composant.ajouterSaison();
		const requete = http.expectOne('/ws/admin/film/7/saisons');
		expect(requete.request.body).toEqual({ titre: 'Le retour', synopsis: 'La suite.', annee: 2025 });
		requete.flush(SERIE);
		expect(composant['creation']()).toBe(false);
		expect(composant['ajoutDans']()).toBe(11);
	});
});
