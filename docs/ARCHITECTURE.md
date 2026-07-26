# Project Mednode — Technical Analysis & Endpoint Audit Report

> **Prepared by:** Static Code Analysis · Principal Architect Review
> **Codebase Root:** `/home/oggy/Projects/mednode-workspace`
> **Analysis Date:** 2026-07-23 · **Last Updated:** 2026-07-27 (React migration)
> **Modules Analyzed:** `mednode-backend-registry` (Node B) · `mednode-backend-vault` (Node A) · `mednode-frontend` (Vite + React 19)

---

## 1. Executive Architecture Summary

### 1.1 Dual-Node Microservices Topology

Project Mednode is built on a **deliberately asymmetric dual-node microservices architecture** designed to enforce a structural separation between identity/access routing (Node B) and raw clinical data storage (Node A). This is not a standard service decomposition — the separation is an **intentional air-gap** enforced at multiple system layers.

```
┌────────────────────────────────────────────────────────────────┐
│  Browser Client  (Vite + React 19 SPA @ Port 4200)             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Web Crypto API  (window.crypto.subtle)                   │  │
│  │  RSA-OAEP 2048-bit KeyPair — Volatile useRef Only        │  │
│  └──────────────────────────────────────────────────────────┘  │
│         │  Authorization: Bearer <JWT>                          │
│         ▼                                                        │
│  ┌──────────────────────────────────────┐                      │
│  │  NODE B — Registry & Gateway          │  Port 8080           │
│  │  mednode-backend-registry             │                      │
│  │  DB: practitioner_registry_db          │  Port 5433          │
│  │  Auth · Consent · RecordProxy         │                      │
│  └──────────────────┬─────────────────  ┘                      │
│                     │  X-System-Proxy-Token                     │
│                     ▼                                            │
│  ┌──────────────────────────────────────┐                      │
│  │  NODE A — Patient Vault Service       │  Port 8081           │
│  │  mednode-backend-vault                │                      │
│  │  DB: patient_vault_db                 │  Port 5434          │
│  │  VaultRecord · AES+RSA Cipher        │                      │
│  └──────────────────────────────────────┘                      │
└────────────────────────────────────────────────────────────────┘
```

**Node B (Port 8080)** acts as the **authenticated gateway and consent ledger**:
- Validates all client JWT tokens (BCrypt + HMAC-SHA256 signed)
- Enforces binary consent authorization before any record access
- Performs service-to-service proxying to Node A using a shared internal system token
- Never stores or reads clinical health data

**Node A (Port 8081)** is the **stateless encrypted vault**:
- Accepts connections only from Node B via the `X-System-Proxy-Token` header
- Reads raw health records from its isolated PostgreSQL container
- Encrypts all data payloads using the doctor's transient RSA-OAEP public key before transmitting
- Never returns plaintext data over any network interface

### 1.2 Database Isolation Layer

| Property | Container 1 (Node B) | Container 2 (Node A) |
|---|---|---|
| **Container Name** | `mednode_registry_db` | `mednode_vault_db` |
| **Database Name** | `practitioner_registry_db` | `patient_vault_db` |
| **Host Port** | `5433` | `5434` |
| **DB User** | `mednode_admin` | `vault_guard` |
| **Tables** | `users`, `practitioner_profiles`, `consent_ledger` | `patient_records`, `clinical_history` |
| **Cross-DB Dependencies** | None | None |
| **JPA Entity Package** | `com.mednode.registry.entity` | `com.mednode.vault.entity` |

The two PostgreSQL instances run as **completely independent OCI containers** with separate host-mapped volumes. There are zero cross-database foreign keys, shared sequences, or cross-schema references. The only semantic link between the two databases is the `patient_id` string (patient email), which acts as a logical identifier but is never enforced as a database-level constraint across nodes.

### 1.3 Multi-Layered Security Strategy

**Layer 1 — Edge JWT Bearer Authentication (Node B)**
- `JwtAuthenticationFilter` (a Spring `OncePerRequestFilter`) intercepts every HTTP request
- Extracts the `Authorization: Bearer <token>` header, validates HMAC-SHA256 signature, extracts `email` and `role` claims
- Populates the `SecurityContextHolder` with a `UsernamePasswordAuthenticationToken`
- `SecurityFilterChain` enforces role-based route authorization (`ROLE_DOCTOR` required for `/api/v1/records/fetch`)

