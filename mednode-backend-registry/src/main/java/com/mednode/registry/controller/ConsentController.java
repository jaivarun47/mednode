package com.mednode.registry.controller;

import com.mednode.registry.dto.ConsentStatusResponse;
import com.mednode.registry.dto.ConsentToggleRequest;
import com.mednode.registry.entity.ConsentLedger;
import com.mednode.registry.repository.ConsentLedgerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1/consent")
public class ConsentController {

    private final ConsentLedgerRepository consentLedgerRepository;

    @Autowired
    public ConsentController(ConsentLedgerRepository consentLedgerRepository) {
        this.consentLedgerRepository = consentLedgerRepository;
    }

    @PostMapping("/toggle")
    public ResponseEntity<?> toggleConsent(@RequestBody ConsentToggleRequest request) {
        if (request == null || request.getPatientId() == null || request.getDoctorId() == null || request.getIsActive() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "patientId, doctorId, and isActive fields are required"));
        }

        Optional<ConsentLedger> ledgerOpt = consentLedgerRepository.findByPatientIdAndDoctorId(
                request.getPatientId(), request.getDoctorId());

        ConsentLedger ledger;
        if (ledgerOpt.isPresent()) {
            ledger = ledgerOpt.get();
            ledger.setIsActive(request.getIsActive());
            ledger.setLastUpdated(LocalDateTime.now());
        } else {
            ledger = new ConsentLedger(request.getPatientId(), request.getDoctorId(), request.getIsActive());
        }

        ConsentLedger savedLedger = consentLedgerRepository.save(ledger);

        return ResponseEntity.ok(new ConsentStatusResponse(
                savedLedger.getPatientId(),
                savedLedger.getDoctorId(),
                savedLedger.getIsActive(),
                savedLedger.getLastUpdated()
        ));
    }

    @GetMapping("/status")
    public ResponseEntity<?> getConsentStatus(@RequestParam String patientId, @RequestParam String doctorId) {
        Optional<ConsentLedger> ledgerOpt = consentLedgerRepository.findByPatientIdAndDoctorId(patientId, doctorId);

        if (ledgerOpt.isPresent()) {
            ConsentLedger ledger = ledgerOpt.get();
            return ResponseEntity.ok(new ConsentStatusResponse(
                    ledger.getPatientId(),
                    ledger.getDoctorId(),
                    ledger.getIsActive(),
                    ledger.getLastUpdated()
            ));
        } else {
            return ResponseEntity.ok(new ConsentStatusResponse(patientId, doctorId, false, null));
        }
    }
}
