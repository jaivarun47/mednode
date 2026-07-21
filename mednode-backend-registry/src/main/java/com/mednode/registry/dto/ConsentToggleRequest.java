package com.mednode.registry.dto;

public class ConsentToggleRequest {

    private String patientId;
    private String doctorId;
    private Boolean isActive;

    public ConsentToggleRequest() {
    }

    public ConsentToggleRequest(String patientId, String doctorId, Boolean isActive) {
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.isActive = isActive;
    }

    public String getPatientId() {
        return patientId;
    }

    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }

    public String getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(String doctorId) {
        this.doctorId = doctorId;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
}
