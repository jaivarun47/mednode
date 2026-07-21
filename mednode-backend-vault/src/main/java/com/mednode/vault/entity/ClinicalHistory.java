package com.mednode.vault.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "clinical_history")
public class ClinicalHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private Long historyId;

    @Column(name = "patient_id", nullable = false, length = 50)
    private String patientId;

    @Column(name = "category", nullable = false, length = 50)
    private String category;

    @Column(name = "diagnostic_summary", nullable = false, columnDefinition = "TEXT")
    private String diagnosticSummary;

    @Column(name = "date_recorded", nullable = false)
    private LocalDate dateRecorded;

    public ClinicalHistory() {
    }

    public ClinicalHistory(String patientId, String category, String diagnosticSummary, LocalDate dateRecorded) {
        this.patientId = patientId;
        this.category = category;
        this.diagnosticSummary = diagnosticSummary;
        this.dateRecorded = dateRecorded;
    }

    public Long getHistoryId() {
        return historyId;
    }

    public void setHistoryId(Long historyId) {
        this.historyId = historyId;
    }

    public String getPatientId() {
        return patientId;
    }

    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDiagnosticSummary() {
        return diagnosticSummary;
    }

    public void setDiagnosticSummary(String diagnosticSummary) {
        this.diagnosticSummary = diagnosticSummary;
    }

    public LocalDate getDateRecorded() {
        return dateRecorded;
    }

    public void setDateRecorded(LocalDate dateRecorded) {
        this.dateRecorded = dateRecorded;
    }
}
