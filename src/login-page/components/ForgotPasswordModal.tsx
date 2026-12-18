import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Mail, Usb, X } from 'lucide-react';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';

interface ForgotPasswordModalProps {
  open: boolean;
  initialEmail?: string;
  onClose: () => void;
}

const FIXED_OTP = '2005';
const USB_AUTH_URL = 'http://127.0.0.1:4175/api/usb/status';

type UsbStatusState =
  | 'idle'
  | 'Waiting for USB device'
  | 'USB device detected'
  | 'Verifying device'
  | 'Authorized device'
  | 'Unauthorized device';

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
  const [usbStatus, setUsbStatus] = useState<UsbStatusState>('idle');
  const [usbDetail, setUsbDetail] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  if (!open) return null;

  const validateEmail = (): string | null => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('Enter the mail');
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Invalid mail');
      return null;
    }
    if (!offlineSqliteDb.selectUserByEmail(trimmed)) {
      setError('Invalid mail');
      return null;
    }
    return trimmed;
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateEmail()) return;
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
    setUsbDetail(null);
    if (!validateEmail()) return;

    setUsbStatus('Waiting for USB device');
    try {
      const res = await fetch(USB_AUTH_URL);
      if (!res.ok) {
        throw new Error('USB Authentication Service returned an error.');
      }
      const data = (await res.json()) as {
        ok: boolean;
        connectedCount: number;
        authorized: boolean;
        matchedDevice: { name: string; kind: string } | null;
      };

      if (data.connectedCount === 0) {
        setUsbStatus('Unauthorized device');
        setError('No authorized USB pendrive or wireless receiver detected.');
        return;
      }

      setUsbStatus('USB device detected');
      await new Promise((r) => setTimeout(r, 350));
      setUsbStatus('Verifying device');
      await new Promise((r) => setTimeout(r, 350));

      if (data.authorized && data.matchedDevice) {
        setUsbStatus('Authorized device');
        setUsbDetail(`Verified: ${data.matchedDevice.name}`);
        setVerified(true);
      } else {
        setUsbStatus('Unauthorized device');
        setError('Unauthorized USB device. Only registered pendrive or mouse receiver is allowed.');
      }
    } catch {
      setUsbStatus('Unauthorized device');
      setError(
        'Local USB Auth Service is not running. Start it with: node scripts/usb-auth-server.mjs'
      );
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must include uppercase, lowercase, and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    try {
      offlineSqliteDb.updatePassword(email.trim().toLowerCase(), newPassword);
      setPasswordUpdated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  const handleClose = () => {
    setEmail('');
    setOtp('');
    setError(null);
    setOtpSent(false);
    setVerified(false);
    setUsbStatus('idle');
    setUsbDetail(null);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordUpdated(false);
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
          border: '3px solid transparent',
          background:
            'linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #f97316 100%) border-box',
          backgroundSize: '200% 200%',
          animation: 'bmsWordmarkFlow 4s ease infinite',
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
            {passwordUpdated
              ? 'Your password has been updated.'
              : verified
                ? usbDetail || 'Identity verified. Set a new password below.'
                : otpSent
                  ? `OTP has been sent to ${email}`
                  : 'Enter your authorized Gmail for a 4-digit OTP.'}
          </p>
        </div>

        {passwordUpdated ? (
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
              Password reset successful for <strong>{email}</strong>. You can now sign in with your new password.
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
              Back to Sign In
            </button>
          </div>
        ) : verified ? (
          <form onSubmit={handleResetPassword}>
            {error && (
              <div
                role="alert"
                style={{
                  marginBottom: 14,
                  padding: '12px 16px',
                  borderRadius: 10,
                  background: '#fef2f2',
                  color: '#ef4444',
                  fontSize: 13.5,
                  fontWeight: 500,
                  textAlign: 'center',
                }}
              >
                <span>{error}</span>
              </div>
            )}

            <label
              htmlFor="new-pw-input"
              style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}
            >
              New Password
            </label>
            <div className="bms-glass-input-wrap" style={{ marginBottom: 14 }}>
              <Lock size={16} className="bms-glass-input-icon" />
              <input
                id="new-pw-input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder=""
                className="bms-glass-input"
                required
              />
            </div>

            <label
              htmlFor="confirm-pw-input"
              style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}
            >
              Confirm New Password
            </label>
            <div className="bms-glass-input-wrap" style={{ marginBottom: 18 }}>
              <Lock size={16} className="bms-glass-input-icon" />
              <input
                id="confirm-pw-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: '0.06em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <span>UPDATE PASSWORD</span>
              <ArrowRight size={16} />
            </button>
          </form>
        ) : otpSent ? (
          <form onSubmit={handleVerifyOtp}>
            {error && (
              <div
                role="alert"
                style={{
                  marginBottom: 14,
                  padding: '12px 16px',
                  borderRadius: 10,
                  background: '#fef2f2',
                  color: '#ef4444',
                  fontSize: 13.5,
                  fontWeight: 500,
                  textAlign: 'center',
                }}
              >
                <span>{error}</span>
              </div>
            )}

            <label
              htmlFor="forgot-otp-box-0"
              style={{
                display: 'block',
                fontSize: 12.5,
                fontWeight: 700,
                color: '#1e293b',
                marginBottom: 10,
                textAlign: 'center',
              }}
            >
              Enter 4-Digit OTP
            </label>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 18 }}>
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
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: '0.06em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <span>VERIFY OTP</span>
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSendOtp}>
            {error && (
              <div
                role="alert"
                style={{
                  marginBottom: 14,
                  padding: '12px 16px',
                  borderRadius: 10,
                  background: '#fef2f2',
                  color: '#ef4444',
                  fontSize: 13.5,
                  fontWeight: 500,
                  textAlign: 'center',
                }}
              >
                <span>{error}</span>
              </div>
            )}

            {usbStatus !== 'idle' && (
              <div
                style={{
                  marginBottom: 12,
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: usbStatus === 'Unauthorized device' ? '#fef2f2' : '#eff6ff',
                  color: usbStatus === 'Unauthorized device' ? '#dc2626' : '#1d4ed8',
                  fontSize: 12.5,
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                USB Status: {usbStatus}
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
              <span>
                SEND 4<span className="rs-hyphen">-</span>DIGIT OTP
              </span>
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