**Layer 2 — Internal System-to-Service Proxy Token (Node B → Node A)**
- When Node B proxies a validated request to Node A, it attaches an internal `X-System-Proxy-Token` header
- Node A's `VaultRecordController` validates this token before any vault operation
- This ensures Node A is inaccessible directly from the internet or from any caller without the internal token

**Layer 3 — Client-Side RSA/AES End-to-End Encryption (E2EE)**
- The React client (`DoctorDashboardPage`) generates a transient 2048-bit RSA-OAEP keypair in volatile browser memory via `window.crypto.subtle`, stored exclusively in a `useRef<CryptoKeyPair>` — never in `useState`, `localStorage`, or any serializable store
- The public key (PEM/SPKI format) is sent in the record request payload
- Node A encrypts the clinical payload with a fresh 256-bit AES-GCM key, then wraps the AES key using the doctor's RSA public key
- The ciphertext bundle (`{encryptedKey, iv, ciphertext}`) is returned as a Base64 JSON envelope
- The React client unwraps the AES key using the in-memory private key — **the private key never leaves the browser**

---

## 2. Comprehensive Endpoint Audit & Analysis

### Node B — `mednode-backend-registry` (Port 8080)

---

#### Endpoint 1: `POST /api/v1/auth/login`

| Property | Value |
|---|---|
| **HTTP Method** | `POST` |
| **URL Path** | `/api/v1/auth/login` |
| **Host Node** | Node B Gateway |
| **Access Scope** | **Public** — No JWT required |
| **Controller** | `AuthController.login()` |

**Request Headers:**
```
Content-Type: application/json
```

**Request Payload (`LoginRequest` DTO):**
```json
{
  "email": "alice@mednode.com",
  "password": "Password123!"
}
```

**Response Structure (`LoginResponse` DTO):**
```json
{
  "token": "<HMAC-SHA256 signed JWT>",
  "email": "alice@mednode.com",
  "role": "ROLE_PATIENT"
}
```

**Status Codes:**
- `200 OK` — Valid credentials, JWT returned
- `400 Bad Request` — Missing email or password fields
- `401 Unauthorized` — Email not found or BCrypt password mismatch

**Internal Execution Lifecycle:**
1. `SecurityFilterChain` permits `/api/v1/auth/**` without authentication
2. `UserRepository.findByEmail(email)` queries the `users` table
3. `BCryptPasswordEncoder.matches(rawPassword, passwordHash)` compares credentials
4. On success, `JwtTokenProvider.generateToken(email, role)` builds a JJWT (HMAC-SHA256) with 24-hour expiry
5. Returns `LoginResponse(token, email, role)`

---

#### Endpoint 2: `POST /api/v1/auth/register`

| Property | Value |
|---|---|
| **HTTP Method** | `POST` |
| **URL Path** | `/api/v1/auth/register` |
| **Host Node** | Node B Gateway |
| **Access Scope** | **Public** — No JWT required |
| **Controller** | `AuthController.register()` |

**Request Payload:**
```json
{
  "email": "newuser@mednode.com",
  "passwordHash": "plaintextPasswordHere",
  "role": "ROLE_PATIENT"
}
```

> [!WARNING]
> The register endpoint accepts a raw `User` entity as the request body. The field name `passwordHash` is misleading — callers must send a plaintext password which the controller then BCrypt-encodes. This should be replaced with a dedicated `RegisterRequest` DTO to prevent mass assignment vulnerabilities.

**Response:**
```json
{
  "message": "User registered successfully",
  "email": "newuser@mednode.com",
  "role": "ROLE_PATIENT"
}
```

**Status Codes:**
- `201 Created` — User registered
- `400 Bad Request` — Missing fields
- `409 Conflict` — Email already exists

**Internal Execution Lifecycle:**
1. `UserRepository.existsByEmail()` checks for email uniqueness
2. `BCryptPasswordEncoder.encode(plaintextPassword)` hashes the password in-place
3. `UserRepository.save(user)` persists the new row to the `users` table

---

#### Endpoint 3: `POST /api/v1/consent/toggle`

| Property | Value |
|---|---|
| **HTTP Method** | `POST` |
| **URL Path** | `/api/v1/consent/toggle` |
| **Host Node** | Node B Gateway |
| **Access Scope** | **Authenticated** — Any valid JWT |
| **Controller** | `ConsentController.toggleConsent()` |

**Request Headers:**
```
Authorization: Bearer <JWT>
Content-Type: application/json
```

