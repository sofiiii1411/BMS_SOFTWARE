import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { ROLE_LABELS, UserRole } from '../../data/accountsCatalog';
import { BrandMark } from '../../landing-page/components/Navbar';
import { BmsSidebar } from '../../components/sidebar/BmsSidebar';
import { AccountLifecyclePanel } from './AccountLifecyclePanel';
import { AdminBillingPanel } from './AdminBillingPanel';
import '../../login-page/login.css';

interface DashboardPlaceholderProps {
  portalTitle: string;
  portalSubtitle: string;
  expectedRole: UserRole;
}

export const DashboardPlaceholder: React.FC<DashboardPlaceholderProps> = ({
  portalTitle,
  portalSubtitle,
  expectedRole,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const params = useParams();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const scopeLabel = params.roomId
    ? `Room ${params.roomId} (Floor ${Math.floor(Number(params.roomId) / 100)})`
    : params.floorId
      ? `Floor ${params.floorId} (Rooms ${params.floorId}01–${params.floorId}10)`
      : user?.role === 'super_admin' || user?.role === 'building_manager'
        ? 'All 5 Floors · 50 Rooms (101–510)'
        : ROLE_LABELS[expectedRole];

  return (
    <div className="bms-shell-with-sidebar">
      <BmsSidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="bms-shell-main">
        <div className="bms-sb-mobile-bar">
          <button
            type="button"
            className="bms-sb-mobile-trigger"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open BMS navigation sidebar"
          >
            <Menu size={17} />
            <span>Menu</span>
          </button>
          <BrandMark compact />
        </div>

        <div className="bms-portal-shell" style={{ flex: 1 }}>
          <div className="bms-portal-card">
            <div className="bms-portal-top">
              <BrandMark />
              <button type="button" className="bms-btn bms-btn-secondary" onClick={handleLogout}>
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>

            <div className="bms-portal-body">
              <span className="bms-section-tag">Phase 1 Route Verification Shell</span>
              <h1>{portalTitle}</h1>
              <p>{portalSubtitle}</p>

              <div className="bms-portal-meta">
                <div className="bms-portal-meta-item">
                  <span>Authenticated Account</span>
                  <strong>{user?.email}</strong>
                </div>
                <div className="bms-portal-meta-item">
                  <span>Server-Verified Role</span>
                  <strong>{user ? ROLE_LABELS[user.role] : '—'}</strong>
                </div>
                <div className="bms-portal-meta-item">
                  <span>Authorized Scope</span>
                  <strong>{scopeLabel}</strong>
                </div>
                <div className="bms-portal-meta-item">
                  <span>Verification Source</span>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={15} className="bms-icon-emerald" />
                    {user?.verifiedSource}
                  </strong>
                </div>
              </div>
            </div>

            <div className="bms-portal-actions">
              <Link to="/" className="bms-btn bms-btn-secondary">
                <ArrowLeft size={15} />
                <span>Public Landing Page</span>
              </Link>
            </div>

            {user?.role === 'super_admin' && (
              <>
                <AccountLifecyclePanel actorEmail={user.email} />
                <AdminBillingPanel actorEmail={user.email} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
