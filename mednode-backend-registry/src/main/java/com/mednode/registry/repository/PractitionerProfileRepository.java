package com.mednode.registry.repository;

import com.mednode.registry.entity.PractitionerProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PractitionerProfileRepository extends JpaRepository<PractitionerProfile, Long> {
    Optional<PractitionerProfile> findByUserId(Long userId);
    Optional<PractitionerProfile> findByLicenseNumber(String licenseNumber);
}
