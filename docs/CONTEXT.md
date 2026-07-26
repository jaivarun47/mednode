# Project Mednode — Technical Context & Agent Rules

## Core Architecture & Boundaries
- **Dual-Node Asymmetric Air-Gap**: Node B (Gateway @ 8080) handles Identity, Auth & Consent. Node A (Vault @ 8081) handles Clinical Health Data. Services are strictly air-gapped.
- **Database Isolation**: PostgreSQL DB 1 (`practitioner_registry_db` @ 5433) & DB 2 (`patient_vault_db` @ 5434) run in separate OCI containers.
- **Zero Shared Infrastructure**: NO cross-database foreign keys, NO cross-module JPA annotations (`@ManyToOne`), NO shared JDBC datasources, and NO shared build entity dependencies.
- **Logical Patient Identifier**: Patients are cross-referenced across nodes ONLY via email string (`patientId`), never enforced via database constraints.
- **Stateless Zero-Knowledge Transit**: Node B proxies requests to Node A without ever decrypting, inspecting, or storing clinical record payloads.

## Security & Technical Constraints
- **Tech Stack**: Java 21/26 (Spring Boot 3.4.2, Spring Security 6.4.2, Spring Data JPA/Hibernate 6.6.5), PostgreSQL 17, Angular 22 (Standalone Components), TypeScript 6.0, Node 22.
- **Edge Authentication**: Edge endpoints require `Authorization: Bearer <JWT>` signed via HMAC-SHA256 (24-hour expiration).
- **Inter-Service Proxy Authentication**: Node B → Node A calls MUST attach header `X-System-Proxy-Token: InternalNodeSystemTokenSecret789!`. Node A `/api/v1/vault/**` permits traffic ONLY with valid proxy token.
- **Cryptographic Invariant — Key Gen**: Browser client (`CryptoService`) generates 2048-bit RSA-OAEP KeyPair (`hash: SHA-256`, `e = 65537`) in volatile DOM memory. Private key NEVER leaves browser memory.
- **Cryptographic Invariant — Hybrid Cipher**: Node A (`AsymmetricEncryptionService`) encrypts raw JSON with fresh 256-bit AES-GCM (12-byte IV, 128-bit auth tag) and wraps AES key with RSA-OAEP (`RSA/ECB/OAEPWithSHA-256AndMGF1Padding`).
- **Critical Cross-Platform Padding Requirement**: Java Cipher MUST explicitly set `OAEPParameterSpec` to `SHA-256` and MGF1 hash to `MGF1ParameterSpec.SHA256` (Java default is MGF1-SHA1, which breaks Web Crypto API compatibility).
- **Volatile DOM Lease**: Decrypted clinical data in Angular UI expires and purges from DOM state after 60 seconds.

## Module & File Map
- **Node B Gateway (`mednode-backend-registry`)**:
  - Entities: `User`, `PractitionerProfile`, `ConsentLedger` in `com.mednode.registry.entity`
  - Controllers: `AuthController` (`/api/v1/auth`), `ConsentController` (`/api/v1/consent`), `RecordProxyController` (`/api/v1/records`)
  - Security: `SecurityConfig`, `JwtAuthenticationFilter`, `JwtTokenProvider` in `com.mednode.registry.security` & `config`
- **Node A Vault (`mednode-backend-vault`)**:
  - Entities: `PatientRecord`, `ClinicalHistory` in `com.mednode.vault.entity`
  - Controllers: `VaultRecordController` (`/api/v1/vault`)
  - Services: `VaultService`, `AsymmetricEncryptionService` in `com.mednode.vault.service`
  - Security: `SecurityConfig` in `com.mednode.vault.config`
- **Angular Frontend (`mednode-frontend`)**:
  - E2EE Engine: `CryptoService` in `app/services/crypto.service.ts`
  - Auth & HTTP Interceptor: `AuthService`, `authInterceptor` in `app/services` & `app/interceptors`
  - UI Views: `LoginComponent`, `PatientDashboardComponent`, `DoctorDashboardComponent` in `app/components`
