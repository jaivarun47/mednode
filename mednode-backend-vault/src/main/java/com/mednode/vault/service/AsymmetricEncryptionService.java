package com.mednode.vault.service;

import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import java.security.spec.MGF1ParameterSpec;


@Service
public class AsymmetricEncryptionService {

    private static final int AES_KEY_SIZE = 256;
    private static final int GCM_IV_LENGTH = 12;
    private static final int GCM_TAG_LENGTH = 128;

    /**
     * Encrypts the raw clinical text payload using the doctor's RSA public key (via hybrid RSA-OAEP + AES-GCM).
     *
     * @param rawText           The clear-text clinical data payload
     * @param publicKeyPemString The doctor's RSA public key in PEM or Base64 format
     * @return Base64 encoded JSON string representing the encrypted cipher bundle
     */
    public String encryptPayload(String rawText, String publicKeyPemString) throws Exception {
        PublicKey publicKey = parsePublicKey(publicKeyPemString);

        // 1. Generate AES Symmetric Key and IV
        KeyGenerator keyGen = KeyGenerator.getInstance("AES");
        keyGen.init(AES_KEY_SIZE, new SecureRandom());
        SecretKey aesKey = keyGen.generateKey();

        byte[] iv = new byte[GCM_IV_LENGTH];
        new SecureRandom().nextBytes(iv);

        // 2. Encrypt Raw Text payload with AES-GCM
        Cipher aesCipher = Cipher.getInstance("AES/GCM/NoPadding");
        GCMParameterSpec gcmSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
        aesCipher.init(Cipher.ENCRYPT_MODE, aesKey, gcmSpec);
        byte[] encryptedPayloadBytes = aesCipher.doFinal(rawText.getBytes(StandardCharsets.UTF_8));

        // 3. Encrypt AES Key with Doctor's RSA Public Key (RSA-OAEP with SHA-256 for MGF1)
        Cipher rsaCipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        
        // Explicitly set MGF1 to SHA-256 to match Web Crypto API specs
        OAEPParameterSpec oaepParams = new OAEPParameterSpec(
                "SHA-256", 
                "MGF1", 
                MGF1ParameterSpec.SHA256, 
                PSource.PSpecified.DEFAULT
        );
        
        rsaCipher.init(Cipher.ENCRYPT_MODE, publicKey, oaepParams);
        byte[] encryptedAesKeyBytes = rsaCipher.doFinal(aesKey.getEncoded());

        // 4. Encode components as Base64 strings
        String base64EncryptedAesKey = Base64.getEncoder().encodeToString(encryptedAesKeyBytes);
        String base64Iv = Base64.getEncoder().encodeToString(iv);
        String base64Ciphertext = Base64.getEncoder().encodeToString(encryptedPayloadBytes);

        // Assemble JSON cipher payload
        String jsonPayload = String.format(
                "{\"encryptedKey\":\"%s\",\"iv\":\"%s\",\"ciphertext\":\"%s\"}",
                base64EncryptedAesKey, base64Iv, base64Ciphertext
        );

        return Base64.getEncoder().encodeToString(jsonPayload.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * Parses an RSA public key from a PEM string or Base64 string.
     */
    public PublicKey parsePublicKey(String pemString) throws Exception {
        String cleanPem = pemString
                .replace("-----BEGIN PUBLIC KEY-----", "")
                .replace("-----END PUBLIC KEY-----", "")
                .replaceAll("\\s+", "");

        byte[] decodedKey = Base64.getDecoder().decode(cleanPem);
        X509EncodedKeySpec keySpec = new X509EncodedKeySpec(decodedKey);
        KeyFactory keyFactory = KeyFactory.getInstance("RSA");
        return keyFactory.generatePublic(keySpec);
    }
}
