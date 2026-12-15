import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const FinalCtaSection: React.FC = () => {
  return (
    <section className="vm-cta-section">
      <div className="vm-container vm-reveal">
        <div className="vm-cta-card">
          <div className="vm-cta-copy">
            <h2>
              Experience <span className="vm-t-grad">Intelligent</span> Building Management.
            </h2>
            <p>One connected platform. Every floor. Every system.</p>
          </div>

          <div className="vm-cta-actions">
            <Link to="/login?action=request-access" className="vm-btn vm-btn-primary">
              <span>Access SENTINEL AI-X</span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/login" className="vm-btn vm-btn-secondary">
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
