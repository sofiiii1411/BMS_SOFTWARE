import React from 'react';

export const AboutSection: React.FC = () => {
  return (
    <section id="overview" className="vm-sec-cyan-peach">
      <div className="vm-container vm-reveal">
        <div className="vm-about-grid">
          <div>
            <span className="vm-kicker vm-t-cyan">About SENTINEL AI-X</span>
            <h2 className="vm-h2 vm-about-h2">
              <span className="vm-line-nowrap">
                Every room <span className="vm-t-blue">connected.</span>
              </span>
              <span className="vm-line-nowrap">
                Every floor <span className="vm-t-violet">in control.</span>
              </span>
            </h2>
            <p className="vm-lead">
              BMS SENTINELAI-X connects building infrastructure, rooms, devices and operations
              through centralized intelligent management.
            </p>

            <div className="vm-about-metrics">
              <div className="vm-about-metric">
                <strong className="vm-t-blue">5 Floors</strong>
                <span>Connected levels 1F–5F</span>
              </div>
              <div className="vm-about-metric">
                <strong className="vm-t-violet">50 Suites</strong>
                <span>10 private rooms per floor</span>
              </div>
              <div className="vm-about-metric">
                <strong className="vm-t-orange">60 Roles</strong>
                <span>Verified role-based access</span>
              </div>
            </div>
          </div>

          <div className="vm-about-frame">
            <img
              src="/images/about-building.jpg"
              alt="Modern commercial smart building with glass facade and fountain"
            />
            <div className="vm-about-caption">
              <strong>Architectural Elevation</strong>
              <span className="vm-mono">Central Atrium · Twin Curved Glass Wings</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
