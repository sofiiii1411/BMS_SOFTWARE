import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Download, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { getDashboardPathForUser } from '../../auth/rbac';

export const BrandMark: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="bms-brand">
    <span className="bms-brand-icon" aria-hidden="true" style={{ overflow: 'hidden', padding: 0, background: '#ffffff' }}>
      <img
        src="/images/logo.jpg"
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', transform: 'scale(1.18)' }}
      />
    </span>
    <div className="bms-brand-text">
      <span className="bms-brand-name">
        SENTINEL <strong>AI-X</strong>
      </span>
      {!compact && <span className="bms-brand-sub">Automated Building Management &amp; Control</span>}
    </div>
  </div>
);

const NAV_LINKS = [
  { href: '#hero', label: 'Home' },
  { href: '#overview', label: 'Overview' },
  { href: '#features', label: 'Features' },
  { href: '#infrastructure', label: 'Infrastructure' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#contact', label: 'Contact' },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      window.alert('To install BMS SENTINELAI-X, use your browser menu (⋮) → "Install app" or "Add to Home Screen".');
    }
  };

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const y = window.scrollY + 130;
      for (let i = NAV_LINKS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_LINKS[i].href.slice(1));
        if (el && el.offsetTop <= y) {
          setActiveHref(NAV_LINKS[i].href);
          return;
        }
      }
      setActiveHref('');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (href: string) => {
    setMobileOpen(false);
    setActiveHref(href);
    const el = document.getElementById(href.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className={`vm-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="vm-container vm-nav-inner">
        <a
          href="#hero"
          className="vm-nav-logo"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setActiveHref('');
          }}
        >
          <BrandMark compact />
        </a>

        <nav className="vm-nav-links" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`vm-nav-link ${activeHref === item.href ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="vm-nav-actions">
          <button
            type="button"
            className="vm-btn vm-btn-secondary vm-btn-sm"
            onClick={handleInstallClick}
          >
            <Download size={14} />
            <span>Install App</span>
          </button>

          {user ? (
            <button
              type="button"
              className="vm-btn vm-btn-primary vm-btn-sm"
              onClick={() => navigate(getDashboardPathForUser(user))}
            >
              <ShieldCheck size={15} />
              <span>Portal</span>
            </button>
          ) : (
            <Link to="/login" className="vm-btn vm-btn-primary vm-btn-sm">
              <span>Sign In</span>
              <ArrowRight size={14} />
            </Link>
          )}

          <button
            type="button"
            className="vm-nav-toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="vm-mobile-drawer" role="dialog" aria-label="Mobile navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
          <Link
            to={user ? getDashboardPathForUser(user) : '/login'}
            className="vm-btn vm-btn-primary"
            style={{ marginTop: 10 }}
            onClick={() => setMobileOpen(false)}
          >
            <span>{user ? 'Open Portal' : 'Sign In'}</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </header>
  );
};
