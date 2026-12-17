import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getDashboardPathForUser } from '../auth/rbac';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { RequestAccessModal } from './components/RequestAccessModal';
import './login.css';

export const LoginPage: React.FC = () => {
  const { user, authError, clearAuthError, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [requestAccessOpen, setRequestAccessOpen] = useState(
    searchParams.get('action') === 'request-access'
  );

  useEffect(() => {
    if (user) {
      navigate(getDashboardPathForUser(user), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearAuthError();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid BMS email address.');
      return;
    }
    if (!password || password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await signIn(trimmedEmail, password, true);
      navigate(getDashboardPathForUser(signedInUser), { replace: true });
    } catch {
      // authError is surfaced from AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = formError || authError;

  return (
    <div className="split-login-page">
      {/* Left Half: 50% Deep Navy #020B1C Hero Panel */}
      <div className="split-login-left">
        <Link
          to="/"
          className="bms-back-glass"
          style={{
            position: 'fixed',
            top: 20,
            left: 24,
            zIndex: 20,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '9px 16px',
            borderRadius: 999,
            background: '#ffffff',
            color: '#0f2454',
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
            boxShadow: '0 8px 22px rgba(13, 18, 22, 0.18)',
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to Home</span>
        </Link>
        <img
          src="/images/left-side.jpg?v=3"
          alt="BMS SENTINELAI-X Smart Building Management System"
          className="split-login-hero-img"
        />
      </div>

      {/* Right Half: 50% Clean White #FFFFFF Login Form */}
      <main className="split-login-right">
        <div className="split-login-form-wrap">
          <div className="split-login-brand">
            <img
              src="/images/logo.png"
              alt="BMS SENTINELAI-X Logo"
              className="split-login-logo"
            />
            <span className="split-login-brand-name">BMS SENTINELAI-X</span>
          </div>

          <h1 className="split-login-heading">Login your account</h1>

          {displayError && (
            <div className="bms-glass-error" role="alert" style={{ marginBottom: 16 }}>
              <AlertCircle size={16} />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="split-login-form" noValidate>
            <div className="split-field">
              <label htmlFor="bms-email" className="split-label">
                Email
              </label>
              <input
                id="bms-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@smartbuilding.com"
                className="split-input"
                required
              />
            </div>

            <div className="split-field">
              <label htmlFor="bms-password" className="split-label">
                Password
              </label>
              <div className="split-password-wrap">
                <input
                  id="bms-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="split-input"
                  required
                />
                <button
                  type="button"
                  className="split-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="split-forgot-row">
              <button
                type="button"
                className="split-forgot-link"
                onClick={() => setForgotOpen(true)}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="split-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'Signing In...' : 'Login'}
            </button>
          </form>

          <p className="split-footer-text">
            Don&apos;t have account?{' '}
            <button
              type="button"
              className="split-register-link"
              onClick={() => setRequestAccessOpen(true)}
            >
              Register now
            </button>
          </p>
        </div>
      </main>

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
      />

      <RequestAccessModal
        open={requestAccessOpen}
        onClose={() => setRequestAccessOpen(false)}
      />
    </div>
  );
};

export default LoginPage;
