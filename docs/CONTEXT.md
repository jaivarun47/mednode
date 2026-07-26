# Project Mednode — Technical Context & Agent Rules

## Core Architecture & Boundaries
- **Dual-Node Asymmetric Air-Gap**: Node B (Gateway @ 8080) handles Identity, Auth & Consent. Node A (Vault @ 8081) handles Clinical Health Data. Services are strictly air-gapped.
- **Database Isolation**: PostgreSQL DB 1 (`practitioner_registry_db` @ 5433) & DB 2 (`patient_vault_db` @ 5434) run in separate OCI containers.
- **Zero Shared Infrastructure**: NO cross-database foreign keys, NO cross-module JPA annotations (`@ManyToOne`), NO shared JDBC datasources, and NO shared build entity dependencies.
- **Logical Patient Identifier**: Patients are cross-referenced across nodes ONLY via email string (`patientId`), never enforced via database constraints.
- **Stateless Zero-Knowledge Transit**: Node B proxies requests to Node A without ever decrypting, inspecting, or storing clinical record payloads.

## Security & Technical Constraints
- **Tech Stack**: Java 21/26 (Spring Boot 3.4.2, Spring Security 6.4.2, Spring Data JPA/Hibernate 6.6.5), PostgreSQL 17, **Vite 6 + React 19 + TypeScript 6.0 + Tailwind CSS v4 + Shadcn UI**, Node 22.
- **Frontend Dev Port**: Vite dev server runs on **Port 4200** (`server: { port: 4200 }`) to align with Node B's Spring Security CORS whitelist (`http://localhost:4200`). Do NOT change this without also updating `SecurityConfig.java`.
- **Frontend HTTP Client**: `axios` instance (`src/api/axiosClient.ts`) with a request interceptor attaches `Authorization: Bearer <JWT>` from `sessionStorage` to all requests targeting `http://localhost:8080` ONLY.
- **Edge Authentication**: Edge endpoints require `Authorization: Bearer <JWT>` signed via HMAC-SHA256 (24-hour expiration).
- **Inter-Service Proxy Authentication**: Node B → Node A calls MUST attach header `X-System-Proxy-Token: InternalNodeSystemTokenSecret789!`. Node A `/api/v1/vault/**` permits traffic ONLY with valid proxy token.
- **Cryptographic Invariant — Key Gen**: `cryptoService.ts` generates 2048-bit RSA-OAEP KeyPair (`hash: SHA-256`, `e = 65537`) via `window.crypto.subtle`. Private key NEVER leaves browser memory — stored ONLY in `useRef<CryptoKeyPair>` inside `DoctorDashboardPage`, never in `useState`, `localStorage`, `sessionStorage`, or any serializable state store.
- **Cryptographic Invariant — Hybrid Cipher**: Node A (`AsymmetricEncryptionService`) encrypts raw JSON with fresh 256-bit AES-GCM (12-byte IV, 128-bit auth tag) and wraps AES key with RSA-OAEP (`RSA/ECB/OAEPWithSHA-256AndMGF1Padding`).
- **Critical Cross-Platform Padding Requirement**: Java Cipher MUST explicitly set `OAEPParameterSpec` to `SHA-256` and MGF1 hash to `MGF1ParameterSpec.SHA256` (Java default is MGF1-SHA1, which breaks Web Crypto API compatibility).
- **Volatile DOM Lease**: Decrypted clinical data is displayed for 60 seconds then purged from React state via `setDecryptedData(null)` inside a `setInterval` stored in `useRef`. Cleanup runs on `useEffect` unmount.
- **Routing Guards**: React Router v7 `<ProtectedRoute>` checks `isLoggedIn()` and `getUserRole()` before allowing access to role-specific routes. Unauthenticated requests redirect to `/login`.

## Module & File Map

### Node B Gateway (`mednode-backend-registry`)
- Entities: `User`, `PractitionerProfile`, `ConsentLedger` — `com.mednode.registry.entity`
- Controllers: `AuthController` (`/api/v1/auth`), `ConsentController` (`/api/v1/consent`), `RecordProxyController` (`/api/v1/records`)
- Security: `SecurityConfig`, `JwtAuthenticationFilter`, `JwtTokenProvider` — `com.mednode.registry.security` & `config`

### Node A Vault (`mednode-backend-vault`)
- Entities: `PatientRecord`, `ClinicalHistory` — `com.mednode.vault.entity`
- Controllers: `VaultRecordController` (`/api/v1/vault`)
- Services: `VaultService`, `AsymmetricEncryptionService` — `com.mednode.vault.service`
- Security: `SecurityConfig` — `com.mednode.vault.config`

### React Frontend (`mednode-frontend`) — Vite 6, React 19, Tailwind CSS v4, Port 4200
```
mednode-frontend/
├── src/
│   ├── api/
│   │   └── axiosClient.ts         # Axios interceptor: injects Bearer JWT from sessionStorage
│   ├── services/
│   │   ├── authService.ts         # Auth state & sessionStorage token management
│   │   └── cryptoService.ts       # W3C Web Crypto API RSA-OAEP / AES-256-GCM engine
│   ├── components/
│   │   ├── Navbar.tsx             # Sticky nav: brand + conditional logout
│   │   └── ProtectedRoute.tsx     # React Router v7 role guard (redirects to /login)
│   ├── pages/
│   │   ├── LoginPage.tsx          # Persona selector & auth form (offline fallback included)
│   │   ├── PatientDashboardPage.tsx  # Consent Directory — optimistic toggle, immutable state
│   │   └── DoctorDashboardPage.tsx   # E2EE record fetcher — volatile useRef keypair, 60s lease
│   ├── App.tsx                    # React Router v7 routes + Navbar layout shell
│   ├── main.tsx                   # Entrypoint: <BrowserRouter> wrapping <App>
│   └── index.css                  # Tailwind v4 @import + dark cyber-vault CSS token system
├── vite.config.ts                 # @tailwindcss/vite plugin, server.port = 4200
└── package.json
```
- **Archive**: Original Angular 22 app preserved at `mednode-frontend-angular-archive/` for reference.
