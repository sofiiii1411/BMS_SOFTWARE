import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Mail, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';

interface ForgotPasswordModalProps {
  open: boolean;
  initialEmail?: string;
  onClose: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  open,
  initialEmail = '',
  onClose,
}) => {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid registered BMS email address.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(trimmed);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bms-modal-backdrop" role="dialog" aria-modal="true" aria-label="Reset Password">
      <div className="bms-modal-card">
        <div className="bms-modal-header">
          <div className="bms-modal-title-group">
            <span className="bms-modal-icon">
              <KeyRound size={18} />
            </span>
            <div>
              <h3>Reset BMS Password</h3>
              <p>Receive a secure Firebase password reset link</p>
            </div>
          </div>
          <button
            type="button"
            className="bms-modal-close"
            aria-label="Close password reset dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {sent ? (
          <div className="bms-modal-success">
            <CheckCircle2 size={28} className="bms-icon-emerald" />
            <h4>Password Reset Email Sent</h4>
            <p>
              If <strong>{email.trim().toLowerCase()}</strong> is registered in BMS SENTINELAI-X,
              a secure password reset link has been dispatched. Follow the link in your inbox to set
              a new password and sign in.
            </p>
            <button type="button" className="bms-btn bms-btn-primary" onClick={onClose}>
              Return to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bms-modal-form" noValidate>
            {error && (
              <div className="bms-form-error" role="alert">
                {error}
              </div>
            )}
            <label className="bms-field">
              <span>Registered Email Address</span>
              <div className="bms-input-wrap">
                <Mail size={16} className="bms-input-icon" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@sentinelai-x.com"
                  autoComplete="email"
                />
              </div>
            </label>

            <div className="bms-modal-actions">
              <button type="button" className="bms-btn bms-btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="bms-btn bms-btn-primary" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
