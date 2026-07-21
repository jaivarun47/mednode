package com.mednode.registry.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "consent_ledger")
public class ConsentLedger {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "consent_id")
    private Long consentId;

    @Column(name = "patient_email", nullable = false, length = 100)
    private String patientEmail;

    @Column(name = "doctor_email", nullable = false, length = 100)
    private String doctorEmail;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = false;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public ConsentLedger() {
        this.updatedAt = LocalDateTime.now();
    }

    public ConsentLedger(String patientEmail, String doctorEmail, Boolean isActive) {
        this.patientEmail = patientEmail;
        this.doctorEmail = doctorEmail;
        this.isActive = isActive;
        this.updatedAt = LocalDateTime.now();
    }

    @PrePersist
    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getConsentId() {
        return consentId;
    }

    public void setConsentId(Long consentId) {
        this.consentId = consentId;
    }

    public String getPatientEmail() {
        return patientEmail;
    }

    public void setPatientEmail(String patientEmail) {
        this.patientEmail = patientEmail;
    }

    public String getDoctorEmail() {
        return doctorEmail;
    }

    public void setDoctorEmail(String doctorEmail) {
        this.doctorEmail = doctorEmail;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    // Aliases for DTO/Controller compatibility
    public String getPatientId() {
        return patientEmail;
    }

    public String getDoctorId() {
        return doctorEmail;
    }

    public LocalDateTime getLastUpdated() {
        return updatedAt;
    }

    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.updatedAt = lastUpdated;
    }
}
