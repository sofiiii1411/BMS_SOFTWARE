import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';

export const HeroSection: React.FC = () => {
  const [viewMode, setViewMode] = useState<'day' | 'night'>('day');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [scrollDepth, setScrollDepth] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrollDepth(Math.min(window.scrollY * 0.05, 18));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 5.5, ry: x * 7 });
  };

  const scrollToBuilding = () => {
    const el = document.getElementById('infrastructure');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="hero" className="vm-hero">
      <div className="vm-container">
        <div className="vm-hero-grid">
          <div>
            <div className="vm-hero-badge">
              <span className="vm-hero-dot" aria-hidden="true" />
              <span>BMS SENTINELAI-X</span>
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
              <p className="vm-hero-tagline vm-mono">SENSE. ANALYZE. RESPOND. AUTOMATICALLY.</p>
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

              <Link to="/login" className="vm-btn vm-btn-secondary">
                <span>Sign In</span>
              </Link>
            </div>
          </div>

          <div
            className="vm-stage-wrap"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            <div className="vm-stage-shadow" aria-hidden="true" />
            <div
              className="vm-stage-card"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(${scrollDepth * -0.45}px)`,
              }}
            >
              <div className="vm-stage-viewport">
                <img
                  src="/images/building-day.jpg"
                  alt="SENTINEL AI-X five-floor commercial building in daylight"
                  className={`vm-stage-img ${viewMode === 'day' ? 'is-active' : ''}`}
                  style={{ transform: `scale(1.03) translateY(${scrollDepth * 0.35}px)` }}
                />
                <img
                  src="/images/building-night.jpg"
                  alt="SENTINEL AI-X five-floor commercial building illuminated at night"
                  className={`vm-stage-img ${viewMode === 'night' ? 'is-active' : ''}`}
                  style={{ transform: `scale(1.03) translateY(${scrollDepth * 0.35}px)` }}
                />
              </div>

              <div className="vm-stage-bar">
                <div className="vm-stage-spec">
                  <strong>5F Twin-Wing Elevation</strong>
                  <span>50 Suites · Central Lift &amp; Escalator · Smart Parking</span>
                </div>

                <div className="vm-mode-switch" role="group" aria-label="Lighting view switcher">
                  <button
                    type="button"
                    className={`vm-mode-btn ${viewMode === 'day' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('day')}
                  >
                    <Sun size={13} />
                    <span>Daylight</span>
                  </button>
                  <button
                    type="button"
                    className={`vm-mode-btn ${viewMode === 'night' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('night')}
                  >
                    <Moon size={13} />
                    <span>Evening</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
