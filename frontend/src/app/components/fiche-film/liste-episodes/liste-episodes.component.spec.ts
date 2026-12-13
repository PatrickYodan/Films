import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Saison } from '../../../models/serie.model';
import { ListeEpisodesComponent } from './liste-episodes.component';

function episode(id: number, saison: number, numero: number, gratuit = false) {
	return { id, numero, code: `S${saison} É${numero}`, titre: `Épisode ${id}`, synopsis: null, dureeMinutes: 42, vignetteUrl: null, gratuit };
}

const SAISONS: Saison[] = [
	{ id: 1, numero: 1, titre: null, libelle: 'Saison 1', synopsis: null, annee: 2025, episodes: [episode(11, 1, 1, true), episode(12, 1, 2)] },
	{ id: 2, numero: 2, titre: null, libelle: 'Saison 2', synopsis: null, annee: 2026, episodes: [episode(21, 2, 1)] },
	{ id: 3, numero: 3, titre: null, libelle: 'Saison 3', synopsis: null, annee: 2026, episodes: [] },
];

describe('ListeEpisodesComponent', () => {
	beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

	function creer(episodeEnCours: number | null = null) {
		const fixture = TestBed.createComponent(ListeEpisodesComponent);
		fixture.componentRef.setInput('slug', 'ma-serie');
		fixture.componentRef.setInput('saisons', SAISONS);
		fixture.componentRef.setInput('qualite', 'HD_1080P');
		fixture.componentRef.setInput('episodeEnCours', episodeEnCours);
		fixture.detectChanges();
		return fixture.nativeElement as HTMLElement;
	}

	it('affiche les saisons qui ont des épisodes et les épisodes de la première', () => {
		const el = creer();
		const saisons = Array.from(el.querySelectorAll('.segment')).map((b) => b.textContent?.trim());
		expect(saisons).toEqual(['Saison 1', 'Saison 2']);
		const liens = el.querySelectorAll<HTMLAnchorElement>('a.episode');
		expect(liens.length).toBe(2);
		expect(liens[0].getAttribute('href')).toBe('/regarder/ma-serie/episode/11?qualite=HD_1080P');
		expect(liens[0].querySelector('.badge')?.textContent).toContain('Gratuit');
		expect(liens[1].querySelector('.badge')).toBeNull();
	});

	it('ouvre la saison de l’épisode en cours et le met en évidence', () => {
		const el = creer(21);
		const liens = el.querySelectorAll('a.episode');
		expect(liens.length).toBe(1);
		expect(liens[0].classList).toContain('en-cours');
	});

	it('change de saison', () => {
		const fixture = TestBed.createComponent(ListeEpisodesComponent);
		fixture.componentRef.setInput('slug', 'ma-serie');
		fixture.componentRef.setInput('saisons', SAISONS);
		fixture.detectChanges();
		const el = fixture.nativeElement as HTMLElement;
		el.querySelectorAll<HTMLButtonElement>('.segment')[1].click();
		fixture.detectChanges();
		expect(el.querySelectorAll('a.episode').length).toBe(1);
		expect(el.textContent).toContain('S2 É1');
	});
});