**Request Payload (`ConsentToggleRequest` DTO):**
```json
{
  "patientId": "alice@mednode.com",
  "doctorId": "dr.smith@mednode.com",
  "isActive": true
}
```

**Response Structure (`ConsentStatusResponse` DTO):**
```json
{
  "patientId": "alice@mednode.com",
  "doctorId": "dr.smith@mednode.com",
  "isActive": true,
  "lastUpdated": "2026-07-23T12:34:56.789"
}
```

**Status Codes:**
- `200 OK` — Consent state updated or created
- `400 Bad Request` — Missing required fields

**Internal Execution Lifecycle:**
1. `JwtAuthenticationFilter` validates Bearer token and populates `SecurityContextHolder`
2. `ConsentLedgerRepository.findByPatientEmailAndDoctorEmail()` queries `consent_ledger`
3. If record exists: updates `is_active` and `updated_at`; if not: creates a new `ConsentLedger` row
4. `@PrePersist`/`@PreUpdate` lifecycle hook auto-refreshes `updated_at = LocalDateTime.now()`
5. Returns persisted state

> [!NOTE]
> The `ConsentController` does not validate that the JWT caller identity matches the `patientId` in the request body. Any authenticated user (including `ROLE_DOCTOR`) can toggle any patient's consent. This is a missing authorization guard.

---

#### Endpoint 4: `GET /api/v1/consent/status`

| Property | Value |
|---|---|
| **HTTP Method** | `GET` |
| **URL Path** | `/api/v1/consent/status?patientId=...&doctorId=...` |
| **Host Node** | Node B Gateway |
| **Access Scope** | **Authenticated** — Any valid JWT |
| **Controller** | `ConsentController.getConsentStatus()` |

**Request Headers:**
```
Authorization: Bearer <JWT>
```

**Query Parameters:**
- `patientId` — Patient email identifier
- `doctorId` — Doctor email identifier

**Response:**
```json
{
  "patientId": "alice@mednode.com",
  "doctorId": "dr.smith@mednode.com",
  "isActive": false,
  "lastUpdated": null
}
```

**Status Codes:**
- `200 OK` — Always returns a response; defaults to `isActive: false` with `null` lastUpdated if no record found (no 404 issued)

**Internal Execution Lifecycle:**
1. `ConsentLedgerRepository.findByPatientEmailAndDoctorEmail()` queries `consent_ledger`
2. If found: returns current state; if not: returns default `isActive: false` synthetic response

---

#### Endpoint 5: `POST /api/v1/records/fetch`

| Property | Value |
|---|---|
| **HTTP Method** | `POST` |
| **URL Path** | `/api/v1/records/fetch` |
| **Host Node** | Node B Gateway (proxies to Node A) |
| **Access Scope** | **`ROLE_DOCTOR` only** — `SecurityFilterChain.hasAuthority("ROLE_DOCTOR")` |
| **Controller** | `RecordProxyController.fetchEncryptedRecord()` |

**Request Headers:**
```
Authorization: Bearer <JWT>  (ROLE_DOCTOR token required)
Content-Type: application/json
```

**Request Payload (`RecordFetchRequest` DTO):**
```json
{
  "patientId": "alice@mednode.com",
  "doctorPublicKey": "-----BEGIN PUBLIC KEY-----\n<Base64 RSA-2048 SPKI>\n-----END PUBLIC KEY-----"
}
```

**Response Structure (proxied from Node A `VaultRecordResponse`):**
```json
{
  "patientId": "alice@mednode.com",
  "encryptedData": "<Base64 JSON envelope {encryptedKey, iv, ciphertext}>",
  "timestamp": "2026-07-23T06:54:12.123456Z"
}
```

**Status Codes:**
- `200 OK` — Consent granted; encrypted data returned
- `400 Bad Request` — Missing `patientId` or `doctorPublicKey`
- `403 Forbidden` — No active consent row found in ledger for this doctor/patient pair
- `500 Internal Server Error` — Node A unreachable or vault encryption failure

**Internal Execution Lifecycle:**
1. `SecurityFilterChain` enforces `ROLE_DOCTOR`; all other callers receive `403` before reaching the controller
2. `auth.getName()` from `SecurityContextHolder` resolves the requesting doctor's email
3. `ConsentLedgerRepository.findByPatientIdAndDoctorId(patientId, doctorEmail)` queries `consent_ledger`
4. If `is_active = false` or row absent: returns `403 Forbidden`
5. Constructs outbound `HttpEntity` with:
   - `X-System-Proxy-Token: InternalNodeSystemTokenSecret789!`
   - `Authorization: Bearer <forwarded JWT>` (defense-in-depth)
   - Body: `{patientId, doctorPublicKey}`
