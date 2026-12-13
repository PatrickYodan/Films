import { TestBed } from '@angular/core/testing';
import { DUREE_MIN_MS, PreloaderService } from './preloader.service';

describe('PreloaderService', () => {
	let preloader: HTMLDivElement;

	beforeEach(() => {
		vi.useFakeTimers();
		// Page ouverte à l'instant : toute la durée minimale reste à afficher
		vi.spyOn(performance, 'now').mockReturnValue(0);
		document.documentElement.classList.add('ngoma-chargement');
		preloader = document.createElement('div');
		preloader.id = 'ngoma-preloader';
		document.body.appendChild(preloader);
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
		preloader.remove();
		document.documentElement.classList.remove('ngoma-chargement');
	});

	it('reste affiché pendant la durée minimale, puis sort et se retire', async () => {
		TestBed.inject(PreloaderService).masquer();

		await vi.advanceTimersByTimeAsync(DUREE_MIN_MS - 200);
		expect(preloader.classList.contains('ngp-termine')).toBe(false);

		await vi.advanceTimersByTimeAsync(300);
		expect(preloader.classList.contains('ngp-termine')).toBe(true);

		await vi.advanceTimersByTimeAsync(300);
		expect(preloader.classList.contains('ngp-sortie')).toBe(true);
		expect(document.documentElement.classList.contains('ngoma-chargement')).toBe(false);

		await vi.advanceTimersByTimeAsync(1300);
		expect(document.getElementById('ngoma-preloader')).toBeNull();
	});

	it("se passe tout de suite d'un clic", async () => {
		TestBed.inject(PreloaderService).masquer();
		await vi.advanceTimersByTimeAsync(1300); // polices prêtes
		expect(preloader.classList.contains('ngp-termine')).toBe(false);

		preloader.dispatchEvent(new Event('pointerdown'));
		await vi.advanceTimersByTimeAsync(10);
		expect(preloader.classList.contains('ngp-termine')).toBe(true);
	});

	it("ne fait rien de plus s'il est appelé plusieurs fois", async () => {
		const service = TestBed.inject(PreloaderService);
		service.masquer();
		service.masquer();
		await vi.advanceTimersByTimeAsync(DUREE_MIN_MS + 2000);
		expect(document.getElementById('ngoma-preloader')).toBeNull();
	});

	it('confie le rythme et la sortie aux animations GSAP quand elles sont chargées', async () => {
		let finirAnimation!: () => void;
		const terminer = vi.fn((debutSortie: () => void) => {
			debutSortie();
			return new Promise<void>((fin) => (finirAnimation = fin));
		});
		(window as unknown as { ngomaPreloader?: unknown }).ngomaPreloader = { terminer };
		try {
			TestBed.inject(PreloaderService).masquer();
			// Pas de durée minimale : la timeline GSAP règle le rythme ; seules les polices sont attendues
			await vi.advanceTimersByTimeAsync(1300);

			expect(terminer).toHaveBeenCalledTimes(1);
			expect(preloader.classList.contains('ngp-termine')).toBe(false);
			expect(document.documentElement.classList.contains('ngoma-chargement')).toBe(false);
			expect(document.getElementById('ngoma-preloader')).not.toBeNull();

			finirAnimation();
			await vi.advanceTimersByTimeAsync(0);
			expect(document.getElementById('ngoma-preloader')).toBeNull();
		} finally {
			delete (window as unknown as { ngomaPreloader?: unknown }).ngomaPreloader;
		}
	});
});
