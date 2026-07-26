import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login';
import { PatientDashboardComponent } from './components/patient-dashboard/patient-dashboard';
import { DoctorDashboardComponent } from './components/doctor-dashboard/doctor-dashboard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'patient-dashboard', component: PatientDashboardComponent },
  { path: 'doctor-dashboard', component: DoctorDashboardComponent },
  { path: '**', redirectTo: 'login' }
];