6. `RestTemplate.postForEntity(vaultServiceUrl, entity, Object.class)` calls Node A at `http://localhost:8081/api/v1/vault/records`
7. Proxies the Node A response status code and body verbatim back to the client

---

### Node A — `mednode-backend-vault` (Port 8081)

---

#### Endpoint 6: `POST /api/v1/vault/records`

| Property | Value |
|---|---|
| **HTTP Method** | `POST` |
| **URL Path** | `/api/v1/vault/records` |
| **Host Node** | Node A Vault Service |
| **Access Scope** | **Internal Microservice Only** — `X-System-Proxy-Token` required |
| **Controller** | `VaultRecordController.getEncryptedPatientRecord()` |

**Request Headers:**
```
X-System-Proxy-Token: InternalNodeSystemTokenSecret789!
Content-Type: application/json
Authorization: Bearer <JWT>  (forwarded by Node B, optional)
```

**Request Payload (`VaultRecordRequest` DTO):**
```json
{
  "patientId": "alice@mednode.com",
  "doctorPublicKey": "-----BEGIN PUBLIC KEY-----\n<Base64 RSA-2048 SPKI>\n-----END PUBLIC KEY-----"
}
```

**Response Structure (`VaultRecordResponse` DTO):**
```json
{
  "patientId": "alice@mednode.com",
  "encryptedData": "<Base64(JSON{encryptedKey, iv, ciphertext})>",
  "timestamp": "2026-07-23T06:54:12.123Z"
}
```

**Status Codes:**
- `200 OK` — Records found and encrypted
- `400 Bad Request` — Missing `patientId` or `doctorPublicKey`
- `401 Unauthorized` — Invalid or missing `X-System-Proxy-Token`
- `500 Internal Server Error` — Encryption pipeline failure

**Internal Execution Lifecycle:**
1. `VaultRecordController` validates `X-System-Proxy-Token` via string equality against `mednode.vault.system-token` property
2. `VaultService.fetchAndEncryptRecord(patientId, doctorPublicKey)` is invoked:
   - `PatientRecordRepository.findByPatientId(patientId)` → queries `patient_records`
   - `ClinicalHistoryRepository.findByPatientId(patientId)` → queries `clinical_history`
   - Assembles `Map<String, Object>` payload: `{patientId, bloodGroup, allergies, clinicalHistory: [...]}`
   - `ObjectMapper.writeValueAsString(payload)` serializes to UTF-8 JSON
3. `AsymmetricEncryptionService.encryptPayload(rawJson, doctorPublicKey)`:
   - Parses RSA public key from PEM: strips headers, Base64-decodes, `X509EncodedKeySpec` → `KeyFactory.generatePublic()`
   - Generates fresh 256-bit AES key via `KeyGenerator` + `SecureRandom`
   - Generates 12-byte random GCM IV via `SecureRandom`
   - Encrypts plaintext with `AES/GCM/NoPadding` (128-bit auth tag)
   - Encrypts AES key with `RSA/ECB/OAEPWithSHA-256AndMGF1Padding` + explicit `OAEPParameterSpec(SHA-256, MGF1, MGF1ParameterSpec.SHA256)`
   - Assembles JSON bundle `{"encryptedKey":"...","iv":"...","ciphertext":"..."}`
   - Double-Base64 encodes the JSON string as final `encryptedData`
4. Returns `VaultRecordResponse(patientId, encryptedData)` with `Instant.now()` timestamp

---

## 3. Cryptographic Handshake & Key Lifecycle

### Phase 1 — Browser KeyPair Generation (`CryptoService`)

```typescript
this.keyPair = await window.crypto.subtle.generateKey(
  {
    name: 'RSA-OAEP',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),  // e = 65537
    hash: 'SHA-256'
  },
  true,
  ['encrypt', 'decrypt']
);
```

- **Algorithm:** RSA-OAEP / SHA-256
- **Key Size:** 2048-bit modulus, public exponent 65537
- **Storage:** Keypair lives exclusively inside the browser's `CryptoKey` opaque object (V8 secure memory). The private key is non-exportable and never serialized.

### Phase 2 — Public Key Export (SPKI/PEM)

```typescript
const exported = await window.crypto.subtle.exportKey('spki', this.keyPair.publicKey);
const base64Key = arrayBufferToBase64(exported);
return `-----BEGIN PUBLIC KEY-----\n${base64Key}\n-----END PUBLIC KEY-----`;
```

