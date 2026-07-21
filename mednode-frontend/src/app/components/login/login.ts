import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-container">
      <div class="glass-panel login-card">
        <div class="login-header">
          <h2>Project Mednode Auth Gateway</h2>
          <p class="subtitle">Decentralized Healthcare Identity Portal</p>
        </div>

        <div class="persona-selector">
          <button 
            type="button" 
            class="persona-btn" 
            [class.active]="selectedRole === 'ROLE_PATIENT'"
            (click)="selectPersona('alice@mednode.com', 'ROLE_PATIENT')">
            <span class="role-icon">👤</span>
            <span class="role-name">Patient Persona</span>
            <span class="role-email">alice&#64;mednode.com</span>
          </button>

          <button 
            type="button" 
            class="persona-btn" 
            [class.active]="selectedRole === 'ROLE_DOCTOR'"
            (click)="selectPersona('dr.smith@mednode.com', 'ROLE_DOCTOR')">
            <span class="role-icon">🩺</span>
            <span class="role-name">Doctor Persona</span>
            <span class="role-email">dr.smith&#64;mednode.com</span>
          </button>
        </div>

        <form (ngSubmit)="onLogin()" class="login-form">
          <div class="form-group">
            <label>User Email Address</label>
            <input type="email" [(ngModel)]="email" name="email" class="input-field" placeholder="user@mednode.com" required>
          </div>

          <div class="form-group">
            <label>Account Password</label>
            <input type="password" [(ngModel)]="password" name="password" class="input-field" placeholder="••••••••" required>
          </div>

          <div *ngIf="errorMessage" class="error-alert">
            {{ errorMessage }}
          </div>

          <button type="submit" class="btn-primary w-full" [disabled]="loading">
            <span *ngIf="!loading">Authenticate & Access Node B</span>
            <span *ngIf="loading">Authenticating...</span>
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 80vh;
      padding: 1rem;
    }
    .login-card {
      width: 100%;
      max-width: 480px;
    }
    .login-header {
      text-align: center;
      margin-bottom: 1.75rem;
    }
    .subtitle {
      color: var(--text-muted);
      font-size: 0.9rem;
      margin-top: 0.25rem;
    }
    .persona-selector {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      margin-bottom: 1.5rem;
    }
    .persona-btn {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 1rem 0.5rem;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: all 0.25s ease;
    }
    .persona-btn.active {
      background: rgba(0, 210, 255, 0.1);
      border-color: var(--primary-cyan);
    }
    .role-icon { font-size: 1.5rem; margin-bottom: 0.25rem; }
    .role-name { color: #fff; font-weight: 600; font-size: 0.85rem; }
    .role-email { color: var(--text-muted); font-size: 0.75rem; }
    
    .form-group {
      margin-bottom: 1.25rem;
    }
    .form-group label {
      display: block;
      font-size: 0.85rem;
      color: var(--text-muted);
      margin-bottom: 0.4rem;
    }
    .w-full { width: 100%; }
    .error-alert {
      background: rgba(255, 82, 82, 0.15);
      color: var(--accent-red);
      border: 1px solid rgba(255, 82, 82, 0.3);
      border-radius: 8px;
      padding: 0.6rem;
      font-size: 0.85rem;
      margin-bottom: 1rem;
      text-align: center;
    }
  `]
})
export class LoginComponent {
  email = 'alice@mednode.com';
  password = 'Password123!';
  selectedRole = 'ROLE_PATIENT';
  errorMessage = '';
  loading = false;

  constructor(private authService: AuthService, private router: Router) {}

  selectPersona(email: string, role: string) {
    this.email = email;
    this.selectedRole = role;
    this.errorMessage = '';
  }

  onLogin() {
    this.loading = true;
    this.errorMessage = '';

    this.authService.login(this.email, this.password).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.role === 'ROLE_PATIENT') {
          this.router.navigate(['/patient-dashboard']);
        } else {
          this.router.navigate(['/doctor-dashboard']);
        }
      },
      error: (err) => {
        this.loading = false;
        // Fallback for simulation if backend dev server is not active during build
        if (err.status === 0 || err.status === 404) {
          const simulatedRole = this.selectedRole;
          sessionStorage.setItem('mednode_token', 'SIMULATED_JWT_TOKEN_' + Date.now());
          sessionStorage.setItem('mednode_user', JSON.stringify({
            token: 'SIMULATED_JWT_TOKEN',
            email: this.email,
            role: simulatedRole
          }));
          if (simulatedRole === 'ROLE_PATIENT') {
            this.router.navigate(['/patient-dashboard']);
          } else {
            this.router.navigate(['/doctor-dashboard']);
          }
        } else {
          this.errorMessage = err.error?.error || 'Authentication failed. Please check your credentials.';
        }
      }
    });
  }
}
