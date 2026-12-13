import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import { PassAdmin } from '../../../models/admin-pass.model';
import { AdminPassFormComponent, creerFormulairePass } from './admin-pass-form.component';

const PASS: PassAdmin = {
	id: 3,
	code: 'PASS_SEMAINE',
	nom: 'Pass Semaine',
	dureeHeures: 168,
	prixFcfa: 1000,
	ecransMax: 1,
	qualiteMax: 'HD_1080P',
	etiquette: 'Le plus choisi',
	description: null,
	actif: true,
	abonnesActifs: 2,
	ventes: 5,
	revenusFcfa: 5000,
	supprimable: false,
	version: 4,
	modifieLe: null,
};

describe('AdminPassFormComponent', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
	});

	it('valide le prix et la durée totale (1 h à 365 jours)', () => {
		const formulaire = creerFormulairePass(TestBed.inject(NonNullableFormBuilder));
		formulaire.patchValue({ nom: 'Pass Week-end', prixFcfa: 500, duree: 2, unite: 'jours' });
		expect(formulaire.valid).toBe(true);

		formulaire.patchValue({ prixFcfa: 50 });
		expect(formulaire.controls.prixFcfa.hasError('min')).toBe(true);

		formulaire.patchValue({ prixFcfa: 500, duree: 366, unite: 'jours' });
		expect(formulaire.hasError('duree')).toBe(true);
		formulaire.patchValue({ unite: 'heures' });
		expect(formulaire.valid).toBe(true);
	});

	it('envoie la durée en heures et la version du pass modifié', () => {
		const fixture = TestBed.createComponent(AdminPassFormComponent);
		fixture.componentRef.setInput('pass', PASS);
		fixture.detectChanges();

		const champDuree = fixture.nativeElement.querySelector('#pass-duree') as HTMLInputElement;
		expect(champDuree.value).toBe('7');

		fixture.componentInstance.enregistrer();
		const requete = TestBed.inject(HttpTestingController).expectOne('/ws/admin/pass/3');
		expect(requete.request.method).toBe('PUT');
		expect(requete.request.body).toEqual(
			expect.objectContaining({ dureeHeures: 168, prixFcfa: 1000, etiquette: 'Le plus choisi', description: null, version: 4 })
		);
	});

	it("n'envoie rien tant que le formulaire est invalide", () => {
		const fixture = TestBed.createComponent(AdminPassFormComponent);
		fixture.detectChanges();
		fixture.componentInstance.enregistrer();
		TestBed.inject(HttpTestingController).expectNone('/ws/admin/pass');
		fixture.detectChanges();
		expect(fixture.nativeElement.textContent).toContain('Le nom est obligatoire');
	});
});
