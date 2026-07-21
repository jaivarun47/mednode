-- PostgreSQL Schema & Seed Script for practitioner_registry_db (Node B Container 1)

CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ROLE_PATIENT', 'ROLE_DOCTOR'))
);

CREATE TABLE IF NOT EXISTS practitioner_profiles (
    profile_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    license_number VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS consent_ledger (
    consent_id SERIAL PRIMARY KEY,
    patient_email VARCHAR(100) NOT NULL,
    doctor_email VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT FALSE NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed Data
INSERT INTO users (email, password_hash, role)
VALUES 
    ('alice@mednode.com', '$2a$10$7R.x35s.iSgq2bOTo2.HxuOnC682kCj9S25/sZtOQG/k.mB77M.6C', 'ROLE_PATIENT'),
    ('dr.smith@mednode.com', '$2a$10$7R.x35s.iSgq2bOTo2.HxuOnC682kCj9S25/sZtOQG/k.mB77M.6C', 'ROLE_DOCTOR')
ON CONFLICT (email) DO UPDATE SET password_hash = '$2a$10$7R.x35s.iSgq2bOTo2.HxuOnC682kCj9S25/sZtOQG/k.mB77M.6C';

INSERT INTO practitioner_profiles (user_id, full_name, specialization, license_number)
SELECT user_id, 'Dr. John Smith', 'Cardiology', 'MD-998877'
FROM users WHERE email = 'dr.smith@mednode.com'
ON CONFLICT (license_number) DO NOTHING;

INSERT INTO consent_ledger (patient_email, doctor_email, is_active, updated_at)
VALUES ('alice@mednode.com', 'dr.smith@mednode.com', TRUE, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
