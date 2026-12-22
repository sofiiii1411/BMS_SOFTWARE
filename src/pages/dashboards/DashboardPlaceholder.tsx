import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock, LogOut, Menu, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { ROLE_LABELS, UserRole } from '../../data/accountsCatalog';
import { BrandMark } from '../../landing-page/components/Navbar';
import { BmsSidebar } from '../../components/sidebar/BmsSidebar';
import { AccountLifecyclePanel } from './AccountLifecyclePanel';
import { AdminBillingPanel } from './AdminBillingPanel';
import { AdministrationSubView, AdminTabKey } from './AdministrationSubView';
import { ReportsSubView, ReportTabKey } from './ReportsSubView';
import { SectionSubView, SectionTabKey } from './SectionSubView';
import { SentinelAiChatbotModal } from '../../components/chatbot/SentinelAiChatbotModal';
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
  const [searchParams] = useSearchParams();
  const adminTab = (searchParams.get('tab') as AdminTabKey | null) || 'users';
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('bms_theme') === 'dark');
  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('bms_theme', next ? 'dark' : 'light');
      return next;
    });
  };
  const [fanOn, setFanOn] = useState(true);
  const [lightsOn, setLightsOn] = useState(true);
  const [istNow, setIstNow] = useState(() => new Date());

  useEffect(() => {
    const t = window.setInterval(() => setIstNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const istFormatted = `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(istNow)} • ${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(istNow)} IST`;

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

  const isSubTabActive = Boolean(searchParams.get('tab'));

  return (
    <div className={`bms-shell-with-sidebar ${darkMode ? 'bm-theme-dark' : ''}`}>
      <BmsSidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {chatbotOpen && (
        <SentinelAiChatbotModal
          user={user}
          onClose={() => setChatbotOpen(false)}
        />
      )}

      <div className="bms-shell-main">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '10px 18px',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            flexShrink: 0,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar sections"
              title="Open sidebar"
              style={{
                width: 36,
                height: 36,
                borderRadius: 9,
                border: darkMode ? '1px solid #3f3f46' : '1px solid #cbd5e1',
                background: darkMode ? '#27272a' : '#ffffff',
                color: darkMode ? '#f4f4f5' : '#0f172a',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Menu size={18} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5 }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>
                {adminTab.startsWith('dash-')
                  ? 'Dashboard'
                  : adminTab.startsWith('bm-')
                  ? 'Building Management'
                  : adminTab.startsWith('dev-')
                  ? 'Devices & Systems'
                  : adminTab.startsWith('ops-')
                  ? 'Operations'
                  : adminTab.startsWith('rep-')
                  ? 'Reports & Analytics'
                  : 'Administration'}
              </span>
              <span style={{ color: '#94a3b8' }}>›</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>
                {(() => {
                  const labels: Record<string, string> = {
                    'dash-live-monitoring': 'Live Monitoring',
                    'dash-active-alerts': 'Active Alerts',
                    'dash-recent-activities': 'Recent Activities',
                    'bm-room-management': 'Room Management',
                    'bm-room-monitoring': 'Room Monitoring',
                    'rep-building': 'Building Reports',
                    'rep-floor': 'Floor Reports',
                    'rep-room': 'Room Reports',
                    'rep-device': 'Device Reports',
                    'rep-energy': 'Energy Reports',
                    'rep-environmental': 'Environmental Reports',
                    'rep-fault-performance': 'Fault & Performance Reports',
                    users: 'User Management',
                    roles: 'Role & Permissions',
                    devices: 'Device Configuration',
                    system: 'System Configuration',
                    audit: 'Audit Logs',
                  };
                  return labels[adminTab] || portalTitle;
                })()}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                border: '1px solid #cbd5e1',
                background: darkMode ? '#1e293b' : '#ffffff',
                color: darkMode ? '#f8fafc' : '#334155',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setChatbotOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(90deg, #1d4ed8, #7c3aed)',
                color: '#ffffff',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Sparkles size={14} />
              <span>AI Chatbot</span>
            </button>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                color: '#0f172a',
                fontSize: 12.5,
                fontWeight: 600,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              <Clock size={14} style={{ color: '#2563eb' }} />
              <span>{istFormatted}</span>
            </div>
          </div>
        </div>

        <div className="bms-portal-shell" style={{ flex: 1 }}>
          <div className="bms-portal-card">
            {!isSubTabActive && user?.role !== 'super_admin' && (
            <>
            <div className="bms-portal-body">
              <span className="bms-section-tag">Phase 1 Route Verification Shell</span>
              <h1>{portalTitle}</h1>
              <p>{portalSubtitle}</p>

              {user?.role === 'room_user' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginTop: 8 }}>
                  <div style={{ padding: 16, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ASSIGNED ROOM</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                      Room {user.assignedRoom} · Floor {user.assignedFloor}
                    </div>
                  </div>
                  <div style={{ padding: 16, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>LIGHTS</div>
                    <button
                      type="button"
                      onClick={() => setLightsOn((v) => !v)}
                      style={{ marginTop: 8, padding: '6px 14px', borderRadius: 8, border: 'none', background: lightsOn ? '#16a34a' : '#94a3b8', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {lightsOn ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div style={{ padding: 16, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>FAN / HVAC</div>
                    <button
                      type="button"
                      onClick={() => setFanOn((v) => !v)}
                      style={{ marginTop: 8, padding: '6px 14px', borderRadius: 8, border: 'none', background: fanOn ? '#0284c7' : '#94a3b8', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {fanOn ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div style={{ padding: 16, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>ROOM TELEMETRY</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginTop: 6 }}>
                      24.2 °C · 0.42 kW
                    </div>
                  </div>
                </div>
              ) : (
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
              )}
            </div>

            <div className="bms-portal-actions">
              <Link to="/" className="bms-btn bms-btn-secondary">
                <ArrowLeft size={15} />
                <span>Public Landing Page</span>
              </Link>
            </div>
            </>
            )}

            {(adminTab.startsWith('dash-') ||
              adminTab.startsWith('bm-') ||
              adminTab.startsWith('dev-') ||
              adminTab.startsWith('ops-')) && (
              <SectionSubView tab={adminTab as SectionTabKey} />
            )}

            {(user?.role === 'super_admin' || user?.role === 'building_manager') &&
              !adminTab.startsWith('dash-') &&
              !adminTab.startsWith('bm-') &&
              !adminTab.startsWith('dev-') &&
              !adminTab.startsWith('ops-') && (
                adminTab.startsWith('rep-') ? (
                  <ReportsSubView tab={adminTab as ReportTabKey} />
                ) : adminTab === 'users' ? (
                  <>
                    <AccountLifecyclePanel actorEmail={user.email} />
                    <AdminBillingPanel actorEmail={user.email} />
                  </>
                ) : (
                  <AdministrationSubView tab={adminTab} />
                )
              )}
          </div>
        </div>
      </div>
    </div>
  );
};
