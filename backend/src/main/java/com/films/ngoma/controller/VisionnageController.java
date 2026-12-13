package com.films.ngoma.controller;

import com.films.ngoma.facade.VisionnageFacade;
import com.films.ngoma.presentation.dto.lecture.VisionnageDto;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reprise de lecture de l'utilisateur connecté.
 */
@RestController
@RequestMapping("${api.prefix}/visionnage")
@SecurityRequirement(name = "Authorization")
public class VisionnageController {

	private final VisionnageFacade facade;

	public VisionnageController(VisionnageFacade facade) {
		this.facade = facade;
	}

	/**
	 * Position de lecture : la plus récente de la série (ou du film), ou celle d'un épisode.
	 * 204 si le contenu n'a jamais été regardé.
	 */
	@GetMapping("/{slug}")
	public ResponseEntity<VisionnageDto> position(@PathVariable String slug, @RequestParam(required = false) Long episodeId) {
		return facade.position(slug, episodeId).map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
	}

	/** Enregistre la position atteinte (appelé régulièrement par le lecteur). */
	@PutMapping("/{slug}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void enregistrer(@PathVariable String slug, @Valid @RequestBody VisionnageDto dto) {
		facade.enregistrer(slug, dto);
	}
}
