package com.mednode.vault.dto;

public class VaultRecordRequest {

    private String patientId;
    private String doctorPublicKey;

    public VaultRecordRequest() {
    }

    public VaultRecordRequest(String patientId, String doctorPublicKey) {
        this.patientId = patientId;
        this.doctorPublicKey = doctorPublicKey;
    }

    public String getPatientId() {
        return patientId;
    }

    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }

    public String getDoctorPublicKey() {
        return doctorPublicKey;
    }

    public void setDoctorPublicKey(String doctorPublicKey) {
        this.doctorPublicKey = doctorPublicKey;
    }
}
