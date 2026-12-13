/*
 * Préchargeur NGOMA (#ngoma-preloader, index.html), animé avec GSAP et DrawSVGPlugin (gratuits).
 * Les dessins des scènes viennent de src/preloader-scenes.js, chargé juste avant ce fichier.
 *
 * « Une sortie au cinéma », avec la mécanique de la vidéo de référence : chaque scène est dessinée au trait, se
 * remplit de couleur avec une lueur, une barre propre à la scène se trace sous l'horizon (point blanc en tête) puis se
 * rétracte pendant que la caméra glisse vers la scène suivante, qui commence à se dessiner pendant le glissement.
 *   1. En route      les spectateurs marchent vers le cinéma ; l'enseigne et ses ampoules s'allument
 *   2. Au guichet    la file avance ; la pièce part vers le guichet, deux billets reviennent
 *   3. Entrée        l'ouvreur déchire le billet ; le couple entre et s'assoit
 *   4. Séance        la salle s'assombrit, l'écran s'allume, le film passe, sa lumière éclaire le public
 * Puis panorama des quatre scènes en miniature, et le billet NGOMA s'assemble (texte en arc et nom lettre par lettre).
 * Une seule timeline : labels enRoute, guichet, entree, seance, panorama, revelation. L'histoire est toujours jouée
 * en entier (≈ 21 s), au rythme posé fixé par RYTHME.
 *
 * Interactions : pause / lecture (bouton, toucher de la scène, Espace), étapes du pied cliquables, ← → pour changer
 * de scène, Échap pour passer, billet final qui s'incline en suivant la souris ou le doigt, « Revoir » et
 * « Entrer sur NGOMA » à la fin. Sans interaction, le préchargeur disparaît seul à la fin de l'histoire (si la page
 * est prête) ; si l'utilisateur a manipulé l'animation, il attend « Entrer » (ou « Passer »).
 *
 * Chargé comme script global (angular.json → "scripts") : il s'exécute avant Angular. PreloaderService appelle
 * window.ngomaPreloader.terminer() quand la page est prête. L'histoire est rejouée depuis le début à chaque
 * chargement de la page ; prefers-reduced-motion affiche directement le billet.
 */
