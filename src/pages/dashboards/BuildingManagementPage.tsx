import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Menu, Moon, Sparkles, Sun } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { BmsSidebar } from '../../components/sidebar/BmsSidebar';
import { SentinelAiChatbotModal } from '../../components/chatbot/SentinelAiChatbotModal';
import {
  BuildingManagementView,
  BuildingRouteState,
  formatBuildingHash,
  parseBuildingHash,
} from '../../components/building-management/BuildingManagementView';

export const BuildingManagementPage: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { floorId, roomId } = useParams<{ floorId?: string; roomId?: string }>();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('bms_theme') === 'dark');
  const [istTime, setIstTime] = useState('');

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('bms_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  useEffect(() => {
    const formatIst = () => {
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-GB', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timeStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Kolkata',
        hour12: true,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setIstTime(`${dateStr} • ${timeStr} IST`);
    };
    formatIst();
    const timer = window.setInterval(formatIst, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const deriveInitialState = useCallback((): BuildingRouteState => {
    if (window.location.hash) {
      return parseBuildingHash(window.location.hash);
    }
    if (roomId) {
      const r = Number(roomId);
      const f = Math.floor(r / 100);
      if (f >= 1 && f <= 5) return { view: 'room', floorNumber: f, roomNumber: r };
    }
    if (floorId) {
      const f = Number(floorId);
      if (f >= 1 && f <= 5) return { view: 'floor', floorNumber: f };
    }
    return { view: 'overview-building' };
  }, [floorId, roomId]);

  const [routeState, setRouteState] = useState<BuildingRouteState>(deriveInitialState);

  // Sync when URL pathname or hash changes
  useEffect(() => {
    setRouteState(deriveInitialState());
  }, [location.pathname, location.hash, deriveInitialState]);

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseBuildingHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNavigate = (next: BuildingRouteState) => {
    setRouteState(next);
    setMobileOpen(false);
    const hash = formatBuildingHash(next);
    if (user?.role === 'room_user' && next.view !== 'room') {
      return;
    }
    if (next.view === 'room') {
      navigate(`/dashboard/room/${next.roomNumber}${hash}`);
    } else if (next.view === 'floor') {
      navigate(`/dashboard/floor/${next.floorNumber}${hash}`);
    } else {
      navigate(`/dashboard/manager${hash}`);
    }
  };

  const headerControls = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        title={darkMode ? 'Light theme' : 'Dark theme'}
        style={{
          width: 34,
          height: 34,
          borderRadius: 8,
          border: '1px solid #e2e8f0',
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
          padding: '6px 14px',
          borderRadius: 8,
          border: 'none',
          background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
          color: '#ffffff',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
          minHeight: 34,
        }}
      >
        <Sparkles size={14} />
        AI Chatbot
      </button>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          background: darkMode ? '#1e293b' : '#f8fafc',
          color: darkMode ? '#f8fafc' : '#1e293b',
          fontSize: 12,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          minHeight: 34,
          whiteSpace: 'nowrap',
        }}
      >
        <Clock size={14} color="#2563eb" />
        <span>{istTime}</span>
      </div>
    </div>
  );

  return (
    <div
      className={darkMode ? 'bm-theme-dark' : 'bm-theme-light'}
      style={{
        display: 'flex',
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        background: darkMode ? '#0f172a' : '#f8fafc',
      }}
    >
      <BmsSidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      {chatbotOpen && (
        <SentinelAiChatbotModal user={user} onClose={() => setChatbotOpen(false)} />
      )}

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ flex: 1, minHeight: 0 }}>
          <BuildingManagementView
            routeState={routeState}
            onNavigate={handleNavigate}
            userRole={user?.role}
            rightControls={headerControls}
            onOpenMobileMenu={() => setMobileOpen(true)}
          />
        </div>
      </div>

      <style>{`
        .bm-mobile-only-btn {
          display: none;
        }
        @media (max-width: 1023px) {
          .bm-mobile-only-btn {
            display: inline-flex;
          }
        }
        /* Light-mode defaults for room card semantic classes */
        .bm-room-card-title {
          font-weight: 700;
          font-size: 13px;
          color: #0f172a;
        }
        .bm-room-card-meta {
          font-size: 11px;
          color: #334155;
          line-height: 1.4;
        }
        .bm-room-status {
          font-size: 11px;
          font-weight: 600;
        }
        .bm-room-status.is-active { color: #0284c7; }
        .bm-room-status.is-booked { color: #dc2626; font-weight: 700; margin-bottom: 2px; }
        .bm-room-status.is-available { color: #047857; }
        .bm-room-status.is-unavailable { color: #64748b; }
        .bm-pay-ok { color: #047857; font-weight: 700; }
        .bm-pay-pending { color: #b45309; font-weight: 700; }
        .bm-room-card-creds {
          margin-top: 6px;
          padding-top: 6px;
          border-top: 1px solid #e2e8f0;
          font-size: 10.5px;
          color: #475569;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        /* Complete Dark Mode Theme */
        .bm-theme-dark {
          background: #141417 !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bm-shell {
          background: #141417 !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bm-topbar {
          background: #1c1c21 !important;
          border-color: #2e2e36 !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bms-sidebar,
        .bm-theme-dark .bms-sb-nav,
        .bm-theme-dark .bms-sb-scroll,
        .bm-theme-dark .bms-sb-body,
        .bm-theme-dark .bms-sb-footer {
          background: #18181b !important;
          border-color: #2e2e36 !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bms-sb-header {
          background: #18181b !important;
          border-bottom-color: #2e2e36 !important;
        }
        .bm-theme-dark .bms-sb-section-btn,
        .bm-theme-dark .bms-sb-subitem-btn,
        .bm-theme-dark .bms-sb-floor-btn,
        .bm-theme-dark .bms-sb-room-btn {
          color: #e4e4e7 !important;
          background: transparent !important;
        }
        .bm-theme-dark .bms-sb-section-btn:hover,
        .bm-theme-dark .bms-sb-subitem-btn:hover,
        .bm-theme-dark .bms-sb-floor-btn:hover,
        .bm-theme-dark .bms-sb-room-btn:hover {
          background: #27272a !important;
          border-color: #3f3f46 !important;
          color: #ffffff !important;
        }
        .bm-theme-dark .bms-sb-section-btn.active {
          background: #2b2140 !important;
          border-color: #6d28d9 !important;
          color: #e9d5ff !important;
        }
        .bm-theme-dark .bms-sb-subitem-btn.active,
        .bm-theme-dark .bms-sb-floor-btn.active,
        .bm-theme-dark .bms-sb-room-btn.active {
          background: #2b2140 !important;
          border-color: #7c3aed !important;
          color: #f5f3ff !important;
        }
        .bm-theme-dark .bms-sb-section-icon,
        .bm-theme-dark .bms-sb-subitem-icon,
        .bm-theme-dark .bms-sb-chevron,
        .bm-theme-dark .bms-sb-collapse-btn {
          color: #d4d4d8 !important;
        }
        .bm-theme-dark .bms-sb-section-btn.active .bms-sb-section-icon,
        .bm-theme-dark .bms-sb-floor-btn.active .bms-sb-floor-label,
        .bm-theme-dark .bms-sb-room-btn.active .bms-sb-room-name {
          color: #e9d5ff !important;
        }
        .bm-theme-dark .bms-sb-floor-range {
          color: #a1a1aa !important;
        }
        .bm-theme-dark .bms-sb-floor-list,
        .bm-theme-dark .bms-sb-room-list {
          background: transparent !important;
          border: none !important;
          border-radius: 0 !important;
        }
        .bm-theme-dark .bms-sb-room-badge {
          background: #27272a !important;
          color: #e4e4e7 !important;
        }
        .bm-theme-dark .bms-sb-room-btn:hover .bms-sb-room-badge {
          background: #3b2d5a !important;
          color: #e9d5ff !important;
        }
        .bm-theme-dark .bms-sb-room-btn.active .bms-sb-room-badge {
          background: #7c3aed !important;
          color: #ffffff !important;
        }
        .bm-theme-dark .bms-sb-user-footer,
        .bm-theme-dark .bms-sidebar > div:last-child {
          background: #18181b !important;
          border-top-color: #2e2e36 !important;
        }
        .bm-theme-dark .bms-sb-user-name {
          color: #ffffff !important;
        }
        .bm-theme-dark .bms-sb-user-email {
          color: #d4d4d8 !important;
        }
        .bm-theme-dark .bms-sb-logout-btn,
        .bm-theme-dark .bms-sidebar > div:last-child button {
          background: #27272a !important;
          border: 1px solid #3f3f46 !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bm-btn {
          background: #27272a !important;
          border-color: #3f3f46 !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bm-room-card {
          background: #1e1e24 !important;
          border-color: #32323c !important;
          color: #f4f4f5 !important;
        }
        .bm-theme-dark .bm-room-card-title,
        .bm-theme-dark .bm-room-num,
        .bm-theme-dark .bm-floor-heading,
        .bm-theme-dark .bm-breadcrumb-current {
          color: #f8fafc !important;
        }
        .bm-theme-dark .bm-room-name {
          color: #cbd5e1 !important;
        }
        .bm-theme-dark .bm-room-card-meta {
          color: #e2e8f0 !important;
        }
        .bm-theme-dark .bm-room-card-meta strong,
        .bm-theme-dark .bm-room-card-creds strong {
          color: #f8fafc !important;
        }
        .bm-theme-dark .bm-room-status.is-active { color: #38bdf8 !important; }
        .bm-theme-dark .bm-room-status.is-booked { color: #f87171 !important; }
        .bm-theme-dark .bm-room-status.is-available { color: #34d399 !important; }
        .bm-theme-dark .bm-room-status.is-unavailable { color: #a1a1aa !important; }
        .bm-theme-dark .bm-pay-ok { color: #34d399 !important; }
        .bm-theme-dark .bm-pay-pending { color: #fbbf24 !important; }
        .bm-theme-dark .bm-room-card-creds {
          border-top-color: #32323c !important;
          color: #cbd5e1 !important;
        }
      `}</style>
    </div>
  );
};
