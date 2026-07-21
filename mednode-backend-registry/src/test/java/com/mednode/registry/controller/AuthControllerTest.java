package com.mednode.registry.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mednode.registry.config.SecurityConfig;
import com.mednode.registry.dto.LoginRequest;
import com.mednode.registry.entity.User;
import com.mednode.registry.repository.UserRepository;
import com.mednode.registry.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtTokenProvider.class})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private PasswordEncoder passwordEncoder;

    @Test
    void testBCryptPasswordEncoderMatchesPassword123() {
        PasswordEncoder realEncoder = new BCryptPasswordEncoder();
        String generatedHash = realEncoder.encode("Password123!");
        assertTrue(realEncoder.matches("Password123!", generatedHash));
    }

    @Test
    void testLoginInvalidCredentialsReturnsUnauthorized() throws Exception {
        Mockito.when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());

        LoginRequest request = new LoginRequest("dr.smith@mednode.com", "wrongpass");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Invalid email or password"));
    }

    @Test
    void testLoginAliceWithPassword123ReturnsOkAndToken() throws Exception {
        PasswordEncoder realEncoder = new BCryptPasswordEncoder();
        String validHash = realEncoder.encode("Password123!");
        User alice = new User("alice@mednode.com", validHash, "ROLE_PATIENT");
        
        Mockito.when(userRepository.findByEmail("alice@mednode.com")).thenReturn(Optional.of(alice));
        Mockito.when(passwordEncoder.matches("Password123!", validHash)).thenReturn(true);

        LoginRequest request = new LoginRequest("alice@mednode.com", "Password123!");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.email").value("alice@mednode.com"))
                .andExpect(jsonPath("$.role").value("ROLE_PATIENT"));
    }
}