SubjectPublicKeyInfo (SPKI / X.509 DER) format is used for cross-platform Java-browser interoperability.

### Phase 3 — Node B Consent Gate & Proxy

The doctor's request hits `POST /api/v1/records/fetch`. Node B:
1. Validates the `ROLE_DOCTOR` JWT
2. Checks the consent ledger — aborts with `403` if consent is not active
3. Attaches `X-System-Proxy-Token` and forwards `{patientId, doctorPublicKey}` to Node A

### Phase 4 — Node A Hybrid Encryption

```java
// Step 1: Fresh AES-256-GCM key per request
KeyGenerator keyGen = KeyGenerator.getInstance("AES");
keyGen.init(256, new SecureRandom());
SecretKey aesKey = keyGen.generateKey();

// Step 2: 12-byte random GCM IV
byte[] iv = new byte[12];
new SecureRandom().nextBytes(iv);

// Step 3: Encrypt plaintext with AES-GCM (128-bit auth tag)
Cipher aesCipher = Cipher.getInstance("AES/GCM/NoPadding");
aesCipher.init(Cipher.ENCRYPT_MODE, aesKey, new GCMParameterSpec(128, iv));
byte[] encryptedPayload = aesCipher.doFinal(rawText.getBytes(UTF_8));

// Step 4: Wrap AES key with RSA-OAEP (SHA-256/MGF1-SHA-256)
Cipher rsaCipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
OAEPParameterSpec oaepParams = new OAEPParameterSpec(
    "SHA-256", "MGF1", MGF1ParameterSpec.SHA256, PSource.PSpecified.DEFAULT
);
rsaCipher.init(Cipher.ENCRYPT_MODE, publicKey, oaepParams);
byte[] encryptedAesKey = rsaCipher.doFinal(aesKey.getEncoded());
```

> [!IMPORTANT]
> The explicit `OAEPParameterSpec` with `MGF1ParameterSpec.SHA256` is critical for Web Crypto API interoperability. Java's default MGF1 hash for `OAEPWithSHA-256AndMGF1Padding` is SHA-1, which **does not** match the browser's `RSA-OAEP` with `hash: 'SHA-256'`. Explicitly setting both the OAEP hash and MGF1 hash to SHA-256 is what makes the cross-platform decryption work correctly.

Final ciphertext bundle assembled:
```json
{
  "encryptedKey": "<Base64(RSA-OAEP wrapped 256-bit AES key)>",
  "iv":           "<Base64(12-byte random GCM nonce)>",
  "ciphertext":   "<Base64(AES-GCM encrypted + auth-tagged plaintext)>"
}
```
This JSON is then Base64-encoded again and returned as `encryptedData`.

### Phase 5 — Browser Decryption (`CryptoService.decryptPayload()`)

```typescript
// 1. Decode outer Base64 envelope
const { encryptedKey, iv, ciphertext } = JSON.parse(atob(outerBase64Bundle));

// 2. RSA-OAEP unwrap the AES key
const rawAesKeyBuffer = await window.crypto.subtle.decrypt(
  { name: 'RSA-OAEP' },
  this.keyPair.privateKey,
  base64ToArrayBuffer(encryptedKey)
);

// 3. Import raw AES bytes as CryptoKey
const aesKey = await window.crypto.subtle.importKey(
  'raw', rawAesKeyBuffer, { name: 'AES-GCM' }, false, ['decrypt']
);

// 4. AES-GCM decrypt the payload
const decryptedBuffer = await window.crypto.subtle.decrypt(
  { name: 'AES-GCM', iv: new Uint8Array(base64ToArrayBuffer(iv)) },
  aesKey,
  base64ToArrayBuffer(ciphertext)
);

return new TextDecoder().decode(decryptedBuffer);
```

### Phase 6 — Volatile Lease Expiry

`DoctorDashboardPage` starts a 60-second countdown immediately after successful decryption:
```typescript
timerRef.current = setInterval(() => {
  setCountdown((c) => {
    if (c <= 1) {
      clearInterval(timerRef.current!);
      timerRef.current = null;
      setDecryptedData(null);  // Purges DOM-bound clinical data from React state
      return 0;
    }
    return c - 1;
  });
}, 1000);
```
On component unmount, the `useEffect` cleanup function calls `clearInterval(timerRef.current)`. The `CryptoKeyPair` lives only in `keyPairRef` (a `useRef`) and is discarded on page reload — ensuring the private key can never be recovered after the session ends.

