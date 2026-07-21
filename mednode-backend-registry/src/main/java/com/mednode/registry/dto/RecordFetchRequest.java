package com.mednode.registry.dto;

public class RecordFetchRequest {

    private String patientId;
    private String doctorPublicKey;

    public RecordFetchRequest() {
    }

    public RecordFetchRequest(String patientId, String doctorPublicKey) {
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
