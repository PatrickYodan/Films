package com.films.ngoma.facade;

import com.films.ngoma.enums.Qualite;
import com.films.ngoma.exception.FilmException;
import com.films.ngoma.service.StockageService;
import com.films.ngoma.utils.ImageUtils;
import com.films.ngoma.utils.SousTitreUtils;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Vérification et stockage des fichiers envoyés depuis le back-office (images, vidéos MP4, sous-titres),
 * communs aux films et aux épisodes. Chaque fichier reçoit un nom unique, pour éviter les caches périmés.
 */
class StockageMedias {

	/** Taille maximale d'une image (affiche, bandeau, vignette) : 5 Mo. */
	static final long TAILLE_MAX_IMAGE = 5L * 1024 * 1024;
	/** Taille maximale d'un fichier de sous-titres (un film entier pèse généralement moins de 200 Ko). */
	static final long TAILLE_MAX_SOUS_TITRE = 1024L * 1024;
	private static final Pattern LANGUE = Pattern.compile("^[a-z]{2,3}(-[a-z]{2})?$");
	private static final SecureRandom ALEA = new SecureRandom();

	private final StockageService stockageService;
	private final DataSize tailleMaxVideo;

	StockageMedias(StockageService stockageService, DataSize tailleMaxVideo) {
		this.stockageService = stockageService;
		this.tailleMaxVideo = tailleMaxVideo;
	}

	/** Refuse tout de suite une vidéo dont la taille annoncée dépasse le maximum (avant de lire le flux). */
	void verifierTailleVideo(Long tailleAnnoncee) {
		if (tailleAnnoncee != null && tailleAnnoncee > tailleMaxVideo.toBytes()) {
			throw FilmException.videoTropVolumineuse(tailleMaxVideo.toString());
		}
	}

	/**
	 * Vérifie la signature MP4 puis copie le flux par blocs dans {@code dossier}.
	 */
	StockageService.FichierStocke stockerVideo(String dossier, Qualite qualite, InputStream flux) {
		BufferedInputStream entree = new BufferedInputStream(flux);
		try {
			entree.mark(16);
			byte[] entete = entree.readNBytes(12);
			entree.reset();
			if (!estMp4(entete)) {
				throw FilmException.videoInvalide();
			}
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		String nom = qualite.name().toLowerCase(Locale.ROOT).replace('_', '-') + "-" + alea() + ".mp4";
		try {
			return stockageService.enregistrerFlux(dossier, nom, entree, tailleMaxVideo.toBytes(), "video/mp4");
		} catch (StockageService.TailleMaximaleDepassee e) {
			throw FilmException.videoTropVolumineuse(tailleMaxVideo.toString());
		}
	}

	/** Signature MP4 / MOV : la boîte « ftyp » aux octets 4 à 8. */
	static boolean estMp4(byte[] entete) {
		return entete.length >= 8 && "ftyp".equals(new String(entete, 4, 4, StandardCharsets.US_ASCII));
	}

	/**
	 * Vérifie la langue, le libellé et le fichier de sous-titres.
	 *
	 * @return le code de langue normalisé (minuscules)
	 */
	static String verifierSousTitre(String langue, String libelle, MultipartFile fichier) {
		String code = langue == null ? "" : langue.trim().toLowerCase(Locale.ROOT);
		if (!LANGUE.matcher(code).matches() || libelle == null || libelle.isBlank() || libelle.length() > 50
				|| fichier == null || fichier.isEmpty() || fichier.getSize() > TAILLE_MAX_SOUS_TITRE) {
			throw FilmException.sousTitreInvalide();
		}
		return code;
	}

	/** Convertit le fichier (.vtt, ou .srt) en WebVTT : à faire avant tout accès à la base. */
	static String convertirSousTitre(MultipartFile fichier) {
		try {
			return SousTitreUtils.versWebVtt(fichier.getBytes());
		} catch (IOException | IllegalArgumentException e) {
			throw FilmException.sousTitreInvalide();
		}
	}

	/** Stocke une piste WebVTT déjà convertie. */
	String stockerSousTitre(String dossier, String code, String vtt) {
		return stockageService.enregistrer(dossier, code + "-" + alea() + ".vtt", vtt.getBytes(StandardCharsets.UTF_8), "text/vtt");
	}

	/** Vérifie l'image (signature + taille) puis la stocke. */
	String stockerImage(String dossier, String prefixe, MultipartFile fichier) {
		if (fichier == null || fichier.isEmpty() || fichier.getSize() > TAILLE_MAX_IMAGE) {
			throw FilmException.imageInvalide();
		}
		byte[] contenu;
		try {
			contenu = fichier.getBytes();
		} catch (IOException e) {
			throw FilmException.imageInvalide();
		}
		String type = ImageUtils.detecterType(contenu);
		if (type == null) {
			throw FilmException.imageInvalide();
		}
		return stockageService.enregistrer(dossier, prefixe + "-" + alea() + "." + ImageUtils.extension(type), contenu, type);
	}

	private static String alea() {
		byte[] octets = new byte[4];
		ALEA.nextBytes(octets);
		return HexFormat.of().formatHex(octets);
	}
}
