package com.mednode.registry.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mednode.registry.config.SecurityConfig;
import com.mednode.registry.dto.ConsentToggleRequest;
import com.mednode.registry.entity.ConsentLedger;
import com.mednode.registry.repository.ConsentLedgerRepository;
import com.mednode.registry.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ConsentController.class)
@Import({SecurityConfig.class, JwtTokenProvider.class})
class ConsentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ConsentLedgerRepository consentLedgerRepository;

    @Test
    @WithMockUser(username = "alice@mednode.com", authorities = {"ROLE_PATIENT"})
    void testToggleConsentSuccess() throws Exception {
        ConsentLedger ledger = new ConsentLedger("alice@mednode.com", "dr.smith@mednode.com", true);
        Mockito.when(consentLedgerRepository.findByPatientEmailAndDoctorEmail(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.empty());
        Mockito.when(consentLedgerRepository.findByPatientIdAndDoctorId(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.empty());
        Mockito.when(consentLedgerRepository.save(any(ConsentLedger.class))).thenReturn(ledger);

        ConsentToggleRequest request = new ConsentToggleRequest("alice@mednode.com", "dr.smith@mednode.com", true);

        mockMvc.perform(post("/api/v1/consent/toggle")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId").value("alice@mednode.com"))
                .andExpect(jsonPath("$.doctorId").value("dr.smith@mednode.com"))
                .andExpect(jsonPath("$.isActive").value(true));
    }

    @Test
    @WithMockUser(username = "alice@mednode.com", authorities = {"ROLE_PATIENT"})
    void testGetConsentStatusActive() throws Exception {
        ConsentLedger ledger = new ConsentLedger("alice@mednode.com", "dr.smith@mednode.com", true);
        Mockito.when(consentLedgerRepository.findByPatientEmailAndDoctorEmail(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.of(ledger));
        Mockito.when(consentLedgerRepository.findByPatientIdAndDoctorId(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.of(ledger));

        mockMvc.perform(get("/api/v1/consent/status")
                        .param("patientId", "alice@mednode.com")
                        .param("doctorId", "dr.smith@mednode.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isActive").value(true));
    }
}
