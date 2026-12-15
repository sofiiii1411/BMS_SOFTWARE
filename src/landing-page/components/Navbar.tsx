import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { getDashboardPathForUser } from '../../auth/rbac';

export const BrandMark: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="bms-brand">
    <span className="bms-brand-icon" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="vmNavHex" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00CFE8" />
            <stop offset="50%" stopColor="#087BFF" />
            <stop offset="100%" stopColor="#873CFF" />
          </linearGradient>
        </defs>
        <path
          d="M32 5L54 18V46L32 59L10 46V18L32 5Z"
          stroke="url(#vmNavHex)"
          strokeWidth="3.2"
          fill="rgba(255,255,255,0.85)"
        />
        <path
          d="M23 44V29L30 25V44M30 44V20L38 24V44M38 44V31L44 34V44M19 44H45"
          stroke="#252525"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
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
  { href: '#overview', label: 'Overview' },
  { href: '#features', label: 'Features' },
  { href: '#infrastructure', label: 'Infrastructure' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#contact', label: 'Contact' },
];

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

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
