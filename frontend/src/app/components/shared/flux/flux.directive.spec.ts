import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FluxDirective } from './flux.directive';

@Component({
	imports: [FluxDirective],
	template: `<span class="vague" appFlux>Vague</span><span class="flotte" appFlux="flottement">Flotte</span>`,
})
class HoteComponent {}

describe('FluxDirective', () => {
	const global = globalThis as { gsap?: unknown };

	afterEach(() => {
		delete global.gsap;
	});

	function creer() {
		const fixture = TestBed.createComponent(HoteComponent);
		fixture.detectChanges();
		return fixture;
	}

	it('ne touche à rien sans GSAP : les objets restent affichés', () => {
		const el = creer().nativeElement as HTMLElement;
		expect(el.querySelector<HTMLElement>('.vague')?.style.opacity).toBe('');
		expect(el.querySelector<HTMLElement>('.flotte')?.style.transform).toBe('');
	});

	it('lance un flottement continu et l’arrête quand l’objet disparaît', () => {
		const animations: { cible: Element; valeurs: Record<string, unknown> }[] = [];
		const tuees: Element[] = [];
		global.gsap = {
			set: () => undefined,
			to: (cible: Element, valeurs: Record<string, unknown>) => {
				animations.push({ cible, valeurs });
				return { kill: () => undefined };
			},
			quickTo: () => () => undefined,
			killTweensOf: (cible: Element) => tuees.push(cible),
			utils: { random: (min: number) => min },
		};
		const fixture = creer();
		const flotte = (fixture.nativeElement as HTMLElement).querySelector('.flotte')!;

		const flottement = animations.find((a) => a.cible === flotte);
		expect(flottement?.valeurs['repeat']).toBe(-1);
		expect(flottement?.valeurs['yoyo']).toBe(true);

		fixture.destroy();
		expect(tuees).toContain(flotte);
	});
});
