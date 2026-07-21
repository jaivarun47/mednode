package com.mednode.vault.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PublicKey;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class AsymmetricEncryptionServiceTest {

    private AsymmetricEncryptionService encryptionService;
    private KeyPair testKeyPair;
    private String publicKeyPem;

    @BeforeEach
    void setUp() throws Exception {
        encryptionService = new AsymmetricEncryptionService();

        KeyPairGenerator keyGen = KeyPairGenerator.getInstance("RSA");
        keyGen.initialize(2048);
        testKeyPair = keyGen.generateKeyPair();

        String base64PublicKey = Base64.getEncoder().encodeToString(testKeyPair.getPublic().getEncoded());
        publicKeyPem = "-----BEGIN PUBLIC KEY-----\n" + base64PublicKey + "\n-----END PUBLIC KEY-----";
    }

    @Test
    void testParsePublicKey() throws Exception {
        PublicKey parsedKey = encryptionService.parsePublicKey(publicKeyPem);
        assertNotNull(parsedKey);
        assertEquals("RSA", parsedKey.getAlgorithm());
    }

    @Test
    void testEncryptPayloadReturnsValidBase64Ciphertext() throws Exception {
        String rawPayload = "{\"patientId\":\"alice@mednode.com\",\"bloodGroup\":\"O+\",\"allergies\":\"Penicillin\"}";
        String encryptedData = encryptionService.encryptPayload(rawPayload, publicKeyPem);

        assertNotNull(encryptedData);
        assertFalse(encryptedData.isBlank());

        // Decode Outer Base64 wrapper
        byte[] jsonBytes = Base64.getDecoder().decode(encryptedData);
        String jsonPayload = new String(jsonBytes);

        assertTrue(jsonPayload.contains("encryptedKey"));
        assertTrue(jsonPayload.contains("iv"));
        assertTrue(jsonPayload.contains("ciphertext"));
    }
}