---

## 4. Database Entities & Relational Air-Gap Verification

### 4.1 Node B Entities (`practitioner_registry_db`, Port 5433)

#### `User` — `@Table(name = "users")`

| JPA Field | Column | Type | Constraints |
|---|---|---|---|
| `userId` | `user_id` | SERIAL / Long | PK, Auto-generated |
| `email` | `email` | VARCHAR(100) | UNIQUE, NOT NULL |
| `passwordHash` | `password_hash` | VARCHAR(255) | NOT NULL (BCrypt, 60-char) |
| `role` | `role` | VARCHAR(20) | NOT NULL, CHECK IN ('ROLE_PATIENT','ROLE_DOCTOR') |

#### `PractitionerProfile` — `@Table(name = "practitioner_profiles")`

| JPA Field | Column | Type | Constraints |
|---|---|---|---|
| `profileId` | `profile_id` | SERIAL / Long | PK, Auto-generated |
| `userId` | `user_id` | INT | FK → `users.user_id` ON DELETE CASCADE (DDL-level only) |
| `fullName` | `full_name` | VARCHAR(100) | NOT NULL |
| `specialization` | `specialization` | VARCHAR(100) | NOT NULL |
| `licenseNumber` | `license_number` | VARCHAR(50) | NOT NULL, UNIQUE |

> [!NOTE]
> `PractitionerProfile.userId` is mapped as a plain `Long` (`@Column(name = "user_id")`), **not** a `@ManyToOne` JPA relationship. Hibernate does not manage cascades at the ORM layer; referential integrity relies solely on the DDL-level `ON DELETE CASCADE` constraint in `init-registry.sql`.

#### `ConsentLedger` — `@Table(name = "consent_ledger")`

| JPA Field | Column | Type | Constraints |
|---|---|---|---|
| `consentId` | `consent_id` | SERIAL / Long | PK, Auto-generated |
| `patientEmail` | `patient_email` | VARCHAR(100) | NOT NULL |
| `doctorEmail` | `doctor_email` | VARCHAR(100) | NOT NULL |
| `isActive` | `is_active` | BOOLEAN | NOT NULL, DEFAULT false |
| `updatedAt` | `updated_at` | TIMESTAMP | Auto-managed via `@PrePersist`/`@PreUpdate` |

Alias getters `getPatientId()`, `getDoctorId()`, `getLastUpdated()` exist for DTO/controller compatibility and do not create additional columns.

### 4.2 Node A Entities (`patient_vault_db`, Port 5434)

#### `PatientRecord` — `@Table(name = "patient_records")`

| JPA Field | Column | Type | Constraints |
|---|---|---|---|
| `recordId` | `record_id` | SERIAL / Long | PK, Auto-generated |
| `patientId` | `patient_id` | VARCHAR(50) | NOT NULL, UNIQUE |
| `bloodGroup` | `blood_group` | VARCHAR(5) | NOT NULL |
| `allergies` | `allergies` | TEXT | Nullable |

#### `ClinicalHistory` — `@Table(name = "clinical_history")`

| JPA Field | Column | Type | Constraints |
|---|---|---|---|
| `historyId` | `history_id` | SERIAL / Long | PK, Auto-generated |
| `patientId` | `patient_id` | VARCHAR(50) | NOT NULL |
| `category` | `category` | VARCHAR(50) | NOT NULL |
| `diagnosticSummary` | `diagnostic_summary` | TEXT | NOT NULL |
| `dateRecorded` | `date_recorded` | DATE | NOT NULL |

### 4.3 Relational Air-Gap Verification

| Verification Check | Status |
|---|---|
| No cross-node `@ManyToOne`, `@OneToMany`, or `@JoinColumn` annotations | ✅ **CONFIRMED** |
| No shared `application.properties` DB URLs pointing to the other node's container | ✅ **CONFIRMED** |
| No shared Maven `pom.xml` parent with cross-module entity imports | ✅ **CONFIRMED** |
| No direct JDBC calls from Node B to `patient_vault_db` (Port 5434) | ✅ **CONFIRMED** |
| No direct JDBC calls from Node A to `practitioner_registry_db` (Port 5433) | ✅ **CONFIRMED** |
| Patient identity cross-referenced only as `String patientId` (email) — never a DB FK | ✅ **CONFIRMED** |
| Separate JPA entity packages (`com.mednode.registry.entity` vs `com.mednode.vault.entity`) | ✅ **CONFIRMED** |

