import { TestBed } from '@angular/core/testing';
import { MembreDistribution } from '../../../models/film.model';
import { DistributionComponent } from './distribution.component';

const MEMBRES: MembreDistribution[] = [
	{ nom: 'Awa Diallo', fonction: 'REALISATEUR', fonctionLibelle: 'Réalisateur', role: null, photoUrl: null },
	{ nom: 'Koffi Yao', fonction: 'ACTEUR', fonctionLibelle: 'Acteur', role: 'Le chauffeur', photoUrl: null },
	{ nom: 'Mariam Traoré', fonction: 'ACTEUR', fonctionLibelle: 'Acteur', role: null, photoUrl: null },
	{ nom: 'Ibrahim Koné', fonction: 'REALISATEUR', fonctionLibelle: 'Réalisateur', role: null, photoUrl: null },
];

describe('DistributionComponent', () => {
	function creer(membres: MembreDistribution[]) {
		const fixture = TestBed.createComponent(DistributionComponent);
		fixture.componentRef.setInput('membres', membres);
		fixture.detectChanges();
		return fixture.nativeElement as HTMLElement;
	}

	it('regroupe l’équipe par fonction et liste les acteurs avec leur rôle', () => {
		const el = creer(MEMBRES);
		expect(el.querySelector('.equipe')?.textContent).toContain('Awa Diallo, Ibrahim Koné');
		const acteurs = Array.from(el.querySelectorAll('.acteurs li')).map((li) => li.textContent?.replace(/\s+/g, ' ').trim());
		expect(acteurs.length).toBe(2);
		expect(acteurs[0]).toContain('Koffi Yao');
		expect(acteurs[0]).toContain('Le chauffeur');
		expect(acteurs[1]).toContain('Acteur');
	});

	it('n’affiche rien sans distribution', () => {
		expect(creer([]).querySelector('.distribution')).toBeNull();
	});
});
