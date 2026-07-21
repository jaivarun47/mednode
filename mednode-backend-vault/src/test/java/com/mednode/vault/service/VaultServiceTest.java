package com.mednode.vault.service;

import com.mednode.vault.dto.VaultRecordResponse;
import com.mednode.vault.entity.ClinicalHistory;
import com.mednode.vault.entity.PatientRecord;
import com.mednode.vault.repository.ClinicalHistoryRepository;
import com.mednode.vault.repository.PatientRecordRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;

class VaultServiceTest {

    private PatientRecordRepository patientRecordRepository;
    private ClinicalHistoryRepository clinicalHistoryRepository;
    private AsymmetricEncryptionService asymmetricEncryptionService;
    private VaultService vaultService;
    private String publicKeyPem;

    @BeforeEach
    void setUp() throws Exception {
        patientRecordRepository = Mockito.mock(PatientRecordRepository.class);
        clinicalHistoryRepository = Mockito.mock(ClinicalHistoryRepository.class);
        asymmetricEncryptionService = new AsymmetricEncryptionService();

        vaultService = new VaultService(
                patientRecordRepository,
                clinicalHistoryRepository,
                asymmetricEncryptionService
        );

        KeyPairGenerator keyGen = KeyPairGenerator.getInstance("RSA");
        keyGen.initialize(2048);
        KeyPair keyPair = keyGen.generateKeyPair();
        String base64Key = Base64.getEncoder().encodeToString(keyPair.getPublic().getEncoded());
        publicKeyPem = "-----BEGIN PUBLIC KEY-----\n" + base64Key + "\n-----END PUBLIC KEY-----";
    }

    @Test
    void testFetchAndEncryptRecordAssembly() throws Exception {
        PatientRecord mockRecord = new PatientRecord("alice@mednode.com", "O+", "Penicillin");
        ClinicalHistory mockHistory = new ClinicalHistory("alice@mednode.com", "Cardiology", "ECG Normal", LocalDate.of(2026, 1, 15));

        Mockito.when(patientRecordRepository.findByPatientId("alice@mednode.com"))
                .thenReturn(Optional.of(mockRecord));
        Mockito.when(clinicalHistoryRepository.findByPatientId("alice@mednode.com"))
                .thenReturn(List.of(mockHistory));

        VaultRecordResponse response = vaultService.fetchAndEncryptRecord("alice@mednode.com", publicKeyPem);

        assertNotNull(response);
        assertEquals("alice@mednode.com", response.getPatientId());
        assertNotNull(response.getEncryptedData());
        assertFalse(response.getEncryptedData().isBlank());
    }
}
