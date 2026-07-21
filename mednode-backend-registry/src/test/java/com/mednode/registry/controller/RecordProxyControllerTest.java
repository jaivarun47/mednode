package com.mednode.registry.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mednode.registry.config.SecurityConfig;
import com.mednode.registry.dto.RecordFetchRequest;
import com.mednode.registry.entity.ConsentLedger;
import com.mednode.registry.repository.ConsentLedgerRepository;
import com.mednode.registry.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(RecordProxyController.class)
@Import({SecurityConfig.class, JwtTokenProvider.class})
class RecordProxyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ConsentLedgerRepository consentLedgerRepository;

    @MockBean
    private RestTemplate restTemplate;

    @Test
    @WithMockUser(username = "dr.smith@mednode.com", authorities = {"ROLE_DOCTOR"})
    void testFetchRecordConsentInactiveReturnsForbidden() throws Exception {
        ConsentLedger ledger = new ConsentLedger("alice@mednode.com", "dr.smith@mednode.com", false);
        Mockito.when(consentLedgerRepository.findByPatientEmailAndDoctorEmail(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.of(ledger));
        Mockito.when(consentLedgerRepository.findByPatientIdAndDoctorId(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.of(ledger));

        RecordFetchRequest request = new RecordFetchRequest("alice@mednode.com", "MOCK_PUBLIC_KEY");

        mockMvc.perform(post("/api/v1/records/fetch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Patient has not granted consent"));
    }

    @Test
    @WithMockUser(username = "dr.smith@mednode.com", authorities = {"ROLE_DOCTOR"})
    void testFetchRecordConsentActiveProxiesToVault() throws Exception {
        ConsentLedger ledger = new ConsentLedger("alice@mednode.com", "dr.smith@mednode.com", true);
        Mockito.when(consentLedgerRepository.findByPatientEmailAndDoctorEmail(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.of(ledger));
        Mockito.when(consentLedgerRepository.findByPatientIdAndDoctorId(eq("alice@mednode.com"), eq("dr.smith@mednode.com")))
                .thenReturn(Optional.of(ledger));

        Map<String, String> mockVaultResponse = Map.of(
                "patientId", "alice@mednode.com",
                "encryptedData", "ENCRYPTED_BASE64_CIPHERTEXT"
        );

        Mockito.when(restTemplate.postForEntity(any(String.class), any(HttpEntity.class), eq(Object.class)))
                .thenReturn(new ResponseEntity<>(mockVaultResponse, HttpStatus.OK));

        RecordFetchRequest request = new RecordFetchRequest("alice@mednode.com", "MOCK_PUBLIC_KEY");

        mockMvc.perform(post("/api/v1/records/fetch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId").value("alice@mednode.com"))
                .andExpect(jsonPath("$.encryptedData").value("ENCRYPTED_BASE64_CIPHERTEXT"));
    }
}
