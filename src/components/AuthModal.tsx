import React, { useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, X } from 'lucide-react';
import { OperatorSession } from '../data/bmsData';

interface AuthModalProps {
  open: boolean;
  session: OperatorSession;
  onClose: () => void;
  onLogin: (session: OperatorSession) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  session,
  onClose,
  onLogin,
  onLogout,
}) => {
  const [email, setEmail] = useState('director@sentinel-aix.io');
  const [passcode, setPasscode] = useState('SENTINEL-2026');
  const [role, setRole] = useState<OperatorSession['role']>('Facility Director');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = email.split('@')[0] || 'Operator';
    onLogin({
      authenticated: true,
      name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
      role,
      badgeId: role === 'Security Lead' ? 'SEC-041' : 'BMS-001',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BMS Operator Authentication"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(2, 6, 18, 0.72)',
        backdropFilter: 'blur(10px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="arch-glass-strong arch-reveal"
        style={{ width: 420, maxWidth: '100%', borderRadius: 20, padding: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={20} color="#fbbf24" />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>SENTINEL AI-X Access Control</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Enterprise BMS Session &amp; Role Authorization
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(15,23,42,0.75)',
              border: '1px solid rgba(148,163,184,0.22)',
              borderRadius: 8,
              width: 30,
              height: 30,
              display: 'grid',
              placeItems: 'center',
              color: '#cbd5e1',
              cursor: 'pointer',
            }}
          >
            <X size={15} />
          </button>
        </div>

        {session.authenticated && (
          <div
            style={{
              padding: 12,
              borderRadius: 12,
              background: 'rgba(14, 165, 233, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <CheckCircle2 size={16} color="#38bdf8" />
              <div>
                <div style={{ fontWeight: 700 }}>{session.name}</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  {session.role} · Badge {session.badgeId}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="arch-btn"
              onClick={() => {
                onLogout();
                onClose();
              }}
              style={{ padding: '5px 10px', borderRadius: 8, fontSize: 11 }}
            >
              Sign Out
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>Operator Role</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {(['Facility Director', 'Security Lead'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`arch-btn ${role === r ? 'arch-btn-active' : ''}`}
                  style={{ padding: '8px 10px', borderRadius: 9, fontSize: 12, fontWeight: 600 }}
                >
                  {r}
                </button>
              ))}
            </div>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>Corporate Identifier</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid rgba(148,163,184,0.24)',
                background: 'rgba(10, 20, 40, 0.85)',
                color: '#f8fafc',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>Security Passkey</span>
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid rgba(148,163,184,0.24)',
                background: 'rgba(10, 20, 40, 0.85)',
                color: '#f8fafc',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </label>

          <button
            type="submit"
            className="arch-btn arch-btn-gold"
            style={{
              marginTop: 6,
              padding: '10px 14px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <KeyRound size={14} />
            Authorize Operator Session
          </button>
        </form>
      </div>
    </div>
  );
};

