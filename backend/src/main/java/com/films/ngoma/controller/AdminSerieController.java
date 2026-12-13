package com.films.ngoma.controller;

import com.films.ngoma.configuration.logger.Logged;
import com.films.ngoma.enums.Qualite;
import com.films.ngoma.facade.AdminSerieFacade;
import com.films.ngoma.presentation.dto.admin.FichierVideoDto;
import com.films.ngoma.presentation.dto.admin.FilmAdminDetailDto;
import com.films.ngoma.presentation.dto.admin.SousTitreDto;
import com.films.ngoma.presentation.dto.serie.EpisodeEditionDto;
import com.films.ngoma.presentation.dto.serie.SaisonEditionDto;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.List;

/**
 * Back-office : saisons et épisodes d'une série. Réservé au rôle ADMIN (ici et dans SecurityConfig).
 * Chaque opération renvoie la fiche complète de la série, saisons comprises.
 */
@RestController
@RequestMapping("${api.prefix}/admin/film/{filmId}")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "Authorization")
public class AdminSerieController {

	private final AdminSerieFacade facade;

	public AdminSerieController(AdminSerieFacade facade) {
		this.facade = facade;
	}

	// ------------------------------------------------------------------ saisons

	@PostMapping("/saisons")
	@Logged
	public FilmAdminDetailDto ajouterSaison(@PathVariable Long filmId, @Valid @RequestBody SaisonEditionDto dto) {
		return facade.ajouterSaison(filmId, dto);
	}

	@PutMapping("/saisons/{saisonId}")
	@Logged
	public FilmAdminDetailDto modifierSaison(@PathVariable Long filmId, @PathVariable Long saisonId,
											 @Valid @RequestBody SaisonEditionDto dto) {
		return facade.modifierSaison(filmId, saisonId, dto);
	}

	@DeleteMapping("/saisons/{saisonId}")
	@Logged
	public FilmAdminDetailDto supprimerSaison(@PathVariable Long filmId, @PathVariable Long saisonId) {
		return facade.supprimerSaison(filmId, saisonId);
	}

	// ------------------------------------------------------------------ épisodes

	@PostMapping("/saisons/{saisonId}/episodes")
	@Logged
	public FilmAdminDetailDto ajouterEpisode(@PathVariable Long filmId, @PathVariable Long saisonId,
											 @Valid @RequestBody EpisodeEditionDto dto) {
		return facade.ajouterEpisode(filmId, saisonId, dto);
	}

	@PutMapping("/episodes/{episodeId}")
	@Logged
	public FilmAdminDetailDto modifierEpisode(@PathVariable Long filmId, @PathVariable Long episodeId,
											  @Valid @RequestBody EpisodeEditionDto dto) {
		return facade.modifierEpisode(filmId, episodeId, dto);
	}

	/** Déplace l'épisode à la position donnée dans sa saison (1 = premier). */
	@PostMapping("/episodes/{episodeId}/deplacer")
	@Logged
	public FilmAdminDetailDto deplacerEpisode(@PathVariable Long filmId, @PathVariable Long episodeId,
											  @RequestParam @Min(1) int position) {
		return facade.deplacerEpisode(filmId, episodeId, position);
	}

	@DeleteMapping("/episodes/{episodeId}")
	@Logged
	public FilmAdminDetailDto supprimerEpisode(@PathVariable Long filmId, @PathVariable Long episodeId) {
		return facade.supprimerEpisode(filmId, episodeId);
	}

	@PostMapping(path = "/episodes/{episodeId}/vignette", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@Logged
	public FilmAdminDetailDto envoyerVignette(@PathVariable Long filmId, @PathVariable Long episodeId,
											  @RequestParam("fichier") MultipartFile fichier) {
		return facade.changerVignette(filmId, episodeId, fichier);
	}

	// ------------------------------------------------------------------ vidéos et sous-titres d'un épisode

	@PutMapping("/episodes/{episodeId}/videos")
	@Logged
	public FilmAdminDetailDto videos(@PathVariable Long filmId, @PathVariable Long episodeId,
									 @RequestBody @Size(max = 3) List<@Valid FichierVideoDto> lignes) {
		return facade.remplacerVideos(filmId, episodeId, lignes);
	}

	/** Envoi d'un MP4 pour une qualité : corps brut (application/octet-stream), lu en flux. */
	@PutMapping(path = "/episodes/{episodeId}/videos/{qualite}/fichier", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
	@Logged
	public FilmAdminDetailDto envoyerVideo(@PathVariable Long filmId, @PathVariable Long episodeId,
										   @PathVariable Qualite qualite, InputStream flux,
										   @RequestHeader(name = "Content-Length", required = false) Long taille) {
		return facade.envoyerVideo(filmId, episodeId, qualite, flux, taille);
	}

	@PutMapping("/episodes/{episodeId}/sous-titres")
	@Logged
	public FilmAdminDetailDto sousTitres(@PathVariable Long filmId, @PathVariable Long episodeId,
										 @RequestBody @Size(max = 20) List<@Valid SousTitreDto> lignes) {
		return facade.remplacerSousTitres(filmId, episodeId, lignes);
	}

	@PostMapping(path = "/episodes/{episodeId}/sous-titres/fichier", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@Logged
	public FilmAdminDetailDto envoyerSousTitre(@PathVariable Long filmId, @PathVariable Long episodeId,
											   @RequestParam String langue, @RequestParam String libelle,
											   @RequestParam("fichier") MultipartFile fichier) {
		return facade.envoyerSousTitre(filmId, episodeId, langue, libelle, fichier);
	}
}
