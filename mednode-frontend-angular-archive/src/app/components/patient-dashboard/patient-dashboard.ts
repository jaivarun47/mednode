import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';

export interface DoctorConsentItem {
  doctorId: string;
  fullName: string;
  specialization: string;
  hospitalAffiliation: string;
  isActive: boolean;
  lastUpdated?: string;
  updating?: boolean;
}

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="dashboard-container">
      <header class="dashboard-header glass-panel">
        <div>
          <h2>Patient Data Sovereignty Dashboard</h2>
          <p class="user-identity">Logged in as: <strong>{{ patientId }}</strong></p>
        </div>
        <div class="sovereignty-badge">
          <span class="badge badge-active">Node A Vault Air-Gapped</span>
        </div>
      </header>

      <div class="dashboard-grid">
        <!-- Personal Health Overview Card -->
        <div class="glass-panel overview-card">
          <h3>Personal Health Record Snapshot</h3>
          <p class="section-desc">Stored in Private Vault Container (Port 5434)</p>
          <div class="metrics-grid">
            <div class="metric-box">
              <span class="metric-label">Blood Group</span>
              <span class="metric-value">O Positive</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Allergies</span>
              <span class="metric-value">Penicillin, Latex</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Encrypted Lake</span>
              <span class="metric-value">2 Records</span>
            </div>
          </div>
        </div>

        <!-- Consent Directory Matrix -->
        <div class="glass-panel consent-card">
          <h3>Practitioner Access Consent Directory</h3>
          <p class="section-desc">Manage binary authorization permissions in Node B Consent Ledger</p>

          <div class="doctor-list">
            <div *ngFor="let doctor of doctors; trackBy: trackByDoctorId; let i = index" class="doctor-item">
              <div class="doctor-info">
                <h4>{{ doctor.fullName }}</h4>
                <p class="doctor-meta">{{ doctor.specialization }} • {{ doctor.hospitalAffiliation }}</p>
                <p class="doctor-id">{{ doctor.doctorId }}</p>
              </div>

              <div class="consent-controls">
                <span [class]="doctor.isActive ? 'badge badge-active' : 'badge badge-inactive'">
                  {{ doctor.isActive ? 'Access Granted' : 'Access Restricted' }}
                </span>

                <!-- Class-bound custom toggle switch -->
                <div 
                  class="toggle-switch" 
                  [class.active]="doctor.isActive"
                  [class.disabled]="doctor.updating"
                  (click)="onToggleClick(doctor)">
                  <span class="slider"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      max-width: 1100px;
      margin: 0 auto;
      padding: 1.5rem;
    }
    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }
    .user-identity {
      color: var(--text-muted, #8892b0);
      font-size: 0.9rem;
      margin-top: 0.2rem;
    }
    .dashboard-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
    .overview-card, .consent-card {
      width: 100%;
    }
    .section-desc {
      color: var(--text-muted, #8892b0);
      font-size: 0.85rem;
      margin-bottom: 1.25rem;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
    }
    .metric-box {
      background: rgba(10, 14, 23, 0.5);
      border: 1px solid var(--border-color, #233554);
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
    }
    .metric-label {
      font-size: 0.8rem;
      color: var(--text-muted, #8892b0);
    }
    .metric-value {
      font-size: 1.1rem;
      font-weight: 600;
      color: var(--primary-cyan, #00e5ff);
      margin-top: 0.25rem;
    }
    .doctor-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .doctor-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(10, 14, 23, 0.4);
      border: 1px solid var(--border-color, #233554);
      border-radius: 12px;
      padding: 1rem 1.25rem;
    }
    .doctor-info h4 {
      font-size: 1rem;
      margin-bottom: 0.2rem;
    }
    .doctor-meta {
      font-size: 0.85rem;
      color: var(--text-muted, #8892b0);
    }
    .doctor-id {
      font-size: 0.75rem;
      color: var(--primary-cyan, #00e5ff);
      font-family: monospace;
    }
    .consent-controls {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    /* --- TOGGLE SWITCH STYLES --- */
    .toggle-switch {
      position: relative;
      display: inline-block;
      width: 50px;
      height: 26px;
      cursor: pointer;
    }

    /* Hide standard checkbox input visual, keeping click target accessible */
    .toggle-switch input {
      opacity: 0;
      width: 0;
      height: 0;
      position: absolute;
    }

    /* Background pill */
    .slider {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(255, 255, 255, 0.15);
      border: 1px solid var(--border-color, #233554);
      transition: background-color 0.3s ease, border-color 0.3s ease;
      border-radius: 26px;
      pointer-events: none; /* Passes click directly to input */
    }

    /* Sliding inner knob */
    .slider:before {
      position: absolute;
      content: "";
      height: 18px;
      width: 18px;
      left: 3px;
      bottom: 3px;
      background-color: #a8b2d1;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.3s ease;
      border-radius: 50%;
    }

    /* Active state styling */
    .toggle-switch.active .slider {
      background-color: rgba(0, 229, 255, 0.2);
      border-color: var(--primary-cyan, #00e5ff);
    }

    .toggle-switch.active .slider:before {
      transform: translateX(24px);
      background-color: var(--primary-cyan, #00e5ff);
      box-shadow: 0 0 8px var(--primary-cyan, #00e5ff);
    }

    /* Disabled/Updating state */
    .toggle-switch.disabled .slider {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `]
})
export class PatientDashboardComponent implements OnInit {

  patientId = 'alice@mednode.com';

  doctors: DoctorConsentItem[] = [
    {
      doctorId: 'dr.smith@mednode.com',
      fullName: 'Dr. John Smith',
      specialization: 'Cardiology',
      hospitalAffiliation: 'Central St. Jude Hospital',
      isActive: false
    },
    {
      doctorId: 'dr.johnson@mednode.com',
      fullName: 'Dr. Sarah Johnson',
      specialization: 'Internal Medicine',
      hospitalAffiliation: 'Metropolitan Health Center',
      isActive: false
    }
  ];

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    const email = this.authService.getUserEmail();
    if (email) {
      this.patientId = email;
    }
    this.loadConsentStatuses();
  }

  trackByDoctorId(index: number, doctor: DoctorConsentItem): string {
    return doctor.doctorId;
  }

  loadConsentStatuses(): void {
    this.doctors.forEach(doc => {
      this.http.get<any>(`http://localhost:8080/api/v1/consent/status?doctorEmail=${doc.doctorId}`)
        .subscribe({
          next: (res) => {
            this.doctors = this.doctors.map(d =>
              d.doctorId === doc.doctorId ? { ...d, isActive: !!res.isActive, lastUpdated: res.lastUpdated } : d
            );
            this.cdr.detectChanges(); // <-- Add here
          },
          error: (err) => {
            console.error(`Failed to load status for ${doc.doctorId}`, err);
          }
        });
    });
  }

  onToggleClick(doctor: DoctorConsentItem): void {
    if (doctor.updating) return;

    const targetState = !doctor.isActive;

    // 1. Optimistic state update
    this.doctors = this.doctors.map(doc =>
      doc.doctorId === doctor.doctorId ? { ...doc, isActive: targetState, updating: true } : doc
    );
    this.cdr.detectChanges();

    const body = {
      patientId: this.patientId,
      doctorId: doctor.doctorId,
      isActive: targetState
    };

    // 2. Call backend
    this.http.post<any>('http://localhost:8080/api/v1/consent/toggle', body)
      .subscribe({
        next: (res) => {
          const finalActiveState = res.isActive !== undefined ? !!res.isActive : targetState;

          this.doctors = this.doctors.map(doc =>
            doc.doctorId === doctor.doctorId
              ? { ...doc, isActive: finalActiveState, lastUpdated: res.lastUpdated, updating: false }
              : doc
          );
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Consent toggle failed:', err);

          // Revert on failure
          this.doctors = this.doctors.map(doc =>
            doc.doctorId === doctor.doctorId ? { ...doc, isActive: !targetState, updating: false } : doc
          );
          this.cdr.detectChanges();
        }
      });
  }
}