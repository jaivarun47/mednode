import { useState, useEffect } from 'react';
import { getUserEmail } from '../services/authService';
import apiClient from '../api/axiosClient';

export interface DoctorConsentItem {
  doctorId: string;
  fullName: string;
  specialization: string;
  hospitalAffiliation: string;
  isActive: boolean;
  lastUpdated?: string;
  updating?: boolean;
}

const INITIAL_DOCTORS: DoctorConsentItem[] = [
  {
    doctorId: 'dr.smith@mednode.com',
    fullName: 'Dr. John Smith',
    specialization: 'Cardiology',
    hospitalAffiliation: 'Central St. Jude Hospital',
    isActive: false,
  },
  {
    doctorId: 'dr.johnson@mednode.com',
    fullName: 'Dr. Sarah Johnson',
    specialization: 'Internal Medicine',
    hospitalAffiliation: 'Metropolitan Health Center',
    isActive: false,
  },
];

export default function PatientDashboardPage() {
  const patientId = getUserEmail() ?? 'alice@mednode.com';
  const [doctors, setDoctors] = useState<DoctorConsentItem[]>(INITIAL_DOCTORS);

  // Load consent statuses from Node B on mount
  useEffect(() => {
    INITIAL_DOCTORS.forEach((doc) => {
      apiClient
        .get(`http://localhost:8080/api/v1/consent/status`, {
          params: { patientId, doctorId: doc.doctorId },
        })
        .then((res) => {
          setDoctors((prev) =>
            prev.map((d) =>
              d.doctorId === doc.doctorId
                ? { ...d, isActive: !!res.data.isActive, lastUpdated: res.data.lastUpdated }
                : d,
            ),
          );
        })
        .catch((err) => console.error(`Failed to load status for ${doc.doctorId}`, err));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onToggleConsent(doctor: DoctorConsentItem) {
    if (doctor.updating) return;
    const targetState = !doctor.isActive;

    // Optimistic update
    setDoctors((prev) =>
      prev.map((d) =>
        d.doctorId === doctor.doctorId ? { ...d, isActive: targetState, updating: true } : d,
      ),
    );

    apiClient
      .post('http://localhost:8080/api/v1/consent/toggle', {
        patientId,
        doctorId: doctor.doctorId,
        isActive: targetState,
      })
      .then((res) => {
        const confirmed = res.data.isActive !== undefined ? !!res.data.isActive : targetState;
        setDoctors((prev) =>
          prev.map((d) =>
            d.doctorId === doctor.doctorId
              ? { ...d, isActive: confirmed, lastUpdated: res.data.lastUpdated, updating: false }
              : d,
          ),
        );
      })
      .catch((err) => {
        console.error('Consent toggle failed:', err);
        // Revert on failure
        setDoctors((prev) =>
          prev.map((d) =>
            d.doctorId === doctor.doctorId ? { ...d, isActive: !targetState, updating: false } : d,
          ),
        );
      });
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 1rem' }}>

      {/* Header */}
      <div className="glass-panel" style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '1.5rem',
      }}>
        <div>
          <h2>Patient Data Sovereignty Dashboard</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.2rem' }}>
            Logged in as: <strong style={{ color: 'var(--primary-cyan)' }}>{patientId}</strong>
          </p>
        </div>
        <span className="badge badge-active">Node A Vault Air-Gapped</span>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem' }}>

        {/* Health record snapshot */}
        <div className="glass-panel">
          <h3>Personal Health Record Snapshot</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', marginBottom: '1.25rem' }}>
            Stored in Private Vault Container (Port 5434)
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Blood Group', value: 'O Positive' },
              { label: 'Allergies', value: 'Penicillin, Latex' },
              { label: 'Encrypted Lake', value: '2 Records' },
            ].map((m) => (
              <div key={m.label} style={{
                background: 'rgba(10,14,23,0.5)',
                border: '1px solid var(--border-color)',
                borderRadius: 12, padding: '1rem',
                display: 'flex', flexDirection: 'column', gap: '0.25rem',
              }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{m.label}</span>
                <span style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--primary-cyan)' }}>{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Consent directory */}
        <div className="glass-panel">
          <h3>Practitioner Access Consent Directory</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', marginBottom: '1.25rem' }}>
            Manage binary authorization permissions in Node B Consent Ledger
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {doctors.map((doctor) => (
              <div key={doctor.doctorId} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                background: 'rgba(10,14,23,0.4)',
                border: '1px solid var(--border-color)',
                borderRadius: 12, padding: '1rem 1.25rem',
              }}>
                {/* Doctor info */}
                <div>
                  <h4>{doctor.fullName}</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', marginTop: '0.15rem' }}>
                    {doctor.specialization} • {doctor.hospitalAffiliation}
                  </p>
                  <p style={{ color: 'var(--primary-cyan)', fontSize: '0.73rem', fontFamily: 'monospace', marginTop: '0.1rem' }}>
                    {doctor.doctorId}
                  </p>
                </div>

                {/* Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span className={`badge ${doctor.isActive ? 'badge-active' : 'badge-inactive'}`}>
                    {doctor.isActive ? 'Access Granted' : 'Access Restricted'}
                  </span>
                  <div
                    className={`toggle-switch ${doctor.isActive ? 'active' : ''} ${doctor.updating ? 'disabled' : ''}`}
                    onClick={() => onToggleConsent(doctor)}
                    role="switch"
                    aria-checked={doctor.isActive}
                    aria-label={`Toggle consent for ${doctor.fullName}`}
                  >
                    <span className="toggle-slider" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
