package com.mednode.registry.config;

import com.mednode.registry.entity.PractitionerProfile;
import com.mednode.registry.entity.User;
import com.mednode.registry.repository.PractitionerProfileRepository;
import com.mednode.registry.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner initData(UserRepository userRepository,
                                       PractitionerProfileRepository profileRepository,
                                       PasswordEncoder passwordEncoder) {
        return args -> {
            String encodedPassword = passwordEncoder.encode("Password123!");

            // 1. Seed or Update Patient Persona: alice@mednode.com
            User patient = userRepository.findByEmail("alice@mednode.com")
                    .orElse(new User("alice@mednode.com", encodedPassword, "ROLE_PATIENT"));
            patient.setPasswordHash(encodedPassword);
            patient.setRole("ROLE_PATIENT");
            patient = userRepository.save(patient);

            // 2. Seed or Update Doctor Persona: dr.smith@mednode.com
            User doctor = userRepository.findByEmail("dr.smith@mednode.com")
                    .orElse(new User("dr.smith@mednode.com", encodedPassword, "ROLE_DOCTOR"));
            doctor.setPasswordHash(encodedPassword);
            doctor.setRole("ROLE_DOCTOR");
            doctor = userRepository.save(doctor);

            // 3. Seed Practitioner Profile for dr.smith@mednode.com by license number
            if (profileRepository.findByLicenseNumber("MD-998877").isEmpty()) {
                profileRepository.save(new PractitionerProfile(
                        doctor.getUserId(),
                        "Dr. John Smith",
                        "Cardiology",
                        "MD-998877"
                ));
            }
        };
    }
}
