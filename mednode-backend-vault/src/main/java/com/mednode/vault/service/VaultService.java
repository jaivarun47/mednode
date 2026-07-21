package com.mednode.vault.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.mednode.vault.dto.VaultRecordResponse;
import com.mednode.vault.entity.ClinicalHistory;
import com.mednode.vault.entity.PatientRecord;
import com.mednode.vault.repository.ClinicalHistoryRepository;
import com.mednode.vault.repository.PatientRecordRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class VaultService {

    private final PatientRecordRepository patientRecordRepository;
    private final ClinicalHistoryRepository clinicalHistoryRepository;
    private final AsymmetricEncryptionService asymmetricEncryptionService;
    private final ObjectMapper objectMapper;

    @Autowired
    public VaultService(PatientRecordRepository patientRecordRepository,
                        ClinicalHistoryRepository clinicalHistoryRepository,
                        AsymmetricEncryptionService asymmetricEncryptionService) {
        this.patientRecordRepository = patientRecordRepository;
        this.clinicalHistoryRepository = clinicalHistoryRepository;
        this.asymmetricEncryptionService = asymmetricEncryptionService;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
    }

    /**
     * Retrieves raw clinical records from DB 2, serializes to JSON, and encrypts with Doctor's public key.
     */
    public VaultRecordResponse fetchAndEncryptRecord(String patientId, String doctorPublicKey) throws Exception {
        Optional<PatientRecord> recordOpt = patientRecordRepository.findByPatientId(patientId);
        List<ClinicalHistory> historyList = clinicalHistoryRepository.findByPatientId(patientId);

        Map<String, Object> clearTextPayload = new HashMap<>();
        clearTextPayload.put("patientId", patientId);

        if (recordOpt.isPresent()) {
            PatientRecord record = recordOpt.get();
            clearTextPayload.put("bloodGroup", record.getBloodGroup());
            clearTextPayload.put("allergies", record.getAllergies());
        } else {
            clearTextPayload.put("bloodGroup", "N/A");
            clearTextPayload.put("allergies", "None on file");
        }

        clearTextPayload.put("clinicalHistory", historyList);

        String rawJsonText = objectMapper.writeValueAsString(clearTextPayload);
        String ciphertext = asymmetricEncryptionService.encryptPayload(rawJsonText, doctorPublicKey);

        return new VaultRecordResponse(patientId, ciphertext);
    }
}