(function () {
	'use strict';

	var racine = document.getElementById('ngoma-preloader');
	var gsap = window.gsap;
	if (!racine || !gsap) {
		return;
	}
	if (window.DrawSVGPlugin) {
		gsap.registerPlugin(window.DrawSVGPlugin);
	}

	/** Rythme de l'histoire : multiplie les temps et durées des actions (1 = rythme de la vidéo de référence). */
	var RYTHME = 1.5;
	var T = function (secondes) {
		return secondes * RYTHME;
	};
	/** Durée d'une scène et largeur d'une scène dans le SVG. */
	var DUREE_SCENE = T(2.8);
	var LARGEUR_SCENE = 400;
	/** Temps laissé pour admirer le billet complet avant la sortie automatique. */
	var POSE_FINALE = 1.8;
	var ETAPES = [
		{ label: 'enRoute', sur: 'En route', titre: 'En route pour la séance', texte: 'Ce soir, on se retrouve au cinéma.' },
		{ label: 'guichet', sur: 'Guichet', titre: 'Au guichet', texte: 'Deux places pour le film de ce soir !' },
		{ label: 'entree', sur: 'Entrée', titre: 'Entrée dans la salle', texte: 'Ticket contrôlé, on prend place.' },
		{ label: 'seance', sur: 'Séance', titre: 'La séance commence', texte: 'Lumière éteinte, l’écran s’allume.' },
	];

	var $ = function (selecteur, contexte) {
		return Array.prototype.slice.call((contexte || racine).querySelectorAll(selecteur));
	};
	var un = function (selecteur, contexte) {
		return (contexte || racine).querySelector(selecteur);
	};

	var piste = un('.ngp-piste-scenes');
	var scenes = $('.ngp-s');
	if (scenes.length !== ETAPES.length) {
		// Dessins absents (preloader-scenes.js non chargé) : le billet statique s'affiche, sans animation
		racine.classList.add('ngp-sans-gsap');
		return;
	}
	racine.classList.add('ngp-gsap');
	var carte = un('.ngp-carte');
	var ecusson = un('.ngp-ecusson');
	var barre = un('.ngp-barre-scene');
	var point = un('.ngp-point');
	var nuit = un('.ngp-nuit');
	var boutonPause = un('.ngp-pause');
	var actionsFin = un('.ngp-fin');
	var etapes = $('.ngp-etapes li');
	var boucles = [];
	var longueurBarre = barre.getTotalLength();

	var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Texte en arc du billet : une lettre par <tspan>, pour l'écrire lettre par lettre
	var arc = un('.ngp-ecusson textPath');
	if (arc) {
		var texteArc = arc.textContent;
		arc.textContent = '';
		texteArc.split('').forEach(function (c) {
			var t = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
			t.setAttribute('class', 'ngp-lettre-arc');
			t.textContent = c;
			arc.appendChild(t);
		});
	}

	/** Personnage d'une scène, par son rôle (ngp-p-lui, ngp-p-elle…). */
	var perso = function (scene, role) {
		return un('.ngp-p-' + role, scenes[scene]);
	};
	var membres = function (p) {
		return {
			jav: $('.ngp-jambe-av', p), jar: $('.ngp-jambe-ar', p),
			bav: $('.ngp-bras-av', p), bar: $('.ngp-bras-ar', p),
		};
	};

	// ----------------------------------------------------------------- état de départ
	gsap.set($('.ngp-trait, .ngp-eclat'), { drawSVG: '0%' });
	gsap.set(barre, { drawSVG: '0% 0%' });
	gsap.set(piste, { x: 0, y: 0, scale: 1, svgOrigin: '0 0' });
	gsap.set($('.ngp-jambe, .ngp-bras'), { transformOrigin: '50% 0%', opacity: 0 });
	gsap.set(ecusson, { autoAlpha: 0, scale: 0.94, transformOrigin: '50% 50%', transformPerspective: 900 });
	gsap.set($('.ngp-e'), { autoAlpha: 0 });
	gsap.set($('.ngp-lettre, .ngp-lettre-arc'), { fillOpacity: 0 });
	gsap.set(un('.ngp-scene'), { autoAlpha: 1 });
	gsap.set(carte, { autoAlpha: 0 });

	/** Met à jour la carte d'étape et l'étape active du pied (4 = NGOMA). */
	var afficherEtape = function (i) {
		var e = ETAPES[i];
		if (e) {
			un('.ngp-num').textContent = '0' + (i + 1);
			un('.ngp-surtitre').textContent = e.sur;
			un('.ngp-titre').textContent = e.titre;
			un('.ngp-soustitre').textContent = e.texte;
		}
		etapes.forEach(function (li, k) {
			li.classList.toggle('ngp-actif', k === i);
		});
	};

	/** Place le point blanc à la fraction f (0 → 1) de la barre courbe. */
	var placerPoint = function (f) {
		var p = barre.getPointAtLength(f * longueurBarre);
		point.setAttribute('cx', p.x);
		point.setAttribute('cy', p.y);
	};

	var tl = gsap.timeline({ paused: true, onComplete: function () { fin(); } });

	/**
	 * Marche naturelle : déplacement horizontal régulier, jambes et bras qui se balancent en opposition,
	 * léger rebond du corps à chaque pas (cadence fixe : un trajet plus long fait plus de pas, pas du ralenti).
	 */
	var marcher = function (p, debut, duree, de, a) {
		var m = membres(p);
		var n = Math.max(2, Math.round(duree / 0.3));
		var d = duree / n;
		var balancier = function (angle) {
			return { rotation: angle, immediateRender: false, duration: d, ease: 'sine.inOut', repeat: n - 1, yoyo: true };
		};
		tl.fromTo(p, { x: de }, { x: a, duration: duree, ease: 'none', immediateRender: false }, debut)
			.fromTo(m.jav.concat(m.bar), { rotation: 22 }, balancier(-22), debut)
			.fromTo(m.jar.concat(m.bav), { rotation: -22 }, balancier(22), debut)
			.fromTo(p, { y: 0 }, { y: -2.4, duration: d / 2, ease: 'sine.inOut', repeat: 2 * n - 1, yoyo: true, immediateRender: false }, debut)
			.to(m.jav.concat(m.jar, m.bav, m.bar), { rotation: 0, duration: 0.2, ease: 'power1.out' }, debut + duree);
	};
	/** Tend le bras avant (angle négatif = vers l'avant du personnage). */
	var tendreBras = function (p, debut, angle) {
		tl.to(membres(p).bav, { rotation: angle, duration: 0.3, ease: 'power2.out' }, debut);
	};
	/** S'assoit derrière la rangée de fauteuils : descend, jambes repliées. */
	var asseoir = function (p, debut) {
		var m = membres(p);
		tl.to(p, { y: 22, duration: 0.35, ease: 'power2.inOut' }, debut)
			.to(m.jav.concat(m.jar), { rotation: -70, duration: 0.35 }, debut);
	};

	// ----------------------------------------------------------------- mécanique commune des scènes
	ETAPES.forEach(function (etape, i) {
		var scene = scenes[i];
		var t0 = i * DUREE_SCENE;
		var traits = $('.ngp-trait', scene);
		tl.addLabel(etape.label, t0);

		// Carte d'étape : s'éteint pendant le travelling, change de texte, se rallume
		if (i === 0) {
			tl.call(afficherEtape, [0], t0)
				.fromTo(carte, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, t0 + 0.05);
		} else {
			tl.to(carte, { autoAlpha: 0.15, duration: 0.25, ease: 'power1.in' }, t0 - T(0.15))
				.call(afficherEtape, [i], t0 + 0.05)
				.to(carte, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, t0 + T(0.1));
		}

		// Tracé au trait (commence pendant le travelling), puis couleur, membres des personnages et lueur
		tl.to(traits, { drawSVG: '100%', duration: T(0.6), ease: 'power1.inOut', stagger: Math.min(0.04, 0.45 / Math.max(traits.length, 1)) }, t0)
			.to($('.ngp-remplir', scene), { fillOpacity: 1, duration: T(0.4), ease: 'power1.out', stagger: 0.01 }, t0 + T(0.55))
			.to($('.ngp-jambe, .ngp-bras', scene), { opacity: 1, duration: 0.4 }, t0 + T(0.3))
			.to(traits, { strokeOpacity: 0.45, duration: 0.5 }, t0 + T(0.95))
			.fromTo($('.ngp-halo', scene), { opacity: 0, scale: 0.7, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: T(0.7), ease: 'power2.out' }, t0 + T(0.75));

		// Barre de la scène : se trace avec le point blanc en tête, puis se rétracte vers la gauche
		var proxy = { f: 0 };
		tl.set(barre, { drawSVG: '0% 0%' }, t0 + T(0.45))
			.set(point, { opacity: 1 }, t0 + T(0.45))
			.to(barre, { drawSVG: '0% 100%', duration: T(1.7), ease: 'power1.inOut' }, t0 + T(0.45))
			.fromTo(proxy, { f: 0 }, { f: 1, duration: T(1.7), ease: 'power1.inOut', onUpdate: function () { placerPoint(proxy.f); } }, t0 + T(0.45))
			.to(point, { opacity: 0, duration: 0.2 }, t0 + T(2.15))
			.to(barre, { drawSVG: '0% 0%', duration: T(0.45), ease: 'power2.in' }, t0 + T(2.3));

		// Travelling vers la scène suivante ; la scène quittée s'efface (une scène à la fois sur grand écran)
		if (i < ETAPES.length - 1) {
			tl.to(piste, { x: -LARGEUR_SCENE * (i + 1), duration: T(0.6), ease: 'power2.inOut' }, t0 + DUREE_SCENE - T(0.2))
				.to(scene, { opacity: 0, duration: 0.45 }, t0 + DUREE_SCENE + T(0.15));
		}
	});

	// ----------------------------------------------------------------- 1. En route pour la séance
	(function () {
		var s = scenes[0];
		tl.to($('.ngp-etoile', s), { opacity: 1, duration: 0.4, stagger: { each: 0.07, from: 'random' } }, T(0.1))
			// Le cinéma est identifiable tout de suite : l'enseigne s'allume dès que son cadre est tracé
			.to($('.ngp-enseigne', s), { opacity: 1, duration: 0.4 }, T(0.4))
			.to($('.ngp-ampoule', s), { fill: '#ffe3a3', duration: 0.15, stagger: 0.05 }, T(0.6));
		marcher(perso(0, 'ami'), T(0.15), T(2.55), 0, 150);
		marcher(perso(0, 'lui'), T(0.25), T(2.45), 0, 136);
		marcher(perso(0, 'elle'), T(0.3), T(2.4), 0, 132);
	})();

	// ----------------------------------------------------------------- 2. Au guichet
	(function () {
		var t = DUREE_SCENE;
		var s = scenes[1];
		var lui = perso(1, 'lui');
		var guichetier = perso(1, 'guichetier');
		var piece = un('.ngp-piece', s);
		var billets = un('.ngp-billets', s);
		tl.to($('.ngp-enseigne', s), { opacity: 1, duration: 0.4 }, t + T(0.4));
		// La file avance d'un pas
		marcher(lui, t + T(0.15), T(0.6), -30, 0);
		marcher(perso(1, 'elle'), t + T(0.2), T(0.6), -30, 0);
		marcher(perso(1, 'inconnu'), t + T(0.3), T(0.55), -24, 0);
		// Le spectateur paie : la pièce passe au guichetier…
		tendreBras(lui, t + T(0.85), -75);
		tendreBras(guichetier, t + T(0.95), -75);
		tl.to(piece, { opacity: 1, duration: 0.12 }, t + T(0.95))
			.to(piece, { x: 86, duration: T(0.4), ease: 'power1.inOut' }, t + T(1.05))
			.to(piece, { y: -24, duration: T(0.4), ease: 'sine.out' }, t + T(1.05))
			.to(piece, { opacity: 0, duration: 0.15 }, t + T(1.45))
			// … qui tend les deux billets en retour
			.fromTo(billets, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)', immediateRender: false }, t + T(1.45))
			.to(billets, { x: -86, duration: T(0.45), ease: 'power1.inOut' }, t + T(1.65))
			.to(billets, { y: 24, duration: T(0.45), ease: 'sine.in' }, t + T(1.65))
			.to(un('.ngp-eclat', s), { drawSVG: '100%', duration: 0.3, ease: 'power2.out' }, t + T(2.05))
			.to(un('.ngp-eclat', s), { opacity: 0, duration: 0.3 }, t + T(2.35));
		tendreBras(guichetier, t + T(2.1), 0);
		// Billets en main, le bras redescend
		tendreBras(lui, t + T(2.2), -35);
		tl.to(billets, { x: -94, y: 36, duration: 0.3, ease: 'power2.out' }, t + T(2.2));
	})();

	// ----------------------------------------------------------------- 3. Entrée dans la salle
	(function () {
		var t = 2 * DUREE_SCENE;
		var s = scenes[2];
		var lui = perso(2, 'lui');
		var elle = perso(2, 'elle');
		var ouvreur = perso(2, 'ouvreur');
		var billets = un('.ngp-billets', s);
		var talon = un('.ngp-talon', billets);
		marcher(lui, t + T(0.15), T(0.7), 0, 70);
		marcher(elle, t + T(0.3), T(0.7), 0, 80);
		// Présentation du billet, l'ouvreur déchire le talon
		tendreBras(lui, t + T(0.85), -75);
		tl.to(billets, { opacity: 1, duration: 0.2 }, t + T(0.9));
		tendreBras(ouvreur, t + T(0.95), -75);
		tl.to(talon, { x: 12, rotation: 25, duration: 0.35, ease: 'power2.out' }, t + T(1.2))
			.to(talon, { opacity: 0, duration: 0.25 }, t + T(1.45))
			.to(billets, { y: 12, opacity: 0, duration: 0.25 }, t + T(1.4));
		tendreBras(ouvreur, t + T(1.4), 0);
		tendreBras(lui, t + T(1.35), 0);
		// Ils entrent et prennent place (passent derrière la première rangée)
		marcher(lui, t + T(1.45), T(0.95), 70, 242);
		asseoir(lui, t + T(2.4));
		marcher(elle, t + T(1.6), T(0.9), 80, 253);
		asseoir(elle, t + T(2.5));
	})();

	// ----------------------------------------------------------------- 4. La séance commence
	(function () {
		var t = 3 * DUREE_SCENE;
		var s = scenes[3];
		var blanc = un('.ngp-ecran-blanc', s);
		var lumiere = un('.ngp-lumiere-salle', s);
		var film = T(1.9);
		tl.to(nuit, { opacity: 0.62, duration: T(0.7), ease: 'power1.inOut' }, t + T(0.3))
			// L'écran s'allume progressivement (avec un léger scintillement de projecteur)
			.to(blanc, { opacity: 0.35, duration: 0.18 }, t + T(0.7))
			.to(blanc, { opacity: 0.12, duration: 0.1 }, t + T(0.85))
			.to(blanc, { opacity: 0.9, duration: 0.4 }, t + T(0.93))
			.to(un('.ngp-film', s), { opacity: 1, duration: 0.01 }, t + T(1.15))
			.to(blanc, { opacity: 0, duration: 0.7, ease: 'power1.out' }, t + T(1.2))
			.to(un('.ngp-faisceau', s), { opacity: 1, duration: 0.6 }, t + T(0.95))
			// La lumière de l'écran éclaire la salle et dessine le contour des spectateurs
			.to(lumiere, { opacity: 0.09, duration: 0.8 }, t + T(1.1))
			.to($('.ngp-contour', s), { strokeOpacity: 0.75, duration: 0.8, stagger: 0.03 }, t + T(1.1))
			// Le film : le soleil se couche, une girafe traverse la savane, des oiseaux passent
			.to(un('.ngp-film-soleil', s), { y: 26, duration: film, ease: 'none' }, t + T(1.15))
			.to(un('.ngp-girafe', s), { x: 250, duration: film, ease: 'none' }, t + T(1.15))
			.fromTo(un('.ngp-girafe', s), { y: 0 }, { y: -1.5, duration: 0.3, ease: 'sine.inOut', repeat: Math.round(film / 0.3) - 1, yoyo: true, immediateRender: false }, t + T(1.15))
			.to(un('.ngp-oiseaux', s), { x: 90, y: -14, duration: film, ease: 'none' }, t + T(1.15))
			.to(lumiere, { opacity: 0.14, duration: 0.45, ease: 'sine.inOut', repeat: 4, yoyo: true }, t + T(1.7));
	})();

	// ----------------------------------------------------------------- panorama
	var finHistoire = ETAPES.length * DUREE_SCENE;
	tl.addLabel('panorama', finHistoire)
		.call(afficherEtape, [4], 'panorama')
		.to(carte, { autoAlpha: 0, duration: 0.35 }, 'panorama')
		.to(nuit, { opacity: 0, duration: 0.6 }, 'panorama')
		.to(scenes, { opacity: 1, duration: 0.4 }, 'panorama')
		.to(piste, { x: 40, y: 376, scale: 0.2, duration: T(0.7), ease: 'power2.inOut' }, 'panorama')
		.to($('.ngp-trait'), { strokeOpacity: 0.3, duration: 0.5 }, 'panorama')
		.to(piste, { opacity: 0.35, duration: 0.4 }, 'panorama+=' + T(0.75));

	// ----------------------------------------------------------------- révélation du billet NGOMA
	tl.addLabel('revelation', 'panorama+=' + T(0.85))
		// Le billet apparaît en fondu, d'abord gris translucide puis crème, sans rebond
		.to(ecusson, { autoAlpha: 1, scale: 1, duration: T(0.45), ease: 'power2.out' }, 'revelation')
		.fromTo(un('.ngp-e-carte'), { fill: '#8f8a84' }, { fill: '#f4eee6', duration: T(0.5), immediateRender: false }, 'revelation')
		.addLabel('assemblage', 'revelation+=' + T(0.45))
		// L'écran naît d'un point
		.fromTo(un('.ngp-e-ecran'), { autoAlpha: 1, scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: T(0.45), ease: 'back.out(1.4)', immediateRender: false }, 'assemblage')
		// « LE CINÉMA AFRICAIN EN STREAMING » s'écrit lettre par lettre
		.set(un('.ngp-e-arc'), { autoAlpha: 1 }, 'assemblage')
		.to($('.ngp-lettre-arc'), { fillOpacity: 1, duration: 0.06, stagger: T(0.024) }, 'assemblage+=' + T(0.15))
		// Ampoules, rideaux, salle, public, fauteuils, bandeau et perforation s'assemblent
		.fromTo($('.ngp-e:not(.ngp-e-ecran):not(.ngp-e-arc):not(.ngp-e-logo):not(text)'), { autoAlpha: 0, y: 8 },
			{ autoAlpha: 1, y: 0, duration: T(0.3), ease: 'power2.out', stagger: T(0.07), immediateRender: false }, 'assemblage+=' + T(0.25))
		// Le logo puis « NGOMA » lettre par lettre, et la phrase d'accroche
		.fromTo(un('.ngp-e-logo'), { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: T(0.35), ease: 'back.out(1.8)', immediateRender: false }, 'assemblage+=' + T(0.8))
		.to($('.ngp-lettre'), { fillOpacity: 1, duration: 0.1, stagger: T(0.08) }, 'assemblage+=' + T(0.95))
		.to(un('text.ngp-e'), { autoAlpha: 1, duration: 0.45 }, 'assemblage+=' + T(1.35))
		// « Revoir » et « Entrer sur NGOMA »
		.to(actionsFin, { autoAlpha: 1, duration: 0.4 }, 'assemblage+=' + T(1.45));

	// ----------------------------------------------------------------- boucles d'ambiance (légères)
	var demarrerBoucles = function () {
		boucles.push(gsap.to($('.ngp-halo'), { opacity: 0.72, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 }));
		boucles.push(gsap.to($('.ngp-etoile'), { opacity: 0.35, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.5, stagger: { each: 0.15, from: 'random' } }));
		boucles.push(gsap.to(un('.ngp-faisceau'), { opacity: 0.75, duration: 0.16, ease: 'steps(1)', yoyo: true, repeat: -1, repeatDelay: 1.6, delay: 15 }));
	};

	// ----------------------------------------------------------------- interactions
	/** L'utilisateur a manipulé l'animation : la sortie attend alors « Entrer » (ou « Passer »). */
	var interagi = false;
	var entrerDemande = false;

	var majBoutonPause = function () {
		var enPause = tl.paused() && tl.progress() < 1;
		boutonPause.hidden = tl.progress() >= 1; // histoire terminée : plus rien à mettre en pause
		boutonPause.textContent = enPause ? '▶' : '❚❚';
		boutonPause.setAttribute('aria-pressed', String(enPause));
		boutonPause.setAttribute('aria-label', enPause ? 'Reprendre l’animation' : 'Mettre en pause');
	};
	var basculerPause = function () {
		if (tl.progress() >= 1) {
			return;
		}
		interagi = true;
		tl.paused(!tl.paused());
		boucles.forEach(function (b) {
			b.paused(tl.paused());
		});
		majBoutonPause();
	};
	/** Va à une étape (label) et reprend la lecture. */
	var allerA = function (label) {
		interagi = true;
		gsap.to(actionsFin, { autoAlpha: 0, duration: 0.2 });
		tl.play(label);
		boucles.forEach(function (b) {
			b.paused(false);
		});
		majBoutonPause();
	};
	var labelsEtapes = ETAPES.map(function (e) {
		return e.label;
	}).concat('panorama');
	var etapeCourante = function () {
		var courant = 0;
		labelsEtapes.forEach(function (label, i) {
			if (tl.time() >= tl.labels[label] - 0.01) {
				courant = i;
			}
		});
		return courant;
	};

	boutonPause.addEventListener('click', basculerPause);
	un('.ngp-scene').addEventListener('click', basculerPause);
	$('.ngp-etapes button').forEach(function (b) {
		b.addEventListener('click', function () {
			allerA(b.getAttribute('data-etape'));
		});
	});
	un('.ngp-revoir').addEventListener('click', function () {
		allerA(0);
	});
	un('.ngp-entrer').addEventListener('click', function () {
		entrerDemande = true;
		if (tl.progress() < 1) {
			allerALaFin();
		} else if (pagePrete) {
			sortir();
		}
	});

	var surTouche = function (e) {
		if (e.key === ' ' && e.target === document.body) {
			e.preventDefault();
			basculerPause();
		} else if (e.key === 'ArrowRight') {
			allerA(labelsEtapes[Math.min(etapeCourante() + 1, labelsEtapes.length - 1)]);
		} else if (e.key === 'ArrowLeft') {
			allerA(labelsEtapes[Math.max(etapeCourante() - 1, 0)]);
		} else if (e.key === 'Escape') {
			passer();
		}
	};
	document.addEventListener('keydown', surTouche);

	// Le billet s'incline en suivant la souris ou le doigt (perspective 3D)
	var inclinerX = gsap.quickTo(ecusson, 'rotationY', { duration: 0.6, ease: 'power3.out' });
	var inclinerY = gsap.quickTo(ecusson, 'rotationX', { duration: 0.6, ease: 'power3.out' });
	var surPointeur = function (e) {
		if (tl.time() < tl.labels.revelation || reduit) {
			return;
		}
		inclinerX(((e.clientX / window.innerWidth) - 0.5) * 18);
		inclinerY(-((e.clientY / window.innerHeight) - 0.5) * 14);
	};
	racine.addEventListener('pointermove', surPointeur);

	// ----------------------------------------------------------------- sortie
	var pagePrete = false;
	var surDebutSortie = null;
	var resoudreSortie = null;
	var sortieLancee = false;

	var sortir = function (delai) {
		if (sortieLancee) {
			return;
		}
		sortieLancee = true;
		document.removeEventListener('keydown', surTouche);
		gsap.timeline({
			delay: delai || 0.3,
			onComplete: function () {
				boucles.forEach(function (animation) {
					animation.kill();
				});
				tl.kill();
				if (resoudreSortie) {
					resoudreSortie();
				}
			},
		})
			.call(function () {
				if (surDebutSortie) {
					surDebutSortie();
				}
			})
			.to(actionsFin, { autoAlpha: 0, duration: 0.3 })
			.to(ecusson, { scale: 1.06, rotationX: 0, rotationY: 0, duration: 0.7, ease: 'power2.in' }, '<')
			.to(racine, { autoAlpha: 0, duration: 0.7, ease: 'power2.inOut' }, '<');
	};

	/**
	 * Fin de l'histoire (billet complet). Sortie automatique après une courte pose si la page est prête et que
	 * l'utilisateur n'a rien manipulé ; sinon on attend « Entrer » (ou terminer() si la page n'est pas prête).
	 */
	var fin = function () {
		majBoutonPause();
		if (pagePrete && (!interagi || entrerDemande)) {
			sortir(entrerDemande || reduit ? 0.4 : POSE_FINALE);
		}
	};

	/** Affiche directement le billet complet (« Passer », « Entrer », animations réduites). */
	var allerALaFin = function () {
		tl.progress(1);
	};
	/** « Passer » : billet complet, puis entrée sur le site dès que la page est prête. */
	var passer = function () {
		entrerDemande = true;
		if (tl.progress() < 1) {
			allerALaFin();
		} else if (pagePrete) {
			sortir();
		}
	};

	un('.ngp-passer').addEventListener('click', passer);

	window.ngomaPreloader = {
		/** Vrai dès que la page est prête : le filet de sécurité d'index.html laisse alors la sortie à l'animation. */
		pagePrete: false,
		/**
		 * La page est prête. L'histoire continue à son rythme ; le préchargeur disparaît à la fin (ou quand
		 * l'utilisateur entre). debutSortie est appelé au début du fondu ; la promesse se résout quand il est invisible.
		 */
		terminer: function (debutSortie) {
			surDebutSortie = debutSortie || null;
			this.pagePrete = true;
			return new Promise(function (resolu) {
				resoudreSortie = resolu;
				pagePrete = true;
				if (tl.progress() >= 1) {
					fin();
				}
			});
		},
	};

	// ----------------------------------------------------------------- départ
	if (reduit) {
		allerALaFin();
	} else {
		demarrerBoucles();
		tl.play();
	}
})();
