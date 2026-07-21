package com.mednode.vault.controller;

import com.mednode.vault.dto.VaultRecordRequest;
import com.mednode.vault.dto.VaultRecordResponse;
import com.mednode.vault.service.VaultService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/vault")
public class VaultRecordController {

    private final VaultService vaultService;

    @Value("${mednode.vault.system-token:InternalNodeSystemTokenSecret789!}")
    private String expectedSystemToken;

    @Autowired
    public VaultRecordController(VaultService vaultService) {
        this.vaultService = vaultService;
    }

    @PostMapping("/records")
    public ResponseEntity<?> getEncryptedPatientRecord(
            @RequestHeader(value = "X-System-Proxy-Token", required = false) String systemTokenHeader,
            @RequestBody VaultRecordRequest request) {

        // 1. Validate Internal System Proxy Token
        if (systemTokenHeader == null || !systemTokenHeader.equals(expectedSystemToken)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized: Invalid or missing system proxy token"));
        }

        // 2. Validate Request Body
        if (request == null || request.getPatientId() == null || request.getPatientId().isBlank()
                || request.getDoctorPublicKey() == null || request.getDoctorPublicKey().isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Bad Request: patientId and doctorPublicKey are required"));
        }

        try {
            VaultRecordResponse response = vaultService.fetchAndEncryptRecord(
                    request.getPatientId(),
                    request.getDoctorPublicKey()
            );
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Encryption or Vault retrieval failed: " + e.getMessage()));
        }
    }
}