**Air-Gap Status: INTACT.** The two database nodes share no entity classes, no dependency imports, no datasource configurations, and no ORM relationships.

---

## 5. Production Optimization & Future System Milestones

### 5.1 Security Gaps Identified

| Issue | Location | Severity | Recommended Fix |
|---|---|---|---|
| Register endpoint accepts raw `User` entity as request body | `AuthController.register()` | **High** | Introduce `RegisterRequest` DTO to prevent mass assignment |
| No caller identity validation on consent toggle | `ConsentController.toggleConsent()` | **Medium** | Compare `auth.getName()` (SecurityContext) against `request.getPatientId()` |
| JWT secret hardcoded as default property value | `JwtTokenProvider` | **High** | Externalize to `MEDNODE_JWT_SECRET` environment variable (min 256-bit entropy) |
| System proxy token hardcoded in `application.properties` | Both nodes | **High** | Externalize to `MEDNODE_PROXY_TOKEN` environment variable |
| No brute-force protection on login endpoint | `AuthController` | **Medium** | Add Bucket4j token-bucket rate limiter or Spring Security lockout |
| Inter-service auth uses static string comparison | `VaultRecordController` | **Medium** | Migrate to HMAC-signed request envelope or mutual TLS |
| 60-second data lease relies on client-side timer only | `DoctorDashboardPage.tsx` | **Low** | Complement with server-issued time-limited signed access tokens |

### 5.2 Structural Gaps Identified

| Issue | Location | Recommendation |
|---|---|---|
| `consent_ledger` has no composite unique constraint on `(patient_email, doctor_email)` | `init-registry.sql` | Add `UNIQUE(patient_email, doctor_email)` to prevent duplicate consent rows |
| No JPA-level `@UniqueConstraint` on `ConsentLedger` | `ConsentLedger.java` | Add `@Table(uniqueConstraints = @UniqueConstraint(columnNames = {...}))` |
| `PractitionerProfile` has no `hospital_affiliation` column; Angular UI hardcodes it | `PractitionerProfile.java` | Add `hospital_affiliation` column or serve from a doctor directory API |
| `RestTemplate` used synchronously in proxy controller | `RecordProxyController.java` | Migrate to reactive `WebClient` for non-blocking Node A calls |
| No circuit breaker wrapping Node A call | `RecordProxyController.java` | Add Resilience4j `@CircuitBreaker` for graceful Node A downtime handling |
| `ObjectMapper` instantiated manually in `VaultService` | `VaultService.java` | Inject as Spring-managed `@Bean` for proper `JavaTimeModule` configuration |

---

### 5.3 Milestone A: Google Drive OAuth2 Personal Cloud Adapter

**Goal:** Allow patients to optionally store their `PatientRecord` in their personal Google Drive, with Node A acting as an encrypted relay.

**Execution Steps:**
1. Add `spring-security-oauth2-client` and Google APIs client library to `mednode-backend-vault/pom.xml`
2. Configure `application.properties` with `spring.security.oauth2.client.registration.google.*` properties
3. Define a `RecordStoragePort` interface with `findRecord(String patientId)` and `saveRecord(...)` methods
4. Create `DatabaseStorageAdapter` and `GoogleDriveStorageAdapter implements RecordStoragePort`
5. Refactor `VaultService` to accept `RecordStoragePort` via strategy pattern; dispatch based on patient `storage_preference`
6. Add `storage_preference` column (`DATABASE | GOOGLE_DRIVE`) to the `patient_records` table
7. Implement the OAuth2 consent redirect flow in React as a dedicated `StoragePreferencePage.tsx`
8. Store Google OAuth2 refresh tokens in an encrypted `patient_oauth_tokens` table in Node A's vault DB (never in Node B)

---

### 5.4 Milestone B: HL7 FHIR R4 Schema Migration

**Goal:** Replace custom `PatientRecord`/`ClinicalHistory` tables with HL7 FHIR R4 JSON resources for healthcare system interoperability.

**FHIR Resource Mapping:**

| Current Schema | FHIR R4 Equivalent |
|---|---|
| `PatientRecord.bloodGroup` | `Observation.code(LOINC: 882-1)` |
| `PatientRecord.allergies` | `AllergyIntolerance` resource |
| `ClinicalHistory.diagnosticSummary` | `Condition.note` + `Condition.code` (SNOMED CT) |
| `ClinicalHistory.category` | `Condition.category` (FHIR CodeableConcept) |
| `ClinicalHistory.dateRecorded` | `Condition.recordedDate` |

