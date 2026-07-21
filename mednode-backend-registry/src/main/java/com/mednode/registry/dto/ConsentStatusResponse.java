package com.mednode.registry.dto;

import java.time.LocalDateTime;

public class ConsentStatusResponse {

    private String patientId;
    private String doctorId;
    private Boolean isActive;
    private String lastUpdated;

    public ConsentStatusResponse() {
    }

    public ConsentStatusResponse(String patientId, String doctorId, Boolean isActive, LocalDateTime lastUpdated) {
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.isActive = isActive;
        this.lastUpdated = lastUpdated != null ? lastUpdated.toString() : null;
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

    public String getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(String lastUpdated) {
        this.lastUpdated = lastUpdated;
    }
}
