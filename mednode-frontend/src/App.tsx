import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import PatientDashboardPage from './pages/PatientDashboardPage';
import DoctorDashboardPage from './pages/DoctorDashboardPage';

export default function App() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1, padding: '2rem 1rem' }}>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Patient-only routes */}
          <Route element={<ProtectedRoute requiredRole="ROLE_PATIENT" />}>
            <Route path="/patient-dashboard" element={<PatientDashboardPage />} />
          </Route>

          {/* Doctor-only routes */}
          <Route element={<ProtectedRoute requiredRole="ROLE_DOCTOR" />}>
            <Route path="/doctor-dashboard" element={<DoctorDashboardPage />} />
          </Route>

          {/* Wildcard fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    </div>
  );
}
