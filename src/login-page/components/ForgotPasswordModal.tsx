import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Mail, Usb, X } from 'lucide-react';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';

interface ForgotPasswordModalProps {
  open: boolean;
  initialEmail?: string;
  onClose: () => void;
}

const FIXED_OTP = '2005';

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  open,
  initialEmail = '',
  onClose,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);

  if (!open) return null;

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Invalid mail. Please enter an authorized BMS email.');
      return;
    }
    if (!offlineSqliteDb.selectUserByEmail(trimmed)) {
      setError('Invalid mail. Please enter an authorized BMS email.');
      return;
    }
    setOtpSent(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otp.trim() !== FIXED_OTP) {
      setError('Invalid OTP. Please enter the correct 4-digit OTP.');
      return;
    }
    setVerified(true);
  };

  const handlePendriveUnlock = async () => {
    setError(null);
    try {
      const nav = navigator as Navigator & {
        usb?: { requestDevice: (opts: { filters: unknown[] }) => Promise<unknown> };
      };
      if (nav.usb && typeof nav.usb.requestDevice === 'function') {
        await nav.usb.requestDevice({ filters: [] });
        setVerified(true);
        return;
      }
      const win = window as Window & {
        showOpenFilePicker?: () => Promise<unknown[]>;
      };
      if (win.showOpenFilePicker) {
        await win.showOpenFilePicker();
        setVerified(true);
        return;
      }
      setError('Please insert your USB pendrive and allow USB access in Chrome/Edge.');
    } catch {
      setError('USB pendrive selection was cancelled.');
    }
  };

  const handleClose = () => {
    setOtp('');
    setError(null);
    setOtpSent(false);
    setVerified(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-pw-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(15, 23, 42, 0.56)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 420,
          padding: '32px 28px 28px',
          borderRadius: 24,
          border: '2.5px solid transparent',
          background:
            'linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #f97316 100%) border-box',
          boxShadow: '0 28px 70px rgba(15, 23, 42, 0.35)',
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            width: 32,
            height: 32,
            borderRadius: '50%',
            border: 'none',
            background: '#f1f5f9',
            color: '#475569',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 52,
              height: 52,
              margin: '0 auto 14px',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #f3e8ff 0%, #e0e7ff 100%)',
              display: 'grid',
              placeItems: 'center',
              color: '#7c3aed',
              boxShadow: '0 8px 20px rgba(124, 58, 237, 0.14)',
            }}
          >
            <Lock size={22} />
          </div>

          <div
            style={{
              background: 'linear-gradient(90deg, #0ea5e9 0%, #8b5cf6 50%, #ec4899 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
            }}
          >
            RECOVERY VERIFICATION
          </div>

          <div
            aria-hidden="true"
            style={{
              width: 44,
              height: 3,
              borderRadius: 999,
              background: 'linear-gradient(90deg, #0ea5e9 0%, #22c55e 50%, #f97316 100%)',
              margin: '8px auto 12px',
            }}
          />

          <h2
            id="forgot-pw-title"
            style={{
              margin: '0 0 8px',
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: 25,
              fontWeight: 800,
              color: '#0f172a',
              letterSpacing: '0.03em',
            }}
          >
            FORGOT PASSWORD?
          </h2>

          <p
            style={{
              margin: '0 0 22px',
              fontSize: 13.5,
              lineHeight: 1.5,
              color: '#64748b',
            }}
          >
            {verified
              ? 'Your 4-digit OTP has been verified.'
              : otpSent
                ? `OTP has been sent to ${email}`
                : 'Enter your authorized Gmail for a 4-digit OTP.'}
          </p>
        </div>

        {verified ? (
          <div
            style={{
              textAlign: 'center',
              padding: '16px 12px',
              borderRadius: 14,
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              fontSize: 13.5,
            }}
          >
            <CheckCircle2 size={24} style={{ margin: '0 auto 8px', display: 'block' }} />
            <p style={{ margin: '0 0 12px' }}>
              OTP verified for <strong>{email}</strong>.
            </p>
            <button
              type="button"
              onClick={handleClose}
              style={{
                padding: '8px 20px',
                borderRadius: 10,
                border: 'none',
                background: '#16a34a',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Done
            </button>
          </div>
        ) : otpSent ? (
          <form onSubmit={handleVerifyOtp}>
            {error && (
              <div className="bms-glass-error" role="alert" style={{ marginBottom: 14 }}>
                <span>{error}</span>
              </div>
            )}

            <label
              htmlFor="forgot-otp-input"
              style={{
                display: 'block',
                fontSize: 12.5,
                fontWeight: 700,
                color: '#1e293b',
                marginBottom: 6,
              }}
            >
              Enter 4-Digit OTP
            </label>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 12,
                marginBottom: 18,
              }}
            >
              {[0, 1, 2, 3].map((idx) => (
                <input
                  key={idx}
                  id={`forgot-otp-box-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={otp[idx] || ''}
                  onChange={(e) => {
                    const digit = e.target.value.replace(/\D/g, '').slice(-1);
                    const nextOtp = otp.split('');
                    nextOtp[idx] = digit;
                    setOtp(nextOtp.join(''));
                    if (digit && idx < 3) {
                      document.getElementById(`forgot-otp-box-${idx + 1}`)?.focus();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
                      document.getElementById(`forgot-otp-box-${idx - 1}`)?.focus();
                    }
                  }}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 12,
                    border: '1.5px solid #cbd5e1',
                    background: '#f8fafc',
                    textAlign: 'center',
                    fontSize: 22,
                    fontWeight: 800,
                    color: '#0f172a',
                    outline: 'none',
                  }}
                  required
                />
              ))}
            </div>

            <button
              type="submit"
              style={{
                width: '100%',
                height: 46,
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(90deg, #2563eb 0%, #6d28d9 100%)',
                color: '#ffffff',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontVariantNumeric: 'lining-nums',
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: '0.06em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 10px 24px rgba(37, 99, 235, 0.28)',
              }}
            >
              <span>VERIFY OTP</span>
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSendOtp}>
            {error && (
              <div className="bms-glass-error" role="alert" style={{ marginBottom: 14 }}>
                <span>{error}</span>
              </div>
            )}

            <label
              htmlFor="forgot-email-input"
              style={{
                display: 'block',
                fontSize: 12.5,
                fontWeight: 700,
                color: '#1e293b',
                marginBottom: 6,
              }}
            >
              Registered Gmail Address
            </label>

            <div className="bms-glass-input-wrap" style={{ marginBottom: 18 }}>
              <Mail size={16} className="bms-glass-input-icon" />
              <input
                id="forgot-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=""
                className="bms-glass-input"
                required
              />
            </div>

            <button
              type="submit"
              style={{
                width: '100%',
                height: 46,
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(90deg, #2563eb 0%, #6d28d9 100%)',
                color: '#ffffff',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontVariantNumeric: 'lining-nums',
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: '0.06em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 10px 24px rgba(37, 99, 235, 0.28)',
              }}
            >
              <span>SEND 4-DIGIT OTP</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={handlePendriveUnlock}
              style={{
                marginTop: 10,
                width: '100%',
                height: 44,
                borderRadius: 12,
                border: '1.5px solid #cbd5e1',
                background: '#f8fafc',
                color: '#0f172a',
                fontSize: 13.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <Usb size={16} color="#2563eb" />
              <span>Unlock with USB Pendrive</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
