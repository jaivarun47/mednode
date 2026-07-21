package com.mednode.vault.dto;

import java.time.Instant;

public class VaultRecordResponse {

    private String patientId;
    private String encryptedData;
    private String timestamp;

    public VaultRecordResponse() {
    }

    public VaultRecordResponse(String patientId, String encryptedData) {
        this.patientId = patientId;
        this.encryptedData = encryptedData;
        this.timestamp = Instant.now().toString();
    }

    public String getPatientId() {
        return patientId;
    }

    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }

    public String getEncryptedData() {
        return encryptedData;
    }

    public void setEncryptedData(String encryptedData) {
        this.encryptedData = encryptedData;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }
}
