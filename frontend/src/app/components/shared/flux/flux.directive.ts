import { DestroyRef, Directive, ElementRef, inject, input, OnInit } from '@angular/core';

/**
 * Animations « flow » des objets du site, avec GSAP (déjà chargé globalement pour le préchargeur, aucun poids
 * ajouté au bundle) :
 *  - `appFlux` ou `appFlux="vague"`  : l'objet arrive en vague fluide quand il entre à l'écran ; les objets qui
 *                                      apparaissent ensemble se suivent (rails, grilles, listes) ;
 *  - `appFlux="flottement"`          : léger mouvement continu, comme porté par l'air (pastilles d'icônes) ;
 *  - `appFlux="inclinaison"`         : l'objet s'incline en 3D en suivant la souris, puis revient avec souplesse.
 * Sans GSAP (tests), sans IntersectionObserver ou avec prefers-reduced-motion : aucun effet, l'objet reste affiché.
 * Ne pas l'utiliser sur un élément qui porte la classe CSS `apparition` (son animation CSS l'emporterait).
 */
export type ModeFlux = '' | 'vague' | 'flottement' | 'inclinaison';

interface Animation {
	kill(): void;
}
interface Gsap {
	set(cible: Element, valeurs: object): void;
	to(cible: Element, valeurs: object): Animation;
	quickTo(cible: Element, propriete: string, valeurs: object): (valeur: number) => void;
	killTweensOf(cible: Element): void;
	utils: { random(min: number, max: number): number };
}

const gsapGlobal = (): Gsap | null => (globalThis as { gsap?: Gsap }).gsap ?? null;
const mouvementReduit = (): boolean => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Un seul observateur pour tout le site : les objets qui entrent à l'écran ensemble forment une vague. */
let observateur: IntersectionObserver | null = null;
const enAttente = new Map<Element, (rang: number) => void>();

/**
 * Les vagues attendent la fin du préchargeur (classe `ngoma-chargement` retirée de <html> au début de son fondu),
 * sinon elles se joueraient derrière lui sans être vues.
 */
let preloaderParti: Promise<void> | null = null;
function apresPreloader(): Promise<void> {
	preloaderParti ??= new Promise((resolu) => {
		const racine = document.documentElement;
		if (!racine.classList.contains('ngoma-chargement')) {
			resolu();
			return;
		}
		const surveillance = new MutationObserver(() => {
			if (!racine.classList.contains('ngoma-chargement')) {
				surveillance.disconnect();
				setTimeout(resolu, 350); // la vague se voit à travers le fondu du préchargeur
			}
		});
		surveillance.observe(racine, { attributes: true, attributeFilter: ['class'] });
	});
	return preloaderParti;
}

function observer(element: Element, entrer: (rang: number) => void): void {
	enAttente.set(element, entrer);
	void apresPreloader().then(() => {
		if (enAttente.has(element)) {
			surveiller(element);
		}
	});
}

function surveiller(element: Element): void {
	observateur ??= new IntersectionObserver(
		(entrees) => {
			entrees
				.filter((e) => e.isIntersecting)
				.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
				.forEach((e, rang) => {
					const rappel = enAttente.get(e.target);
					oublier(e.target);
					rappel?.(rang);
				});
		},
		{ threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
	);
	observateur.observe(element);
}

function oublier(element: Element): void {
	enAttente.delete(element);
	observateur?.unobserve(element);
}

@Directive({ selector: '[appFlux]' })
export class FluxDirective implements OnInit {
	readonly appFlux = input<ModeFlux>('');

	private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly destroyRef = inject(DestroyRef);

	ngOnInit(): void {
		const gsap = gsapGlobal();
		if (!gsap || mouvementReduit()) {
			return;
		}
		const mode = this.appFlux() || 'vague';
		if (mode === 'vague') {
			this.vague(gsap);
		} else if (mode === 'flottement') {
			this.flottement(gsap);
		} else {
			this.inclinaison(gsap);
		}
		this.destroyRef.onDestroy(() => {
			oublier(this.element);
			gsap.killTweensOf(this.element);
		});
	}

	/** Arrivée en vague : montée, léger zoom et fondu, décalés selon le rang dans le groupe qui apparaît. */
	private vague(gsap: Gsap): void {
		if (typeof IntersectionObserver === 'undefined') {
			return;
		}
		const el = this.element;
		const transition = el.style.transition;
		el.style.transition = 'none';
		gsap.set(el, { opacity: 0, y: 28, scale: 0.97 });
		observer(el, (rang) => {
			gsap.to(el, {
				opacity: 1,
				y: 0,
				scale: 1,
				duration: 0.85,
				ease: 'power3.out',
				delay: Math.min(rang, 10) * 0.07,
				clearProps: 'opacity,transform',
				onComplete: () => {
					el.style.transition = transition;
				},
			});
		});
	}

	/** Flottement continu : monte et redescend doucement en oscillant, chaque objet à son propre rythme. */
	private flottement(gsap: Gsap): void {
		const r = gsap.utils.random;
		gsap.to(this.element, {
			y: -5,
			rotation: r(-3, 3),
			duration: r(2.2, 3.4),
			ease: 'sine.inOut',
			yoyo: true,
			repeat: -1,
			delay: r(0, 1.2),
		});
	}

	/** Inclinaison 3D qui suit la souris (pas au doigt, pour ne pas gêner le défilement), retour élastique. */
	private inclinaison(gsap: Gsap): void {
		const el = this.element;
		// Les transformations sont pilotées par GSAP : la transition CSS de transform les ralentirait
		el.style.transitionProperty = 'border-color';
		gsap.set(el, { transformPerspective: 700, transformOrigin: '50% 50%' });
		const versX = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3.out' });
		const versY = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3.out' });
		const souris = (e: PointerEvent) => e.pointerType === 'mouse';

		const entrer = (e: PointerEvent) => {
			if (souris(e)) {
				gsap.to(el, { y: -5, scale: 1.03, duration: 0.4, ease: 'power3.out' });
			}
		};
		const bouger = (e: PointerEvent) => {
			if (!souris(e)) {
				return;
			}
			const zone = el.getBoundingClientRect();
			versY(((e.clientX - zone.left) / zone.width - 0.5) * 16);
			versX(-((e.clientY - zone.top) / zone.height - 0.5) * 12);
		};
		const sortir = () => {
			gsap.to(el, { rotationX: 0, rotationY: 0, y: 0, scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.55)' });
		};
		el.addEventListener('pointerenter', entrer);
		el.addEventListener('pointermove', bouger);
		el.addEventListener('pointerleave', sortir);
		this.destroyRef.onDestroy(() => {
			el.removeEventListener('pointerenter', entrer);
			el.removeEventListener('pointermove', bouger);
			el.removeEventListener('pointerleave', sortir);
		});
	}
}
