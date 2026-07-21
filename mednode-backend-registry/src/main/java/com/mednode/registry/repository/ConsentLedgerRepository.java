package com.mednode.registry.repository;

import com.mednode.registry.entity.ConsentLedger;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ConsentLedgerRepository extends JpaRepository<ConsentLedger, Long> {
    Optional<ConsentLedger> findByPatientEmailAndDoctorEmail(String patientEmail, String doctorEmail);

    default Optional<ConsentLedger> findByPatientIdAndDoctorId(String patientId, String doctorId) {
        return findByPatientEmailAndDoctorEmail(patientId, doctorId);
    }
}
