import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { CryptoService } from '../../services/crypto.service';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dashboard-container">
      <header class="dashboard-header glass-panel">
        <div>
          <h2>Practitioner Clinical Query Portal</h2>
          <p class="user-identity">Logged in as: <strong>{{ doctorId }}</strong></p>
        </div>
        <div class="sovereignty-badge">
          <span class="badge badge-active">Volatile Web Crypto API Active</span>
        </div>
      </header>

      <div class="dashboard-grid">
        <!-- Patient Target Query Form -->
        <div class="glass-panel query-card">
          <h3>Target Node Request Engine</h3>
          <p class="section-desc">Global patient browsing is restricted. Type an explicit unique patient target identifier to query.</p>

          <form (ngSubmit)="onRequestRecord()" class="query-form">
            <div class="form-row">
              <div class="form-group flex-1">
                <label>Target Patient ID</label>
                <input 
                  type="email" 
                  [(ngModel)]="patientId" 
                  name="patientId" 
                  class="input-field" 
                  placeholder="alice@mednode.com" 
                  required>
              </div>

              <button type="submit" class="btn-primary" [disabled]="loading">
                <span *ngIf="!loading">🔍 Request & Decrypt Record</span>
                <span *ngIf="loading">Processing Tunnel...</span>
              </button>
            </div>
          </form>
        </div>

        <!-- Access Restricted Error Banner -->
        <div *ngIf="accessRestricted" class="glass-panel restricted-card">
          <div class="restricted-header">
            <span class="restricted-icon">⛔</span>
            <div>
              <h4 class="restricted-title">Access Restricted: Consent Required</h4>
              <p class="restricted-desc">Patient <strong>{{ patientId }}</strong> has not granted active consent in Node B Consent Ledger.</p>
            </div>
          </div>
        </div>

        <!-- Decrypted Clinical Brief Display Workspace -->
        <div *ngIf="decryptedData" class="glass-panel clinical-workspace">
          <div class="workspace-header">
            <div>
              <h3>Clear-Text Clinical Brief (Decrypted In-Memory)</h3>
              <p class="workspace-meta">Extracted via Transient Private Key • Lease Expiry in: <span class="countdown">{{ countdownSeconds }}s</span></p>
            </div>
            <span class="badge badge-active">Decrypted Payload</span>
          </div>

          <div class="clinical-details">
            <div class="detail-row">
              <span class="detail-label">Patient Target:</span>
              <span class="detail-val">{{ decryptedData.patientId }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Blood Group:</span>
              <span class="detail-val text-cyan">{{ decryptedData.bloodGroup }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Allergies:</span>
              <span class="detail-val text-warn">{{ decryptedData.allergies }}</span>
            </div>

            <div class="history-section">
              <h4>Diagnostic Clinical History</h4>
              <div *ngIf="decryptedData.clinicalHistory && decryptedData.clinicalHistory.length > 0; else noHistory">
                <div *ngFor="let item of decryptedData.clinicalHistory" class="history-card">
                  <div class="history-header">
                    <span class="history-category">{{ item.category }}</span>
                    <span class="history-date">{{ item.dateRecorded }}</span>
                  </div>
                  <p class="history-summary">{{ item.diagnosticSummary }}</p>
                </div>
              </div>
              <ng-template #noHistory>
                <p class="no-data">No prior diagnostic history records found in Patient Vault.</p>
              </ng-template>
            </div>
          </div>

          <div class="raw-cipher-box">
            <h4>Piped Ciphertext String (Node A Transit)</h4>
            <div class="cipher-text">{{ encryptedCiphertextSnippet }}</div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container { max-width: 1100px; margin: 0 auto; padding: 1.5rem; }
    .dashboard-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .user-identity { color: var(--text-muted); font-size: 0.9rem; margin-top: 0.2rem; }
    .dashboard-grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; }
    .section-desc { color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1.25rem; }
    .form-row { display: flex; gap: 1rem; align-items: flex-end; }
    .flex-1 { flex: 1; }

    .restricted-card {
      border-color: rgba(255, 82, 82, 0.4);
      background: rgba(255, 82, 82, 0.08);
    }
    .restricted-header { display: flex; align-items: center; gap: 1rem; }
    .restricted-icon { font-size: 2rem; }
    .restricted-title { color: var(--accent-red); font-size: 1.1rem; }
    .restricted-desc { color: var(--text-muted); font-size: 0.9rem; margin-top: 0.2rem; }

    .clinical-workspace { border-color: var(--border-highlight); }
    .workspace-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; }
    .workspace-meta { font-size: 0.85rem; color: var(--text-muted); margin-top: 0.2rem; }
    .countdown { color: var(--primary-cyan); font-weight: bold; }

    .clinical-details { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1.5rem; }
    .detail-row { display: flex; gap: 1rem; font-size: 0.95rem; }
    .detail-label { color: var(--text-muted); width: 140px; }
    .detail-val { font-weight: 600; }
    .text-cyan { color: var(--primary-cyan); }
    .text-warn { color: #ffd700; }

    .history-section { margin-top: 1rem; }
    .history-section h4 { font-size: 1rem; margin-bottom: 0.75rem; }
    .history-card {
      background: rgba(10, 14, 23, 0.6);
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 0.85rem;
      margin-bottom: 0.6rem;
    }
    .history-header { display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.3rem; }
    .history-category { color: var(--primary-cyan); font-weight: 600; }
    .history-date { color: var(--text-dim); }
    .history-summary { font-size: 0.9rem; color: var(--text-main); }
    .no-data { color: var(--text-dim); font-size: 0.85rem; }

    .raw-cipher-box { margin-top: 1rem; background: rgba(0,0,0,0.4); padding: 1rem; border-radius: 10px; }
    .raw-cipher-box h4 { font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.4rem; }
    .cipher-text { font-family: monospace; font-size: 0.75rem; color: var(--text-dim); word-break: break-all; max-height: 80px; overflow-y: auto; }
  `]
})
export class DoctorDashboardComponent implements OnInit, OnDestroy {

  doctorId = 'dr.smith@mednode.com';
  patientId = 'alice@mednode.com';
  loading = false;
  accessRestricted = false;
  decryptedData: any = null;
  encryptedCiphertextSnippet = '';
  countdownSeconds = 60;
  private timerInterval: any;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cryptoService: CryptoService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    const email = this.authService.getUserEmail();
    if (email) {
      this.doctorId = email;
    }
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  async onRequestRecord(): Promise<void> {
    this.loading = true;
    this.accessRestricted = false;
    this.decryptedData = null;
    this.encryptedCiphertextSnippet = '';
    this.clearTimer();

    try {
      // 1. Export browser-generated transient RSA Public Key
      const doctorPublicKey = await this.cryptoService.exportPublicKeyPem();

      // 2. Trigger POST /api/v1/records/fetch to Node B Gateway
      const body = {
        patientId: this.patientId,
        doctorPublicKey: doctorPublicKey
      };

      this.http.post<any>('http://localhost:8080/api/v1/records/fetch', body).subscribe({
        next: async (res) => {
          this.loading = false;
          if (res && res.encryptedData) {
            this.encryptedCiphertextSnippet = res.encryptedData;

            try {
              // 1. Pass the Base64 string directly to CryptoService
              const clearTextJson = await this.cryptoService.decryptPayload(res.encryptedData);

              // 2. Parse cleartext medical record
              this.decryptedData = JSON.parse(clearTextJson);
              this.accessRestricted = false;

              // 3. Force UI refresh & start lease countdown
              this.cdr.detectChanges();
              this.startCountdown();

            } catch (decErr) {
              console.error('Web Crypto Decryption Error Details:', decErr);

              this.accessRestricted = false;
              alert(`Decryption failed: ${decErr instanceof Error ? decErr.message : decErr}`);
              this.cdr.detectChanges();
            }
          }
        },
        error: (err) => {
          this.loading = false;
          if (err.status === 403) {
            this.accessRestricted = true;
          } else {
            console.error('Record fetch error:', err);
            this.accessRestricted = true;
          }
        }
      });

    } catch (e) {
      this.loading = false;
      console.error('Crypto key export error:', e);
    }
  }

  private startCountdown(): void {
    this.countdownSeconds = 60;
    this.timerInterval = setInterval(() => {
      this.countdownSeconds--;
      if (this.countdownSeconds <= 0) {
        this.clearTimer();
        this.decryptedData = null; // Clear volatile DOM workspace on lease expiry
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}
