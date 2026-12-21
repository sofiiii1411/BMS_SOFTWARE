import React, { useCallback, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { BmsSidebar } from '../../components/sidebar/BmsSidebar';
import {
  BuildingManagementView,
  BuildingRouteState,
  formatBuildingHash,
  parseBuildingHash,
} from '../../components/building-management/BuildingManagementView';

export const BuildingManagementPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { floorId, roomId } = useParams<{ floorId?: string; roomId?: string }>();
  const [mobileOpen, setMobileOpen] = useState(false);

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
        {/* Mobile/Tablet hamburger bar */}
        <div className="bm-mobile-header">
          <button
            type="button"
            className="bm-btn"
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
            style={{ minWidth: 44, minHeight: 44 }}
          >
            <Menu size={20} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
            SENTINELAI-X
          </span>
        </div>

        <div style={{ flex: 1, minHeight: 0 }}>
          <BuildingManagementView routeState={routeState} onNavigate={handleNavigate} />
        </div>
      </div>

      <style>{`
        .bm-mobile-header {
          display: none;
          align-items: center;
          gap: 10px;
          padding: 6px 12px;
          background: #ffffff;
          border-bottom: 1px solid #e2e8f0;
          min-height: 48px;
          flex-shrink: 0;
        }
        @media (max-width: 1023px) {
          .bm-mobile-header {
            display: flex;
          }
        }
      `}</style>
    </div>
  );
};