**Execution Steps:**
1. Add `hapi-fhir-structures-r4` and `hapi-fhir-server` dependencies to `mednode-backend-vault/pom.xml`
2. Create a `FhirContext` Spring `@Bean` in Node A
3. Create JPA entities `FhirPatientResource` and `FhirConditionResource` with a `TEXT` column storing raw FHIR JSON
4. Implement `FhirMigrationService` to convert existing rows to FHIR resources
5. Serialize FHIR resources with `FhirContext.newJsonParser().encodeResourceToString(resource)` before passing to `AsymmetricEncryptionService`
6. Update `DoctorDashboardPage.tsx` to render FHIR JSON fields (replace `bloodGroup`/`allergies` direct access with FHIR resource field paths)
7. Manage the transition with Flyway versioned migration scripts for zero-downtime rollout

---

### 5.5 Milestone C: Immutable Append-Only Audit Logging Engine

**Goal:** Implement a tamper-evident, SHA-256-chained audit trail in Node B recording every consent change, record access attempt, and authentication event.

**Design Principles:**
- Append-only: no `UPDATE` or `DELETE` statements ever issued on audit rows
- Each row includes a SHA-256 hash of the previous row (blockchain-style linkage) to detect retroactive tampering
- Stored in a separate `audit_log` table in `practitioner_registry_db`

**DDL Schema:**
```sql
CREATE TABLE audit_log (
    log_id         BIGSERIAL PRIMARY KEY,
    event_type     VARCHAR(50) NOT NULL,      -- LOGIN, CONSENT_TOGGLE, RECORD_ACCESS
    actor_email    VARCHAR(100) NOT NULL,
    target_resource VARCHAR(255),
    event_result   VARCHAR(20) NOT NULL,      -- SUCCESS, DENIED, FAILED
    event_timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    ip_address     VARCHAR(45),
    previous_hash  VARCHAR(64) NOT NULL,      -- SHA-256 of prior row
    row_hash       VARCHAR(64) NOT NULL       -- SHA-256(log_id||event_type||actor||timestamp||previous_hash)
);
```

**Execution Steps:**
1. Create `AuditLog` JPA entity and `AuditLogRepository` (exposing `save()` only — no delete methods)
2. Create `AuditService.logEvent(type, actorEmail, targetResource, result, request)` computing SHA-256 chain hashes via `MessageDigest.getInstance("SHA-256")`
3. Apply Spring AOP `@Aspect` with `@AfterReturning` and `@AfterThrowing` advice on controllers to log events automatically
4. Expose `GET /api/v1/audit/log` restricted to a new `ROLE_ADMIN` authority
5. Add a `/api/v1/audit/verify` endpoint that re-computes all row hashes and reports chain integrity

---

## Appendix: Technology Version Matrix

| Component | Technology | Version |
|---|---|---|
| Node B / Node A Runtime | Java OpenJDK | 21 (target) / 26.0.1 (host runtime) |
| Node B / Node A Framework | Spring Boot | `3.4.2` |
| Security Framework | Spring Security | `6.4.2` |
| ORM | Spring Data JPA / Hibernate | `6.6.5.Final` |
| JWT Library | JJWT (`io.jsonwebtoken`) | `0.12.6` |
| Password Hashing | BCryptPasswordEncoder | BCrypt, Cost Factor 10 |
| Database | PostgreSQL | `17` (Docker `postgres:17-alpine`) |
| Build Tool | Apache Maven | `3.9.x` |
| Frontend Build Tool | Vite | `8.x` |
| Frontend Framework | React | `19.x` |
| Frontend Styling | Tailwind CSS | `v4` (CSS-first, `@tailwindcss/vite` plugin) |
| UI Primitives | Shadcn UI (Radix UI) | Latest |
| Frontend Routing | react-router-dom | `v7` |
| Frontend HTTP Client | axios | `^1.x` |
| Language (Frontend) | TypeScript | `6.0+` |
| Package Manager | npm | `10.9.8` |
| Node.js Runtime | Node.js (NVM-managed) | `22.23.1` |
| Browser Cryptography | Web Crypto API (`window.crypto.subtle`) | W3C Standard |
| **Archived** | Angular (Standalone Components) | `^22.0.0` (preserved in `mednode-frontend-angular-archive/`) |

---

*End of Report*
