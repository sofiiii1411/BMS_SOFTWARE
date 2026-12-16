import React from 'react';
import { ArrowRight, ArrowUpDown, Layout, Lightbulb, Wifi, Wind, Zap } from 'lucide-react';

export const HeroSection: React.FC = () => {
  const scrollToBuilding = () => {
    const el = document.getElementById('infrastructure');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="hero" className="vm-hero">
      <div className="vm-container vm-hero-foreground">
        <div className="vm-hero-grid">
          <div>
            <div className="vm-hero-badge">
              <Zap size={14} strokeWidth={2.2} />
              <span>BMS SENTINELAI-X | SMART BUILDING MANAGEMENT SYSTEM</span>
            </div>

            <h1 className="vm-hero-title">
              <span className="vm-t-blue">Smart</span>{' '}
              <span className="vm-t-violet">Buildings.</span>
              <br />
              <span className="vm-t-orange">
                Simpli<span style={{ marginRight: '0.07em' }}>f</span>ied.
              </span>
            </h1>

            <div className="vm-tagline-row">
              <span className="vm-tagline-bar" aria-hidden="true" />
              <p className="vm-hero-tagline vm-mono">SENSE. ANALYZE. RESPOND. AUTOMATICALLY</p>
              <span className="vm-tagline-bar" aria-hidden="true" />
            </div>

            <p className="vm-hero-desc">
              Intelligent monitoring, connected infrastructure and automated building operations —
              unified in one platform.
            </p>

            <div className="vm-hero-actions">
              <button type="button" className="vm-btn vm-btn-primary" onClick={scrollToBuilding}>
                <span>Explore Building</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                className="vm-btn vm-btn-secondary"
                onClick={() => {
                  const el = document.getElementById('overview');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <span>View Architecture</span>
                <Layout size={15} />
              </button>
            </div>
          </div>

          <div className="vm-hero-image-box" aria-label="BMS SENTINELAI-X Smart Building">
            <img
              src="/images/landing-page.jpg?v=8"
              alt="BMS SENTINELAI-X Smart Building"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
