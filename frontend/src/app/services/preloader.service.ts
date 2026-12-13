import { Injectable } from '@angular/core';

/**
 * Sans GSAP seulement : durée minimale d'affichage de l'écusson, comptée depuis l'ouverture de la page.
 * Un clic, un toucher ou une touche la raccourcit. Avec GSAP, c'est la timeline qui règle le rythme
 * (elle accélère jusqu'à l'écusson quand la page est prête).
 */
export const DUREE_MIN_MS = 2500;
/** Durée maximale d'attente des polices avant de révéler la page (évite un saut de typographie). */
const ATTENTE_POLICES_MS = 1200;
/** Temps laissé à la barre pour se compléter avant le fondu de sortie (sortie sans GSAP). */
const FIN_BARRE_MS = 280;

/** Animations du préchargeur exposées par src/preloader-gsap.js (absentes si GSAP n'a pas pu être chargé). */
interface AnimationsPreloader {
	/**
	 * Signale que la page est prête : l'animation accélère jusqu'à l'écusson, puis le préchargeur disparaît.
	 * debutSortie est appelé au début du fondu ; la promesse se résout quand il est invisible.
	 */
	terminer(debutSortie: () => void): Promise<void>;
}
type WindowAvecPreloader = Window & { ngomaPreloader?: AnimationsPreloader };

/**
 * Pilote le préchargeur défini dans index.html (#ngoma-preloader) : il est affiché avant même
 * le démarrage d'Angular, puis retiré quand la première page est prête.
 */
@Injectable({
	providedIn: 'root',
})
export class PreloaderService {
	private masque = false;

	/**
	 * Complète la barre, fait disparaître l'écran de chargement (zoom + fondu) puis le retire du DOM.
	 * Les animations sont celles de GSAP si le script du préchargeur est chargé, sinon celles du CSS.
	 */
	masquer(): void {
		if (this.masque) {
			return;
		}
		this.masque = true;
		const racine = document.documentElement;
		const preloader = document.getElementById('ngoma-preloader');
		if (!preloader) {
			racine.classList.remove('ngoma-chargement');
			return;
		}
		const polices = Promise.race([document.fonts?.ready ?? Promise.resolve(), attendre(ATTENTE_POLICES_MS)]);
		const animations = (window as WindowAvecPreloader).ngomaPreloader;
		if (animations) {
			// Préchargeur animé par GSAP (src/preloader-gsap.js) : il termine son histoire en accéléré, puis disparaît
			polices
				.then(() => animations.terminer(() => racine.classList.remove('ngoma-chargement')))
				.then(() => preloader.remove());
			return;
		}
		// Sans GSAP : écusson fixe pendant la durée minimale, puis fondu (classes définies dans index.html)
		Promise.all([polices, Promise.race([attendre(this.resteAAfficher()), passeParUtilisateur(preloader)])]).then(() => {
			preloader.classList.add('ngp-termine');
			setTimeout(() => {
				preloader.classList.add('ngp-sortie');
				racine.classList.remove('ngoma-chargement');
				const retirer = () => preloader.remove();
				preloader.addEventListener('transitionend', retirer, { once: true });
				setTimeout(retirer, 1200);
			}, FIN_BARRE_MS);
		});
	}

	/** Temps restant avant la durée minimale (aucun si l'utilisateur a demandé moins d'animations). */
	private resteAAfficher(): number {
		if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return 0;
		}
		return Math.max(0, DUREE_MIN_MS - performance.now());
	}
}

function attendre(ms: number): Promise<void> {
	return new Promise((fin) => setTimeout(fin, ms));
}

/** Se résout au premier clic, toucher ou appui sur une touche : le préchargeur ne bloque jamais l'utilisateur. */
function passeParUtilisateur(preloader: HTMLElement): Promise<void> {
	return new Promise((fin) => {
		const passer = () => {
			preloader.removeEventListener('pointerdown', passer);
			document.removeEventListener('keydown', passer);
			fin();
		};
		preloader.addEventListener('pointerdown', passer);
		document.addEventListener('keydown', passer);
	});
}
