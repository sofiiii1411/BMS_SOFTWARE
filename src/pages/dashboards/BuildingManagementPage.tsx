import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Menu, Sparkles } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { BmsSidebar } from '../../components/sidebar/BmsSidebar';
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
  const [istTime, setIstTime] = useState('');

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
      const timeStr = now.toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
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
    if (next.view === 'room') {
      navigate(`/dashboard/room/${next.roomNumber}${hash}`);
    } else if (next.view === 'floor') {
      navigate(`/dashboard/floor/${next.floorNumber}${hash}`);
    } else {
      navigate(`/dashboard/manager${hash}`);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        background: '#f8fafc',
      }}
    >
      <BmsSidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Top bar with mobile menu + AI Chatbot & IST Time */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '6px 14px',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            minHeight: 48,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="bm-btn bm-mobile-only-btn"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              style={{ minWidth: 44, minHeight: 44 }}
            >
              <Menu size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => navigate('/dashboard/manager')}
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
                background: '#f8fafc',
                color: '#1e293b',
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
        </div>

        <div style={{ flex: 1, minHeight: 0 }}>
          <BuildingManagementView
            routeState={routeState}
            onNavigate={handleNavigate}
            userRole={user?.role}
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
      `}</style>
    </div>
  );
};
