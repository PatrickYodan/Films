package com.films.ngoma.controller;

import com.films.ngoma.configuration.logger.Logged;
import com.films.ngoma.facade.AdminPassFacade;
import com.films.ngoma.presentation.dto.admin.PassAdminDto;
import com.films.ngoma.presentation.dto.admin.PassEditionDto;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Back-office : gestion des pass. Réservé au rôle ADMIN (ici et dans SecurityConfig).
 */
@RestController
@RequestMapping("${api.prefix}/admin/pass")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "Authorization")
public class AdminPassController {

	private final AdminPassFacade adminPassFacade;

	public AdminPassController(AdminPassFacade adminPassFacade) {
		this.adminPassFacade = adminPassFacade;
	}

	@GetMapping("/lister")
	public List<PassAdminDto> lister() {
		return adminPassFacade.lister();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@Logged
	public PassAdminDto creer(@Valid @RequestBody PassEditionDto dto) {
		return adminPassFacade.creer(dto);
	}

	@PutMapping("/{id}")
	@Logged
	public PassAdminDto modifier(@PathVariable Long id, @Valid @RequestBody PassEditionDto dto) {
		return adminPassFacade.modifier(id, dto);
	}

	@PostMapping("/{id}/activer")
	@Logged
	public PassAdminDto activer(@PathVariable Long id) {
		return adminPassFacade.mettreEnVente(id, true);
	}

	@PostMapping("/{id}/desactiver")
	@Logged
	public PassAdminDto desactiver(@PathVariable Long id) {
		return adminPassFacade.mettreEnVente(id, false);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Logged
	public void supprimer(@PathVariable Long id) {
		adminPassFacade.supprimer(id);
	}
}
