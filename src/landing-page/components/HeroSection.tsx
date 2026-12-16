import React from 'react';
import { ArrowRight, ArrowUpDown, Layout, Lightbulb, Wifi, Wind, Zap } from 'lucide-react';

export const HeroSection: React.FC = () => {
  const scrollToBuilding = () => {
    const el = document.getElementById('infrastructure');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="hero" className="vm-hero">
      <div className="vm-hero-bg-wrap" aria-hidden="true">
        <img
          src="/images/landing-page.jpg?v=4"
          alt="BMS SENTINELAI-X Smart Building"
          className="vm-hero-bg-img"
        />
        <div className="vm-bldg-tag vm-bldg-wifi">
          <Wifi size={14} />
          <span>Wi-Fi Mesh</span>
        </div>
        <div className="vm-bldg-tag vm-bldg-hvac">
          <Wind size={14} />
          <span>HVAC</span>
        </div>
        <div className="vm-bldg-tag vm-bldg-lighting">
          <Lightbulb size={14} />
          <span>Smart Lighting</span>
        </div>
        <div className="vm-bldg-tag vm-bldg-lift">
          <ArrowUpDown size={14} />
          <span>Elevator &amp; Lift</span>
        </div>
      </div>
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

          <div className="vm-stage-spacer" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
};
