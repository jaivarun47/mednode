package com.mednode.vault.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mednode.vault.config.SecurityConfig;
import com.mednode.vault.dto.VaultRecordRequest;
import com.mednode.vault.dto.VaultRecordResponse;
import com.mednode.vault.service.VaultService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.util.Base64;

import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(VaultRecordController.class)
@Import(SecurityConfig.class)
class VaultRecordControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private VaultService vaultService;

    private String validPublicKeyPem;
    private String systemToken = "InternalNodeSystemTokenSecret789!";

    @BeforeEach
    void setUp() throws Exception {
        KeyPairGenerator keyGen = KeyPairGenerator.getInstance("RSA");
        keyGen.initialize(2048);
        KeyPair keyPair = keyGen.generateKeyPair();
        String base64PublicKey = Base64.getEncoder().encodeToString(keyPair.getPublic().getEncoded());
        validPublicKeyPem = "-----BEGIN PUBLIC KEY-----\n" + base64PublicKey + "\n-----END PUBLIC KEY-----";
    }

    @Test
    void testGetRecordWithoutSystemTokenReturnsUnauthorized() throws Exception {
        VaultRecordRequest request = new VaultRecordRequest("alice@mednode.com", validPublicKeyPem);

        mockMvc.perform(post("/api/v1/vault/records")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Unauthorized: Invalid or missing system proxy token"));
    }

    @Test
    void testGetRecordWithInvalidSystemTokenReturnsUnauthorized() throws Exception {
        VaultRecordRequest request = new VaultRecordRequest("alice@mednode.com", validPublicKeyPem);

        mockMvc.perform(post("/api/v1/vault/records")
                        .header("X-System-Proxy-Token", "INVALID_TOKEN")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Unauthorized: Invalid or missing system proxy token"));
    }

    @Test
    void testGetRecordWithValidSystemTokenReturnsEncryptedResponse() throws Exception {
        VaultRecordRequest request = new VaultRecordRequest("alice@mednode.com", validPublicKeyPem);
        VaultRecordResponse mockResponse = new VaultRecordResponse("alice@mednode.com", "MOCK_BASE64_CIPHERTEXT");

        Mockito.when(vaultService.fetchAndEncryptRecord(eq("alice@mednode.com"), eq(validPublicKeyPem)))
                .thenReturn(mockResponse);

        mockMvc.perform(post("/api/v1/vault/records")
                        .header("X-System-Proxy-Token", systemToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId").value("alice@mednode.com"))
                .andExpect(jsonPath("$.encryptedData").value("MOCK_BASE64_CIPHERTEXT"))
                .andExpect(jsonPath("$.timestamp").exists());
    }
}
