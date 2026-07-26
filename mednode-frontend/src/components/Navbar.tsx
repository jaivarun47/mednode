import { useNavigate } from 'react-router-dom';
import { isLoggedIn, getUserEmail, getUserRole, logout } from '../services/authService';

export default function Navbar() {
  const navigate = useNavigate();
  const loggedIn = isLoggedIn();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.85rem 2rem',
      borderBottom: '1px solid var(--border-color)',
      background: 'rgba(10, 14, 23, 0.9)',
      backdropFilter: 'var(--glass-blur)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span style={{ fontSize: '1.3rem' }}>🛡️</span>
        <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
          Project Mednode
        </span>
        <span style={{
          fontSize: '0.7rem',
          color: 'var(--primary-cyan)',
          opacity: 0.8,
          display: 'none',
        }}
          className="brand-tag"
        >
          Zero-Knowledge Patient Sovereignty
        </span>
      </div>

      {/* User info + logout */}
      {loggedIn && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {getUserEmail()}&nbsp;
            <span style={{
              background: 'rgba(0,229,255,0.1)',
              border: '1px solid rgba(0,229,255,0.3)',
              borderRadius: 20,
              padding: '0.1rem 0.5rem',
              color: 'var(--primary-cyan)',
              fontSize: '0.7rem',
            }}>
              {getUserRole()}
            </span>
          </span>
          <button className="btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      )}
    </nav>
  );
}
