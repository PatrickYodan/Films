package com.films.ngoma.controller;

import com.films.ngoma.facade.AdminPassFacade;
import com.films.ngoma.security.JwtTokenUtils;
import com.films.ngoma.security.LogoutService;
import com.films.ngoma.security.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Accès à la gestion des pass : vraie configuration de sécurité, façade simulée (sans base de données).
 */
@WebMvcTest(AdminPassController.class)
@Import({SecurityConfig.class, LogoutService.class})
class AdminPassControllerSecuriteTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private AdminPassFacade adminPassFacade;

	@MockitoBean
	private UserDetailsService userDetailsService;

	@MockitoBean
	private JwtTokenUtils jwtTokenUtils;

	@Test
	void anonymeRecoit401() throws Exception {
		mockMvc.perform(get("/ws/admin/pass/lister")).andExpect(status().isUnauthorized());
		verifyNoInteractions(adminPassFacade);
	}

	@Test
	@WithMockUser(roles = "ABONNE")
	void abonneRecoit403() throws Exception {
		mockMvc.perform(get("/ws/admin/pass/lister")).andExpect(status().isForbidden());
		mockMvc.perform(post("/ws/admin/pass/1/desactiver")).andExpect(status().isForbidden());
		mockMvc.perform(delete("/ws/admin/pass/1")).andExpect(status().isForbidden());
		verifyNoInteractions(adminPassFacade);
	}

	@Test
	@WithMockUser(roles = "ADMIN")
	void adminAccede() throws Exception {
		when(adminPassFacade.lister()).thenReturn(List.of());
		mockMvc.perform(get("/ws/admin/pass/lister")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
	}

	@Test
	@WithMockUser(roles = "ADMIN")
	void creationRefuseeSiPrixOuDureeInvalides() throws Exception {
		String corps = """
				{"nom": "Pass Essai", "dureeHeures": 0, "prixFcfa": 10, "ecransMax": 1,
				 "qualiteMax": "HD_1080P", "actif": true}
				""";
		mockMvc.perform(post("/ws/admin/pass").contentType(MediaType.APPLICATION_JSON).content(corps))
				.andExpect(status().isBadRequest());
		verifyNoInteractions(adminPassFacade);
	}
}
