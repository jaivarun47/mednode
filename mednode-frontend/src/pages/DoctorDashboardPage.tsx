import { useState, useRef, useEffect } from 'react';
import { getUserEmail } from '../services/authService';
import { generateKeyPair, exportPublicKeyPem, decryptPayload } from '../services/cryptoService';
import apiClient from '../api/axiosClient';

interface ClinicalHistoryItem {
  historyId: number;
  patientId: string;
  category: string;
  diagnosticSummary: string;
  dateRecorded: string;
}

interface DecryptedRecord {
  patientId: string;
  bloodGroup: string;
  allergies: string;
  clinicalHistory: ClinicalHistoryItem[];
}

export default function DoctorDashboardPage() {
  const doctorId = getUserEmail() ?? 'dr.smith@mednode.com';
  const [patientId, setPatientId]           = useState('alice@mednode.com');
  const [loading, setLoading]               = useState(false);
  const [accessRestricted, setAccessRestricted] = useState(false);
  const [decryptedData, setDecryptedData]   = useState<DecryptedRecord | null>(null);
  const [cipherSnippet, setCipherSnippet]   = useState('');
  const [countdown, setCountdown]           = useState(60);

  // ⚠️ Zero-knowledge constraint: keypair stored ONLY in useRef (volatile DOM memory)
  const keyPairRef = useRef<CryptoKeyPair | null>(null);
  const timerRef   = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  function startCountdown() {
    setCountdown(60);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
          setDecryptedData(null); // Purge volatile DOM clinical data
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  async function onRequestRecord(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAccessRestricted(false);
    setDecryptedData(null);
    setCipherSnippet('');
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      // 1. Generate or reuse transient RSA-OAEP keypair (volatile DOM memory)
      if (!keyPairRef.current) {
        keyPairRef.current = await generateKeyPair();
      }
      const doctorPublicKey = await exportPublicKeyPem(keyPairRef.current);

      // 2. POST to Node B gateway (consent gate → Node A proxy)
      const res = await apiClient.post('http://localhost:8080/api/v1/records/fetch', {
        patientId,
        doctorPublicKey,
      });

      const encryptedData: string = res.data?.encryptedData;
      if (!encryptedData) throw new Error('No encryptedData in response');

      setCipherSnippet(encryptedData);

      // 3. Decrypt in-browser using volatile private key
      const clearJson = await decryptPayload(encryptedData, keyPairRef.current);
      const record: DecryptedRecord = JSON.parse(clearJson);
      setDecryptedData(record);
      startCountdown();

    } catch (err: any) {
      if (err?.response?.status === 403 || err?.status === 403) {
        setAccessRestricted(true);
      } else {
        console.error('Record request error:', err);
        setAccessRestricted(true);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 1rem' }}>

      {/* Header */}
      <div className="glass-panel" style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem',
      }}>
        <div>
          <h2>Practitioner Clinical Query Portal</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.2rem' }}>
            Logged in as: <strong style={{ color: 'var(--primary-cyan)' }}>{doctorId}</strong>
          </p>
        </div>
        <span className="badge badge-active">Volatile Web Crypto API Active</span>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem' }}>

        {/* Query form */}
        <div className="glass-panel">
          <h3>Target Node Request Engine</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', marginBottom: '1.25rem' }}>
            Global patient browsing is restricted. Provide an explicit unique patient target identifier.
          </p>
          <form onSubmit={onRequestRecord} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                Target Patient ID
              </label>
              <input
                className="input-field"
                type="email"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder="alice@mednode.com"
                required
              />
            </div>
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? 'Processing Tunnel...' : '🔍 Request & Decrypt Record'}
            </button>
          </form>
        </div>

        {/* Access restricted banner */}
        {accessRestricted && (
          <div className="glass-panel" style={{
            borderColor: 'rgba(255,82,82,0.4)', background: 'rgba(255,82,82,0.07)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '2rem' }}>⛔</span>
              <div>
                <h4 style={{ color: 'var(--accent-red)', marginBottom: '0.2rem' }}>
                  Access Restricted: Consent Required
                </h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  Patient <strong>{patientId}</strong> has not granted active consent in Node B Consent Ledger.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Decrypted clinical workspace */}
        {decryptedData && (
          <div className="glass-panel" style={{ borderColor: 'var(--border-highlight)' }}>
            {/* Workspace header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div>
                <h3>Clear-Text Clinical Brief (Decrypted In-Memory)</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', marginTop: '0.2rem' }}>
                  Extracted via Transient Private Key • Lease Expiry in:{' '}
                  <span style={{ color: 'var(--primary-cyan)', fontWeight: 700 }}>{countdown}s</span>
                </p>
              </div>
              <span className="badge badge-active">Decrypted Payload</span>
            </div>

            {/* Record fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginBottom: '1.5rem' }}>
              {[
                { label: 'Patient Target', value: decryptedData.patientId, color: 'var(--text-main)' },
                { label: 'Blood Group',    value: decryptedData.bloodGroup, color: 'var(--primary-cyan)' },
                { label: 'Allergies',      value: decryptedData.allergies,  color: '#ffd700' },
              ].map((row) => (
                <div key={row.label} style={{ display: 'flex', gap: '1rem', fontSize: '0.93rem' }}>
                  <span style={{ color: 'var(--text-muted)', width: 140, flexShrink: 0 }}>{row.label}:</span>
                  <span style={{ fontWeight: 600, color: row.color }}>{row.value}</span>
                </div>
              ))}
            </div>

            {/* Clinical history */}
            <div>
              <h4 style={{ marginBottom: '0.75rem' }}>Diagnostic Clinical History</h4>
              {decryptedData.clinicalHistory?.length > 0 ? (
                decryptedData.clinicalHistory.map((item) => (
                  <div key={item.historyId} style={{
                    background: 'rgba(10,14,23,0.6)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 10, padding: '0.85rem', marginBottom: '0.6rem',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.3rem' }}>
                      <span style={{ color: 'var(--primary-cyan)', fontWeight: 600 }}>{item.category}</span>
                      <span style={{ color: 'var(--text-dim)' }}>{item.dateRecorded}</span>
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>{item.diagnosticSummary}</p>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--text-dim)', fontSize: '0.83rem' }}>
                  No prior diagnostic history records found in Patient Vault.
                </p>
              )}
            </div>

            {/* Cipher snippet */}
            {cipherSnippet && (
              <div style={{ marginTop: '1rem', background: 'rgba(0,0,0,0.4)', padding: '0.85rem', borderRadius: 10 }}>
                <h4 style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Piped Ciphertext String (Node A Transit)
                </h4>
                <div style={{
                  fontFamily: 'monospace', fontSize: '0.72rem', color: 'var(--text-dim)',
                  wordBreak: 'break-all', maxHeight: 80, overflowY: 'auto',
                }}>
                  {cipherSnippet}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
