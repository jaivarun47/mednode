package com.mednode.registry.controller;

import com.mednode.registry.dto.RecordFetchRequest;
import com.mednode.registry.entity.ConsentLedger;
import com.mednode.registry.repository.ConsentLedgerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1/records")
public class RecordProxyController {

    private final ConsentLedgerRepository consentLedgerRepository;
    private final RestTemplate restTemplate;

    @Value("${mednode.vault.service-url:http://localhost:8081/api/v1/vault/records}")
    private String vaultServiceUrl;

    @Value("${mednode.system.proxy-token:InternalNodeSystemTokenSecret789!}")
    private String systemProxyToken;

    @Autowired
    public RecordProxyController(ConsentLedgerRepository consentLedgerRepository, RestTemplate restTemplate) {
        this.consentLedgerRepository = consentLedgerRepository;
        this.restTemplate = restTemplate;
    }

    @PostMapping("/fetch")
    public ResponseEntity<?> fetchEncryptedRecord(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody RecordFetchRequest request) {

        if (request == null || request.getPatientId() == null || request.getDoctorPublicKey() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "patientId and doctorPublicKey are required"));
        }

        // 1. Identify Requesting Doctor from Security Context
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String doctorId = (auth != null && auth.getName() != null) ? auth.getName() : "dr.smith@mednode.com";

        // 2. Check Consent Ledger
        Optional<ConsentLedger> ledgerOpt = consentLedgerRepository.findByPatientIdAndDoctorId(
                request.getPatientId(), doctorId);

        if (ledgerOpt.isEmpty() || Boolean.FALSE.equals(ledgerOpt.get().getIsActive())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Patient has not granted consent"));
        }

        // 3. Proxy Request to Node A (Stateless Vault Service)
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-System-Proxy-Token", systemProxyToken);

            if (authHeader != null && !authHeader.isBlank()) {
                headers.set("Authorization", authHeader);
            }

            Map<String, String> vaultRequestBody = Map.of(
                    "patientId", request.getPatientId(),
                    "doctorPublicKey", request.getDoctorPublicKey()
            );

            HttpEntity<Map<String, String>> entity = new HttpEntity<>(vaultRequestBody, headers);

            ResponseEntity<Object> vaultResponse = restTemplate.postForEntity(
                    vaultServiceUrl, entity, Object.class);

            return ResponseEntity.status(vaultResponse.getStatusCode()).body(vaultResponse.getBody());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to connect to Vault microservice: " + e.getMessage()));
        }
    }
}
