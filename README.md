### 📌 MedNode – Privacy-by-Design Microservices Health Registry
#### 🚀 Overview
MedNode is a secure, decentralized-ready microservices architecture designed to isolate user authentication details from patient medical records. Built with a **Privacy-by-Design** philosophy, it enforces physical data boundaries to guarantee user data control, security, and HIPAA/GDPR alignment.

#### ✨ Features
##### 🔹 Core Functionality
* 📂 **Unified API Gateway** – Single-entry reverse proxy routing client requests
* 🗄️ **Physical Data Isolation** – Completely separate credentials and medical history databases
* 🔑 **Token-Based Authorization** – Cryptographically secure resource protection

##### 🔹 Isolated Identity Management
* Runs on a dedicated port (`8081`) with a isolated credentials database (`port 5432`)
* Handles authentication, user registration, and role assignment
* Issues cryptographically signed JSON Web Tokens (JWT) for secure session state

##### 🔹 Medical Record Vault
* Runs on a dedicated port (`8082`) with an isolated records database (`port 5433`)
* Acts as an OAuth2 Resource Server that validates JWT signatures via JWKS endpoints
* Implements Role-Based Access Control (RBAC) ensuring only authorized clinicians can read medical files
* Stores medical metadata anonymously, linking it to the identity database via pseudonymous UUIDs only

##### 🔹 API Gateway Integration
* Built using Spring Cloud Gateway to provide a unified entrance port (`8080`)
* Prevents cross-origin conflicts and handles path-based routing (`/auth/**` vs `/api/records/**`)
* Actuator integration for real-time microservice health monitoring

---

#### 🧠 Architecture
The project follows a decoupled, microservices-oriented structure:

```text
MedNode/
  ├── backend/
  │     ├── MedNode_API_Gateway/        # Spring Cloud Gateway routing & health endpoints
  │     ├── MedNode_Identity_Service/   # OAuth2 Authentication Server & credentials store
  │     └── MedNode_Record_Service/     # Secure Resource Server managing medical files
  └── docker/
        └── docker-compose.yml          # Isolated PostgreSQL database configurations
```

---

#### ⚙️ Tech Stack
* **Languages & Core Frameworks**: Java 21, Spring Boot 4.0.6, Spring Cloud Gateway
* **Security & Auth**: Spring Security, OAuth2 Resource Server, JWT (JSON Web Tokens)
* **Database & ORM**: PostgreSQL (Multi-instance physical separation), Spring Data JPA, Hibernate
* **Containerization**: Docker, Docker Compose
* **Build Tool**: Maven

---

#### 🛠️ Installation
1. **Clone the repository**:
   ```bash
   git clone https://github.com/jaivarun47/mednode.git
   cd mednode
   ```
2. **Start the database containers**:
   ```bash
   cd docker
   docker-compose up -d
   ```
3. **Build the microservices**:
   ```bash
   cd ../backend
   mvn clean install
   ```
4. **Run the applications**:
   Start the services in the following order:
   * Identity Service (`port 8081`)
   * Record Service (`port 8082`)
   * API Gateway (`port 8080`)

---

#### ⚡ Usage
1. Open your API client (e.g., Postman or Curl) and point to the API Gateway at `http://localhost:8080`.
2. Authenticate at `/auth/login` to obtain your secure JWT access token.
3. Access medical records by sending the JWT token as a Bearer Token to the record endpoint:
   ```http
   GET /api/records/patient/{id}
   Authorization: Bearer <your_jwt_token>
   ```

---

#### 🔐 Security Notes
* **Physical DB Separation**: Even if one database is compromised, an attacker cannot associate credentials with patient medical files.
* **No PII Leakage**: The medical record database does not store names, emails, or phone numbers. It only stores record identifiers.

---

#### 🚧 Future Improvements
* **End-to-End Encryption (E2EE)**: Payload-level encryption using client keys, keeping the data unreadable to the host.
* **SMART on FHIR Integration**: Making APIs compliant with HL7 FHIR standards for global hospital interoperability.
* **Decentralized Node Deployment**: Enabling individual clinics/hospitals to host their own record vault containers.

---

#### 📌 Key Highlights
* Strict Privacy-by-Design microservice layout
* Physical database segregation preventing single points of compromise
* Standards-compliant OAuth2 JWT validation flow
* Easy local setup via Docker Compose configuration

#### 👨💻 Author
Jai Varun

#### ⭐ If you like this project
Give it a star on GitHub ⭐
