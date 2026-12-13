/*
 * Dessins des quatre scènes du préchargeur NGOMA (« une sortie au cinéma »), insérés dans
 * <g class="ngp-piste-scenes"> de index.html avant que preloader-gsap.js ne les anime.
 *
 * Repères : chaque scène occupe 400 unités de large (scène i décalée de 400 × i), le sol est à y = 470.
 * Classes utilisées par l'animation :
 *   ngp-trait    contour crème dessiné au trait (DrawSVG), puis atténué
 *   ngp-remplir  couleur qui apparaît après le trait
 *   ngp-halo     lueur derrière l'élément principal
 *   ngp-perso    personnage (jambes, bras et corps animés séparément)
 *   ngp-cache    élément invisible au départ (ticket, pièce, film…)
 */
(function () {
	'use strict';

	var piste = document.querySelector('#ngoma-preloader .ngp-piste-scenes');
	if (!piste) {
		return;
	}

	var SOL = 470;
	var C = {
		creme: '#f4eee6',
		or: '#e9a23b',
		orClair: '#f2b65a',
		rouge: '#c8452c',
		rougeFonce: '#8e2a22',
		mur: '#2f2924',
		murFonce: '#1a1714',
		nuit: '#0f0d0c',
		ampouleEteinte: '#5a4a30',
		cheveux: '#1a1412',
		peaux: ['#5c3820', '#7a4a2e', '#9a6440', '#6b4228'],
	};

	/**
	 * Personnage debout, pieds en (x, y), tourné vers la droite (sens 1) ou la gauche (sens -1).
	 * Les jambes et les bras sont des segments qui pivotent à la hanche et à l'épaule.
	 */
	var personne = function (o) {
		var e = o.echelle || 1;
		var sens = o.sens || 1;
		var peau = o.peau || C.peaux[0];
		var bas = o.bas || '#3b3430';
		var membre = function (classe, y1, y2, couleur, largeur) {
			return '<line class="' + classe + '" x1="0" y1="' + y1 + '" x2="0" y2="' + y2 + '" stroke="' + couleur +
				'" stroke-width="' + largeur + '" stroke-linecap="round"/>';
		};
		/** Bras : manche de la couleur du vêtement (plus sombre pour le bras arrière) et main au bout. */
		var bras = function (classe, manche) {
			return '<g class="ngp-bras ' + classe + '"><line x1="0" y1="-57" x2="0" y2="-38" stroke="' + manche +
				'" stroke-width="5.2" stroke-linecap="round"/><circle cx="0" cy="-35.5" r="2.7" fill="' + peau + '"/></g>';
		};
		var coiffe = o.casquette
			? '<path class="ngp-remplir" d="M-9.5 -78 Q-9 -88 0 -88 Q9 -88 9.5 -78 Z M8 -79 H15 V-77 H8 Z" fill="' + o.casquette + '"/>'
			: '<path class="ngp-remplir" d="M-9.6 -75 Q-9 -85.5 0 -85 Q9 -85.5 9.6 -75 Q5 -81 -9.6 -75 Z" fill="' + C.cheveux + '"/>' +
				(o.chignon ? '<circle class="ngp-remplir" cx="-8" cy="-82" r="4.6" fill="' + C.cheveux + '"/>' : '');
		var boutons = o.boutons
			? '<path class="ngp-remplir" d="M3 -56.2 a1.2 1.2 0 1 0 0 2.4 a1.2 1.2 0 1 0 0 -2.4 M3 -48.2 a1.2 1.2 0 1 0 0 2.4 a1.2 1.2 0 1 0 0 -2.4 M3 -40.2 a1.2 1.2 0 1 0 0 2.4 a1.2 1.2 0 1 0 0 -2.4" fill="' + C.or + '"/>'
			: '';
		return '<g transform="translate(' + o.x + ' ' + (o.y || SOL) + ') scale(' + sens * e + ' ' + e + ')">' +
			'<g class="ngp-perso' + (o.classe ? ' ' + o.classe : '') + '">' +
			membre('ngp-jambe ngp-jambe-ar', -34, -2, bas, 6.4) +
			bras('ngp-bras-ar', o.mancheAr || '#3b3430') +
			membre('ngp-jambe ngp-jambe-av', -34, -2, bas, 6.4) +
			'<path class="ngp-trait ngp-remplir" d="M-9 -62 Q0 -67 9 -62 L8 -32 Q0 -29 -8 -32 Z" fill="' + o.haut + '"/>' +
			boutons +
			bras('ngp-bras-av', o.haut) +
			'<circle class="ngp-trait ngp-remplir" cx="0" cy="-74" r="9" fill="' + peau + '"/>' +
			coiffe +
			'</g></g>';
	};

	/** Spectateur assis vu de dos : épaules et tête, contour éclairé par l'écran (classe ngp-contour). */
	var silhouette = function (x, y, s, contour) {
		return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
			'<path class="ngp-remplir ' + contour + '" d="M-20 0 Q-20 -22 0 -24 Q20 -22 20 0 Z" fill="#0d0b0a"/>' +
			'<circle class="ngp-remplir ' + contour + '" cx="0" cy="-34" r="11" fill="#0d0b0a"/></g>';
	};

	/** Dossier de fauteuil de cinéma posé en (x, y), largeur l, hauteur h. */
	var fauteuil = function (x, y, l, h) {
		return '<path class="ngp-trait ngp-remplir ngp-fauteuil" d="M' + (x - l / 2) + ' ' + y + ' v' + -h * 0.55 + ' q0 ' + -h * 0.45 + ' ' + l / 2 + ' ' + -h * 0.45 +
			' q' + l / 2 + ' 0 ' + l / 2 + ' ' + h * 0.45 + ' v' + h * 0.55 + ' z" fill="' + C.rouge + '"/>';
	};
	var rangee = function (x0, x1, y, n, l, h) {
		var r = '';
		for (var i = 0; i < n; i++) {
			r += fauteuil(x0 + (x1 - x0) * i / (n - 1), y, l, h);
		}
		return r;
	};

	/** Ticket de cinéma doré (corps + talon détachable), centré sur l'origine. */
	var ticket = function (dx, dy, r) {
		return '<g transform="translate(' + dx + ' ' + dy + ') rotate(' + r + ')">' +
			'<path class="ngp-ticket-corps" d="M-18 -10 H8 V10 H-18 V4 A4 4 0 0 0 -18 -4 Z" fill="' + C.orClair + '" stroke="' + C.creme + '" stroke-width="1"/>' +
			'<path d="M-8 -4.6 l1.6 3.3 3.7 .5 -2.7 2.6 .7 3.6 -3.3 -1.8 -3.3 1.8 .7 -3.6 -2.7 -2.6 3.7 -.5 z" fill="' + C.rougeFonce + '"/>' +
			'<g class="ngp-talon"><path d="M8 -10 H18 V-4 A4 4 0 0 0 18 4 V10 H8 Z" fill="' + C.orClair + '" stroke="' + C.creme + '" stroke-width="1"/>' +
			'<line x1="8" y1="-9" x2="8" y2="9" stroke="' + C.rougeFonce + '" stroke-width="1" stroke-dasharray="2 2"/></g></g>';
	};

	/** Rangée d'ampoules d'enseigne, allumées en cascade par l'animation. */
	var ampoules = function (x0, x1, y, n) {
		var r = '';
		for (var i = 0; i < n; i++) {
			r += '<circle class="ngp-ampoule" cx="' + (x0 + (x1 - x0) * i / (n - 1)).toFixed(1) + '" cy="' + y + '" r="2.7" fill="' + C.ampouleEteinte + '"/>';
		}
		return r;
	};

	var etoiles = function (points) {
		return points.map(function (p) {
			return '<circle class="ngp-etoile" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (p[2] || 1.2) + '" fill="#fff"/>';
		}).join('');
	};

	// ------------------------------------------------------------------ Scène 1 : en route pour la séance
	var scene1 =
		etoiles([[30, 170], [92, 210, 1.6], [150, 160], [188, 236], [62, 268], [368, 168, 1.6], [128, 290], [250, 150], [330, 140]]) +
		'<circle class="ngp-halo" cx="300" cy="300" r="175" fill="url(#ngp-halo-or)"/>' +
		// Cinéma : façade, corniche, enseigne lumineuse, marquise, affiches, portes vitrées
		'<rect class="ngp-trait ngp-remplir" x="216" y="300" width="168" height="170" fill="' + C.mur + '"/>' +
		'<rect class="ngp-trait ngp-remplir" x="204" y="290" width="192" height="12" fill="#3a342d"/>' +
		'<line class="ngp-trait" x1="250" y1="280" x2="250" y2="290"/><line class="ngp-trait" x1="350" y1="280" x2="350" y2="290"/>' +
		'<rect class="ngp-trait ngp-remplir" x="226" y="224" width="148" height="56" rx="6" fill="' + C.rouge + '"/>' +
		'<text class="ngp-enseigne" x="300" y="258" text-anchor="middle" font-family="Syne, \'Segoe UI\', sans-serif" font-size="17" font-weight="800" letter-spacing="2" fill="#ffe9c2">CINÉMA</text>' +
		ampoules(234, 366, 217, 12) + ampoules(234, 366, 287, 12) +
		'<path class="ngp-trait ngp-remplir" d="M208 310 H392 L378 334 H222 Z" fill="' + C.or + '"/>' +
		'<rect class="ngp-trait ngp-remplir" x="230" y="350" width="36" height="52" fill="' + C.murFonce + '"/>' +
		'<rect class="ngp-remplir" x="234" y="354" width="28" height="44" fill="url(#ngp-image)"/>' +
		'<rect class="ngp-trait ngp-remplir" x="334" y="350" width="36" height="52" fill="' + C.murFonce + '"/>' +
		'<rect class="ngp-remplir" x="338" y="354" width="28" height="44" fill="#9a4fa0"/>' +
		'<rect class="ngp-trait ngp-remplir" x="276" y="392" width="48" height="78" fill="' + C.orClair + '"/>' +
		'<line class="ngp-trait" x1="300" y1="392" x2="300" y2="470"/>' +
		// Réverbère
		'<circle class="ngp-halo" cx="164" cy="362" r="40" fill="url(#ngp-halo-or)"/>' +
		'<path class="ngp-trait" d="M182 470 V374 Q182 356 166 356" fill="none"/>' +
		'<circle class="ngp-trait ngp-remplir" cx="164" cy="362" r="5" fill="#ffe3a3"/>' +
		// Les spectateurs marchent vers le cinéma
		personne({ x: 20, haut: C.rouge, peau: C.peaux[2], classe: 'ngp-p-ami', echelle: 0.96 }) +
		personne({ x: -30, haut: '#2f6f8f', peau: C.peaux[0], classe: 'ngp-p-lui' }) +
		personne({ x: -62, haut: C.or, peau: C.peaux[3], classe: 'ngp-p-elle', chignon: true, echelle: 0.95, bas: '#5a3a5a' });

	// ------------------------------------------------------------------ Scène 2 : au guichet
	var scene2 =
		'<circle class="ngp-halo" cx="270" cy="370" r="170" fill="url(#ngp-halo-or)"/>' +
		// Kiosque : corps, auvent festonné rayé, panneau « BILLETS », guichet éclairé
		'<rect class="ngp-trait ngp-remplir" x="200" y="330" width="150" height="140" fill="' + C.mur + '"/>' +
		'<path class="ngp-trait ngp-remplir" d="M190 300 H360 V330 Q352 340 343 330 Q334 340 326 330 Q317 340 309 330 Q300 340 292 330 Q283 340 275 330 Q266 340 258 330 Q249 340 241 330 Q232 340 224 330 Q215 340 207 330 Q198 340 190 330 Z" fill="' + C.rouge + '"/>' +
		[205, 224, 243, 262, 281, 300, 319, 338].map(function (x) {
			return '<rect class="ngp-remplir" x="' + (x - 3) + '" y="302" width="6" height="26" fill="#ffe9c2"/>';
		}).join('') +
		'<rect class="ngp-trait ngp-remplir" x="225" y="266" width="100" height="28" rx="4" fill="' + C.murFonce + '"/>' +
		'<text class="ngp-enseigne" x="275" y="284" text-anchor="middle" font-family="Syne, \'Segoe UI\', sans-serif" font-size="10.5" font-weight="800" letter-spacing="2" fill="' + C.or + '">BILLETS</text>' +
		'<path class="ngp-trait ngp-remplir" d="M222 420 V384 Q222 356 275 356 Q328 356 328 384 V420 Z" fill="#ffd590"/>' +
		// Guichetier (derrière le comptoir)
		personne({ x: 276, y: 446, sens: -1, haut: C.rougeFonce, peau: C.peaux[1], classe: 'ngp-p-guichetier', casquette: C.or, boutons: true }) +
		'<rect class="ngp-trait ngp-remplir" x="212" y="418" width="126" height="9" fill="' + C.or + '"/>' +
		'<rect class="ngp-remplir" x="201" y="427" width="148" height="43" fill="' + C.mur + '"/>' +
		// File d'attente
		personne({ x: 64, haut: '#6b8f3a', peau: C.peaux[2], classe: 'ngp-p-inconnu', echelle: 0.97 }) +
		personne({ x: 108, haut: C.or, peau: C.peaux[3], classe: 'ngp-p-elle', chignon: true, echelle: 0.95, bas: '#5a3a5a' }) +
		personne({ x: 148, haut: '#2f6f8f', peau: C.peaux[0], classe: 'ngp-p-lui' }) +
		// Échange : la pièce part vers le guichet, les deux billets reviennent
		'<g transform="translate(169 419)"><g class="ngp-piece ngp-cache"><circle r="4.4" fill="' + C.orClair + '" stroke="#6b4e1f" stroke-width="1.2"/></g></g>' +
		'<g transform="translate(255 395)"><g class="ngp-billets ngp-cache">' + ticket(0, -4, -10) + ticket(4, 4, 6) + '</g></g>' +
		'<path class="ngp-eclat" d="M160 404 l-6 -8 M170 400 l1 -10 M180 404 l7 -7" fill="none" stroke="' + C.orClair + '" stroke-width="1.6" stroke-linecap="round"/>';

	// ------------------------------------------------------------------ Scène 3 : entrée dans la salle
	var scene3 =
		'<circle class="ngp-halo" cx="270" cy="340" r="170" fill="url(#ngp-halo-terre)"/>' +
		// La salle : mur du fond, écran éteint, rideaux d'entrée et lambrequin
		'<rect class="ngp-trait ngp-remplir" x="150" y="250" width="250" height="220" fill="' + C.nuit + '"/>' +
		'<rect class="ngp-trait ngp-remplir" x="196" y="268" width="170" height="62" fill="#3a342d"/>' +
		rangee(176, 386, 412, 10, 19, 17) +
		silhouette(222, 404, 0.42, 'ngp-assis') + silhouette(316, 404, 0.42, 'ngp-assis') + silhouette(340, 404, 0.42, 'ngp-assis') +
		rangee(180, 384, 440, 9, 22, 21) +
		silhouette(256, 432, 0.5, 'ngp-assis') + silhouette(358, 432, 0.5, 'ngp-assis') +
		'<path class="ngp-trait ngp-remplir" d="M150 246 Q166 340 156 470 H138 V240 Z" fill="' + C.rouge + '"/>' +
		'<path class="ngp-trait ngp-remplir" d="M136 238 H400 V254 Q330 266 268 256 Q200 266 136 254 Z" fill="' + C.rougeFonce + '"/>' +
		// Cordon et ouvreur
		'<rect class="ngp-trait ngp-remplir" x="20" y="436" width="5" height="34" fill="' + C.or + '"/>' +
		'<path class="ngp-trait" d="M25 442 Q48 462 72 442" fill="none" stroke-width="3"/>' +
		'<rect class="ngp-trait ngp-remplir" x="72" y="436" width="5" height="34" fill="' + C.or + '"/>' +
		personne({ x: 118, sens: -1, haut: C.rougeFonce, peau: C.peaux[3], classe: 'ngp-p-ouvreur', casquette: C.rougeFonce, boutons: true, echelle: 1.04 }) +
		// Le couple présente ses billets, entre et s'assoit (passe derrière la première rangée)
		personne({ x: -40, haut: C.or, peau: C.peaux[3], classe: 'ngp-p-elle', chignon: true, echelle: 0.95, bas: '#5a3a5a' }) +
		personne({ x: 0, haut: '#2f6f8f', peau: C.peaux[0], classe: 'ngp-p-lui' }) +
		'<g transform="translate(91 419)"><g class="ngp-billets ngp-cache">' + ticket(0, 0, -8) + '</g></g>' +
		rangee(184, 388, 470, 8, 26, 26);

	// ------------------------------------------------------------------ Scène 4 : la séance commence
	var spectateurs = function (y, xs, s) {
		return xs.map(function (x) {
			return silhouette(x, y, s, 'ngp-contour');
		}).join('');
	};
	var scene4 =
		'<circle class="ngp-halo ngp-halo-ecran" cx="200" cy="262" r="230" fill="url(#ngp-halo-ecran)"/>' +
		// Écran, rideaux, lambrequin
		'<path class="ngp-trait ngp-remplir" d="M0 150 H400 V168 Q300 182 200 172 Q100 182 0 168 Z" fill="' + C.rougeFonce + '"/>' +
		'<path class="ngp-trait ngp-remplir" d="M0 166 Q30 166 40 176 Q30 300 36 470 H0 Z" fill="' + C.rougeFonce + '"/>' +
		'<path class="ngp-trait ngp-remplir" d="M400 166 Q370 166 360 176 Q370 300 364 470 H400 Z" fill="' + C.rougeFonce + '"/>' +
		'<rect class="ngp-trait ngp-remplir" x="48" y="184" width="304" height="170" rx="3" fill="' + C.murFonce + '"/>' +
		// Le film projeté : coucher de soleil sur la savane, girafe qui traverse, oiseaux
		'<g class="ngp-film ngp-cache" clip-path="url(#ngp-clip-ecran)">' +
		'<rect x="48" y="184" width="304" height="170" fill="url(#ngp-film-ciel)"/>' +
		'<circle class="ngp-film-soleil" cx="214" cy="262" r="30" fill="#ffd27a"/>' +
		'<path d="M48 300 C110 288 150 298 200 292 C250 286 300 298 352 290 V354 H48 Z" fill="#5a2418"/>' +
		'<path d="M104 300 V270 M86 272 Q104 256 122 272 Q104 264 86 272 Z" stroke="#2a120c" stroke-width="3.4" fill="#2a120c"/>' +
		'<g class="ngp-girafe"><path d="M0 0 l2 -18 l12 0 l2 18 M3 -18 q4 -6 11 -2 l5 -26 l6 2 l-2 -3 l-6 -2 l-6 27" fill="none" stroke="#2a120c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(30 304)"/></g>' +
		'<g class="ngp-oiseaux"><path d="M80 218 q5 -5 10 0 q5 -5 10 0 M110 232 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="#2a120c" stroke-width="1.6"/></g>' +
		'</g>' +
		'<rect class="ngp-ecran-blanc ngp-cache" x="48" y="184" width="304" height="170" rx="3" fill="#fff6e0"/>' +
		// Faisceau du projecteur et lumière qui retombe sur la salle
		'<path class="ngp-faisceau ngp-cache" d="M194 468 L206 468 L352 354 L352 184 L48 184 L48 354 Z" fill="url(#ngp-rayon)"/>' +
		'<path class="ngp-lumiere-salle ngp-cache" d="M48 354 L0 470 H400 L352 354 Z" fill="#ffcf8a"/>' +
		// Public vu de dos, trois rangées
		spectateurs(410, [70, 122, 174, 226, 278, 330], 0.82) +
		rangee(56, 344, 418, 7, 30, 14) +
		spectateurs(444, [96, 156, 216, 276, 336], 1) +
		rangee(70, 330, 452, 6, 36, 16) +
		spectateurs(488, [60, 130, 270, 340], 1.22) +
		'<g transform="translate(200 470)"><path class="ngp-trait ngp-remplir" d="M-11 -20 H11 L7 6 H-7 Z" fill="' + C.creme + '"/>' +
		'<rect class="ngp-remplir" x="-6.5" y="-19" width="3" height="24" fill="' + C.rouge + '"/><rect class="ngp-remplir" x="1.5" y="-19" width="3" height="24" fill="' + C.rouge + '"/>' +
		'<circle class="ngp-remplir" cx="-6" cy="-23" r="4.2" fill="#ffe9c2"/><circle class="ngp-remplir" cx="1" cy="-25" r="4.2" fill="#ffe9c2"/><circle class="ngp-remplir" cx="7" cy="-22" r="3.8" fill="#ffe9c2"/></g>';

	var scenes = [scene1, scene2, scene3, scene4];
	piste.innerHTML = scenes.map(function (contenu, i) {
		return '<g class="ngp-s" data-scene="' + i + '" transform="translate(' + 400 * i + ' 0)">' + contenu + '</g>';
	}).join('');
})();
