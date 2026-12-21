import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { getDashboardPathForUser } from '../../auth/rbac';
import { BrandMark } from '../../landing-page/components/Navbar';
import '../../login-page/login.css';

export const UnauthorizedPage: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as { reason?: string; attemptedPath?: string } | null) || {};

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="bms-portal-shell">
      <div className="bms-portal-card bms-portal-card--animated">
        <div className="bms-portal-top">
          <BrandMark />
          {user && (
            <button type="button" className="bms-btn bms-btn-secondary" onClick={handleLogout}>
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          )}
        </div>

        <div className="bms-portal-body">
          <div className="bms-form-error" role="alert" style={{ marginTop: 0, marginBottom: 18 }}>
            <ShieldAlert size={18} />
            <span>
              <strong>Unauthorized Access Blocked</strong> —{' '}
              {state.reason || 'You do not have permission to access the requested building area.'}
            </span>
          </div>

          <h1>Access Restricted</h1>
          <p>
            BMS SENTINELAI-X enforces strict role, floor, and room boundaries via authenticated
            claims and Firestore Security Rules.
            {state.attemptedPath ? ` Attempted route: ${state.attemptedPath}` : ''}
          </p>
        </div>

        <div className="bms-portal-actions">
          {user ? (
            <button
              type="button"
              className="bms-btn bms-btn-primary"
              onClick={() => navigate(getDashboardPathForUser(user), { replace: true })}
            >
              Return to Authorized Portal
            </button>
          ) : (
            <Link to="/login" className="bms-btn bms-btn-primary">
              Go to Login
            </Link>
          )}
          <Link to="/" className="bms-btn bms-btn-secondary">
            <ArrowLeft size={15} />
            <span>Landing Page</span>
          </Link>
        </div>
      </div>
      <style>{`
        .bms-portal-card--animated {
          position: relative;
          border: 2px solid transparent;
          background:
            linear-gradient(#ffffff, #ffffff) padding-box,
            linear-gradient(120deg, #00c4cc, #2563eb, #7d2ae8, #00c4cc) border-box;
          background-size: 100% 100%, 240% 240%;
          animation: bmsPortalBorderFlow 5s ease infinite;
        }
        @keyframes bmsPortalBorderFlow {
          0% { background-position: 0 0, 0% 50%; }
          50% { background-position: 0 0, 100% 50%; }
          100% { background-position: 0 0, 0% 50%; }
        }
        .bms-portal-card--animated .bms-brand-icon {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          width: 48px !important;
          height: 48px !important;
        }
        .bms-portal-card--animated .bms-brand-title {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-variant-numeric: lining-nums;
        }
      `}</style>
    </div>
  );
};
