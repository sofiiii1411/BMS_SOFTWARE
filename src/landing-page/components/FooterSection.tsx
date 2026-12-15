import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from './Navbar';

export const FooterSection: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer id="contact" className="vm-footer">
      <div className="vm-container">
        <div className="vm-footer-grid">
          <div>
            <BrandMark />
            <p className="vm-footer-desc">
              BMS SENTINELAI-X unifies automated monitoring, suite-level control, and role-verified
              operations across 5 floors and 50 commercial rooms.
            </p>
          </div>

          <div className="vm-footer-col">
            <h4>Quick Navigation</h4>
            <ul>
              <li>
                <a
                  href="#overview"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('overview');
                  }}
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('features');
                  }}
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#infrastructure"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('infrastructure');
                  }}
                >
                  Infrastructure
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('how-it-works');
                  }}
                >
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div className="vm-footer-col">
            <h4>Portal Access</h4>
            <ul>
              <li>
                <Link to="/login">Portal Login</Link>
              </li>
              <li>
                <Link to="/login?action=request-access">Request Account Access</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="vm-footer-bottom">
          <span>&copy; {new Date().getFullYear()} BMS SENTINELAI-X. All rights reserved.</span>
          <span className="vm-mono vm-footer-tagline">
            SENSE. ANALYZE. RESPOND. AUTOMATICALLY.
          </span>
        </div>
      </div>
    </footer>
  );
};
