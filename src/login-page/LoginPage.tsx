import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getDashboardPathForUser } from '../auth/rbac';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { RequestAccessModal } from './components/RequestAccessModal';
import { LoginAiAssistant } from './components/LoginAiAssistant';
import './login.css';

export const LoginPage: React.FC = () => {
  const { user, authError, clearAuthError, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(() => localStorage.getItem('bms_last_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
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
    if (!trimmedEmail || !password) {
      setFormError('Please enter both email and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid BMS email address.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await signIn(trimmedEmail, password, rememberMe);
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
          src="/images/left-side.jpg?v=10"
          alt=""
          className="split-login-hero-img"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', zIndex: 1 }}
        />
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            padding: '20px 24px',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 4 }}>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '0.28em',
                wordSpacing: '0.25em',
                color: '#ffffff',
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              WELCOME BACK
            </div>
            <div
              style={{
                fontFamily: "'Manrope', 'Inter', sans-serif",
                fontSize: 'clamp(30px, 3.5vw, 48px)',
                fontWeight: 900,
                letterSpacing: '0.1em',
                wordSpacing: '0.2em',
                color: '#ffffff',
                lineHeight: 1.1,
              }}
            >
              BMS SENTINELAI-X
            </div>
            <div
              style={{
                marginTop: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
              }}
            >
              <span
                style={{
                  width: 90,
                  height: 1.5,
                  background: 'linear-gradient(90deg, transparent, #38bdf8)',
                }}
              />
              <span
                style={{
                  fontSize: 'clamp(14px, 1.35vw, 17px)',
                  fontWeight: 500,
                  color: '#bfdbfe',
                  letterSpacing: '0.1em',
                  wordSpacing: '0.18em',
                }}
              >
                Smart Building Management System
              </span>
              <span
                style={{
                  width: 90,
                  height: 1.5,
                  background: 'linear-gradient(90deg, #38bdf8, transparent)',
                }}
              />
            </div>
          </div>

          <img
            src="/images/left-building.png?v=2"
            alt="BMS SENTINELAI-X Smart Building"
            style={{
              maxWidth: '82%',
              maxHeight: '72vh',
              objectFit: 'contain',
              display: 'block',
              marginTop: -18,
              marginBottom: -18,
            }}
          />

          <div style={{ textAlign: 'center', marginTop: -12 }}>
            <div
              style={{
                fontFamily: "'Manrope', 'Inter', sans-serif",
                fontSize: 'clamp(18px, 2.1vw, 28px)',
                fontWeight: 800,
                color: '#ffffff',
                letterSpacing: '0.12em',
                wordSpacing: '0.22em',
              }}
            >
              SMART. SECURE. SUSTAINABLE.
            </div>
            <div
              style={{
                marginTop: 4,
                fontSize: 'clamp(12px, 1.15vw, 15px)',
                fontWeight: 500,
                color: '#ffffff',
                letterSpacing: '0.18em',
                wordSpacing: '0.22em',
              }}
            >
              BUILDINGS THAT THINK. FUTURES THAT EVOLVE.
            </div>
          </div>
        </div>
      </div>

      {/* Right Half: 50% Clean White #FFFFFF Login Form */}
      <main className="split-login-right">
        <div className="split-login-form-wrap">
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <img
              src="/images/logo.png"
              alt="SENTINEL AI-X Logo"
              style={{ width: 82, height: 82, objectFit: 'contain', display: 'block', margin: '0 auto 12px' }}
            />
            <div
              style={{
                background: 'linear-gradient(90deg, #00cfe8, #087bff, #4346c8, #7c3aed, #ec4899, #00cfe8)',
                backgroundSize: '300% 100%',
                animation: 'bmsWordmarkFlow 4s ease infinite',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: 17,
                fontWeight: 800,
                letterSpacing: '0.52em',
                wordSpacing: '0.6em',
                textTransform: 'uppercase',
              }}
            >
              SENTINEL AI<span className="rs-hyphen">-</span>X
            </div>
            <div
              aria-hidden="true"
              style={{
                width: 64,
                height: 3.5,
                borderRadius: 999,
                background: 'linear-gradient(90deg, #ec4899 0%, #8b5cf6 50%, #0ea5e9 100%)',
                margin: '12px auto 14px',
              }}
            />
            <h1
              style={{
                margin: 0,
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: 38,
                fontWeight: 800,
                color: '#0f172a',
                letterSpacing: '0.04em',
              }}
            >
              SIGN IN
            </h1>
          </div>

          {displayError && (
            <div
              role="alert"
              style={{
                marginBottom: 16,
                padding: '12px 16px',
                borderRadius: 10,
                background: '#fef2f2',
                color: '#ef4444',
                fontSize: 13.5,
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="split-login-form" noValidate>
            <div className="split-field">
              <label htmlFor="bms-email" className="split-label">
                Email Address
              </label>
              <div className="bms-glass-input-wrap">
                <Mail size={16} className="bms-glass-input-icon" />
                <input
                  id="bms-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder=""
                  className="bms-glass-input"
                  required
                />
              </div>
            </div>

            <div className="split-field">
              <label htmlFor="bms-password" className="split-label">
                Password
              </label>
              <div className="bms-glass-input-wrap" style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
                <Lock size={16} className="bms-glass-input-icon" />
                <input
                  id="bms-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder=""
                  className="bms-glass-input"
                  style={{ paddingRight: 40 }}
                  required
                />
                <button
                  type="button"
                  className="bms-glass-eye"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    padding: 4,
                    color: '#64748b',
                    display: 'inline-flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: '#4346c8', width: 15, height: 15 }}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                className="split-forgot-link"
                onClick={() => setForgotOpen(true)}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 6,
                width: '100%',
                height: 48,
                borderRadius: 12,
                border: 'none',
                background: '#4346c8',
                color: '#ffffff',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: '0.08em',
                cursor: 'pointer',
                boxShadow: '0 10px 24px rgba(67, 70, 200, 0.28)',
              }}
            >
              {submitting ? 'SIGNING IN...' : 'LOGIN'}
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
        onClose={() => {
          setRequestAccessOpen(false);
          const last = localStorage.getItem('bms_last_email');
          if (last) setEmail(last);
        }}
      />
      <LoginAiAssistant />
    </div>
  );
};

export default LoginPage;
