import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getDashboardPathForUser } from '../auth/rbac';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { RequestAccessModal } from './components/RequestAccessModal';
import './login.css';

const SentinelHexBulbLogo: React.FC = () => (
  <svg
    width="62"
    height="62"
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className="bms-hex-bulb-svg"
  >
    <defs>
      <linearGradient id="bmsHexStroke" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00C4CC" />
        <stop offset="50%" stopColor="#2B7BF6" />
        <stop offset="100%" stopColor="#7D2AE8" />
      </linearGradient>
      <linearGradient id="bmsBulbGrad" x1="22" y1="18" x2="42" y2="46" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00D4FF" />
        <stop offset="55%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#22C55E" />
      </linearGradient>
    </defs>
    {/* Hexagonal Tech Crest */}
    <path
      d="M32 4L55 17.5V46.5L32 60L9 46.5V17.5L32 4Z"
      stroke="url(#bmsHexStroke)"
      strokeWidth="2.6"
      fill="rgba(255,255,255,0.65)"
    />
    {/* Smart Signal Waves */}
    <path
      d="M25.5 17.5C29.2 14.6 34.8 14.6 38.5 17.5"
      stroke="#00B8C4"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M28.2 20.6C30.5 18.8 33.5 18.8 35.8 20.6"
      stroke="#2B7BF6"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Central Lightbulb */}
    <path
      d="M32 23C26.5 23 22 27.3 22 32.6C22 35.9 23.8 38.8 26.5 40.5V44.2C26.5 45.2 27.3 46 28.3 46H35.7C36.7 46 37.5 45.2 37.5 44.2V40.5C40.2 38.8 42 35.9 42 32.6C42 27.3 37.5 23 32 23Z"
      stroke="url(#bmsBulbGrad)"
      strokeWidth="2.2"
      fill="rgba(255,255,255,0.85)"
    />
    {/* Golden Energy Bolt */}
    <path
      d="M33.2 27.5L28.8 33.4H32.2L30.8 38.2L35.2 32.3H31.8L33.2 27.5Z"
      fill="#F59E0B"
    />
    {/* Eco & Circuit Accents */}
    <path d="M16 30H20M15 36H20M44 30H48M44 36H49" stroke="#2B7BF6" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="15" cy="30" r="1.4" fill="#00C4CC" />
    <circle cx="49" cy="36" r="1.4" fill="#22C55E" />
    <path d="M28.5 49H35.5" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const LoginPage: React.FC = () => {
  const { user, firebaseReady, authError, clearAuthError, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [requestAccessOpen, setRequestAccessOpen] = useState(
    searchParams.get('action') === 'request-access'
  );

  // If already authenticated, redirect cleanly to server-verified dashboard route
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
      const verifiedUser = await signIn(trimmedEmail, password, rememberMe);
      const fromPath = (location.state as { from?: string } | null)?.from;
      const defaultPath = getDashboardPathForUser(verifiedUser);
      navigate(fromPath && fromPath.startsWith('/dashboard') ? fromPath : defaultPath, {
        replace: true,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = formError || authError;

  return (
    <div className="bms-login-stage">
      {/* Subtle Floating Back Link */}
      <Link to="/" className="bms-back-glass">
        <ArrowLeft size={15} />
        <span>Back to Home</span>
      </Link>

      <div className="bms-login-outer-frame">
        {/* Left: 4K HD SENTINEL AI-X 5-Floor Building */}
        <img
          src="/images/login-page.jpg?v=3"
          alt="SENTINEL AI-X five-floor intelligent commercial building"
          className="bms-login-stage-bg"
        />
        <div className="bms-login-stage-scrim" aria-hidden="true" />
        <div className="bms-fountain-flow" aria-hidden="true">
          <span className="bms-fountain-jet" />
          <span className="bms-fountain-jet" />
          <span className="bms-fountain-jet" />
          <span className="bms-fountain-jet" />
          <span className="bms-fountain-jet" />
          <span className="bms-fountain-jet" />
        </div>

        {/* Right: Sign-In Card */}
        <main className="bms-login-glass-wrap">
        <div className="bms-login-glass-card">
          <div className="bms-glass-brand-header">
            <img
              src="/images/logo.png"
              alt="SENTINEL AI-X Logo"
              style={{ width: 68, height: 68, objectFit: 'contain', display: 'block', margin: '0 auto 6px' }}
            />
            <div
              className="bms-glass-wordmark"
              style={{
                background: 'linear-gradient(90deg, #e11d48 0%, #f97316 32%, #0ea5e9 65%, #2563eb 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                letterSpacing: '0.26em',
                fontWeight: 800,
              }}
            >
              SENTINEL AI-X
            </div>
            <div
              aria-hidden="true"
              style={{
                width: 56,
                height: 3.5,
                borderRadius: 999,
                background: 'linear-gradient(90deg, #ff3b55 0%, #e83ebd 50%, #2563eb 100%)',
                margin: '10px auto 12px',
              }}
            />
            <h1 className="bms-glass-title">SIGN IN</h1>
          </div>

          {displayError && (
            <div className="bms-form-error" role="alert">
              <AlertCircle size={16} />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bms-glass-form" noValidate>
            <label className="bms-glass-field">
              <span>Email Address</span>
              <div className="bms-glass-input-wrap">
                <Mail size={17} className="bms-glass-input-icon" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder=""
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="bms-glass-field">
              <span>Password</span>
              <div className="bms-glass-input-wrap">
                <Lock size={17} className="bms-glass-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder=""
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="bms-pwd-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <div className="bms-login-row">
              <label className="bms-checkbox bms-glass-check">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="bms-glass-forgot-btn"
                onClick={() => setForgotOpen(true)}
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="bms-glass-login-btn" disabled={submitting}>
              <span>{submitting ? 'AUTHENTICATING...' : 'LOGIN'}</span>
              <span className="bms-login-btn-circle" aria-hidden="true">
                <ArrowRight size={15} strokeWidth={2.5} />
              </span>
            </button>
          </form>

          <div className="bms-glass-footer">
            <span>Need building credentials?</span>
            <button
              type="button"
              className="bms-glass-req-btn"
              onClick={() => setRequestAccessOpen(true)}
            >
              Request Account Access
            </button>
          </div>
        </div>
      </main>
      </div>

      <ForgotPasswordModal
        open={forgotOpen}
        initialEmail={email}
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
