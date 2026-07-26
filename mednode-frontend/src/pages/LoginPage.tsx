import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../services/authService';

type Persona = { email: string; role: string; label: string; icon: string };

const PERSONAS: Persona[] = [
  { email: 'alice@mednode.com',    role: 'ROLE_PATIENT', label: 'Patient Persona',  icon: '👤' },
  { email: 'dr.smith@mednode.com', role: 'ROLE_DOCTOR',  label: 'Doctor Persona',   icon: '🩺' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail]       = useState('alice@mednode.com');
  const [password, setPassword] = useState('Password123!');
  const [selectedRole, setSelectedRole] = useState('ROLE_PATIENT');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  function selectPersona(p: Persona) {
    setEmail(p.email);
    setSelectedRole(p.role);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await login(email, password);
      navigate(res.role === 'ROLE_PATIENT' ? '/patient-dashboard' : '/doctor-dashboard');
    } catch (err: any) {
      // Graceful offline simulation fallback (preserves Angular behaviour)
      if (err.status === 0 || err.status == null) {
        const token = 'SIMULATED_JWT_' + Date.now();
        sessionStorage.setItem('mednode_token', token);
        sessionStorage.setItem('mednode_user', JSON.stringify({ token, email, role: selectedRole }));
        navigate(selectedRole === 'ROLE_PATIENT' ? '/patient-dashboard' : '/doctor-dashboard');
      } else {
        setError(err.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      minHeight: '78vh', padding: '1rem',
    }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: 460 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🛡️</div>
          <h2>Project Mednode Auth Gateway</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.25rem' }}>
            Decentralized Healthcare Identity Portal
          </p>
        </div>

        {/* Persona selector */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {PERSONAS.map((p) => (
            <button
              key={p.role}
              type="button"
              onClick={() => selectPersona(p)}
              style={{
                background: selectedRole === p.role ? 'rgba(0,229,255,0.1)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${selectedRole === p.role ? 'var(--primary-cyan)' : 'var(--border-color)'}`,
                borderRadius: 12,
                padding: '0.85rem 0.5rem',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.2rem',
                transition: 'all 0.2s ease',
              }}
            >
              <span style={{ fontSize: '1.4rem' }}>{p.icon}</span>
              <span style={{ color: '#fff', fontWeight: 600, fontSize: '0.85rem' }}>{p.label}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>{p.email}</span>
            </button>
          ))}
        </div>

        {/* Login form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.1rem' }}>
            <label style={{ display: 'block', fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              User Email Address
            </label>
            <input
              className="input-field"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@mednode.com"
              required
            />
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              Account Password
            </label>
            <input
              className="input-field"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(255,82,82,0.12)',
              color: 'var(--accent-red)',
              border: '1px solid rgba(255,82,82,0.3)',
              borderRadius: 8,
              padding: '0.6rem',
              fontSize: '0.83rem',
              textAlign: 'center',
              marginBottom: '1rem',
            }}>
              {error}
            </div>
          )}

          <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Authenticating...' : 'Authenticate & Access Node B'}
          </button>
        </form>

        {/* Security badges */}
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '1.25rem', flexWrap: 'wrap' }}>
          <span className="badge badge-active" style={{ fontSize: '0.68rem' }}>BCrypt Auth</span>
          <span className="badge badge-active" style={{ fontSize: '0.68rem' }}>HMAC-SHA256 JWT</span>
          <span className="badge badge-active" style={{ fontSize: '0.68rem' }}>Node B Gateway</span>
        </div>
      </div>
    </div>
  );
}
