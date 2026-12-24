import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Menu, Search, X } from 'lucide-react';
import {
  BUILDING_FLOORS,
  BuildingRoomInfo,
  getRoomAspectRatio,
  getRoomName,
  getRoomTourUrl,
} from '../../data/buildingDirectory';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';
import { ROOM_HD_IMAGES } from '../../data/roomHdImages';
import './buildingManagement.css';

export type BuildingRouteState =
  | { view: 'overview-building' }
  | { view: 'overview-rooms' }
  | { view: 'floor'; floorNumber: number }
  | { view: 'room'; floorNumber: number; roomNumber: number };

export function parseBuildingHash(hash: string): BuildingRouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned || cleaned === 'overview') {
    return { view: 'overview-building' };
  }
  if (cleaned === 'overview/rooms') {
    return { view: 'overview-rooms' };
  }
  const roomMatch = cleaned.match(/^floor\/(\d)\/room\/(\d{3})$/);
  if (roomMatch) {
    const floorNumber = Number(roomMatch[1]);
    const roomNumber = Number(roomMatch[2]);
    if (floorNumber >= 1 && floorNumber <= 5 && Math.floor(roomNumber / 100) === floorNumber) {
      return { view: 'room', floorNumber, roomNumber };
    }
  }
  const floorMatch = cleaned.match(/^floor\/(\d)$/);
  if (floorMatch) {
    const floorNumber = Number(floorMatch[1]);
    if (floorNumber >= 1 && floorNumber <= 5) {
      return { view: 'floor', floorNumber };
    }
  }
  return { view: 'overview-building' };
}

export function formatBuildingHash(state: BuildingRouteState): string {
  switch (state.view) {
    case 'overview-building':
      return '#/overview';
    case 'overview-rooms':
      return '#/overview/rooms';
    case 'floor':
      return `#/floor/${state.floorNumber}`;
    case 'room':
      return `#/floor/${state.floorNumber}/room/${state.roomNumber}`;
  }
}

interface BuildingManagementViewProps {
  routeState: BuildingRouteState;
  onNavigate: (next: BuildingRouteState) => void;
  userRole?: string;
  rightControls?: React.ReactNode;
  onOpenMobileMenu?: () => void;
}

export const BuildingManagementView: React.FC<BuildingManagementViewProps> = ({
  routeState,
  onNavigate,
  userRole,
  rightControls,
  onOpenMobileMenu,
}) => {
  const isFloorScoped = userRole === 'floor_manager';
  const isRoomScoped = userRole === 'room_user';
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [editingExpiryRoom, setEditingExpiryRoom] = useState<number | null>(null);
  const [customExpiryValue, setCustomExpiryValue] = useState('');
  const contentRef = useRef<HTMLDivElement | null>(null);
  const buildingIframeRef = useRef<HTMLIFrameElement | null>(null);
  const tourIframeRef = useRef<HTMLIFrameElement | null>(null);

  const activeRoomNumber = routeState.view === 'room' ? routeState.roomNumber : null;
  const [dynamicAspect, setDynamicAspect] = useState<number | null>(null);
  const [containerSize, setContainerSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Reset dynamic aspect whenever room changes
  useEffect(() => {
    if (activeRoomNumber !== null) {
      setDynamicAspect(getRoomAspectRatio(activeRoomNumber));
    } else {
      setDynamicAspect(null);
    }
  }, [activeRoomNumber]);

  // Measure content area on resize / orientationchange
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const updateSize = () => {
      setContainerSize({
        w: el.clientWidth,
        h: el.clientHeight,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, [routeState.view, activeRoomNumber]);

  // Listen for postMessage({ tourAspect }) from rooms 402 / 403
  useEffect(() => {
    if (activeRoomNumber === null) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.source !== tourIframeRef.current?.contentWindow) return;
      const aspect = event.data?.tourAspect;
      if (typeof aspect === 'number' && aspect > 0.3 && aspect < 5) {
        setDynamicAspect(aspect);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [activeRoomNumber]);

  const filteredFloors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return BUILDING_FLOORS;
    return BUILDING_FLOORS.map((floor) => ({
      ...floor,
      rooms: floor.rooms.filter(
        (r) =>
          String(r.roomNumber).includes(q) || r.name.toLowerCase().includes(q)
      ),
    })).filter((floor) => floor.rooms.length > 0);
  }, [searchQuery]);

  const canManageRooms =
    userRole === 'floor_manager' ||
    userRole === 'super_admin' ||
    userRole === 'building_manager';

  const BOOKABLE_ROOMS = new Set([201, 202, 203, 207, 208, 401, 402, 403, 501]);
  const UTILITY_ONLY_ROOMS = new Set([106, 110]);

  const renderRoomCard = (room: BuildingRoomInfo) => {
    const isActive = activeRoomNumber === room.roomNumber;
    const isUtilityOnly = UTILITY_ONLY_ROOMS.has(room.roomNumber);
    const isBookable = !isUtilityOnly && BOOKABLE_ROOMS.has(room.roomNumber);
    const payments = offlineSqliteDb.getPaymentRecords();
    const roomPayment = isBookable ? payments.find((p) => p.roomNumber === room.roomNumber) : undefined;
    const bookedUser = isBookable ? offlineSqliteDb.getActiveBookedUserForRoom(room.roomNumber) : null;
    const isBooked = isBookable && Boolean(bookedUser || roomPayment);
    const roomEmail = `room${room.roomNumber}@sentinelai-x.com`;
    const roomUser = offlineSqliteDb.selectUserByEmail(roomEmail);
    const roomPassword = roomUser?.password ?? 'Sobia123@';
    const backdropUrl = ROOM_HD_IMAGES[room.roomNumber] || `/virtual-tour-site/backdrops/${room.roomNumber}.jpg`;
    void refreshTick;

    return (
      <div
        key={`${room.roomNumber}-${refreshTick}`}
        className={`bm-room-card ${isActive ? 'is-active' : ''}`}
        style={{ padding: 0, overflow: 'hidden', cursor: 'pointer' }}
        onClick={() =>
          onNavigate({
            view: 'room',
            floorNumber: room.floorNumber,
            roomNumber: room.roomNumber,
          })
        }
      >
        <div style={{ width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', background: '#e2e8f0', position: 'relative' }}>
          <img
            src={backdropUrl}
            alt={`Room ${room.roomNumber} - ${room.name}`}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', imageRendering: 'auto' }}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <span
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'rgba(15, 23, 42, 0.78)',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {room.roomNumber}
          </span>
          <span
            className="bm-room-open"
            style={{ position: 'absolute', top: 8, right: 8 }}
          >
            Open
          </span>
        </div>

        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="bm-room-card-title">{room.name}</div>
          {isUtilityOnly ? (
            <div className="bm-room-status is-active">Status: Active</div>
          ) : isBooked ? (
            <div className="bm-room-card-meta">
              <div className="bm-room-status is-booked">Status: Booked</div>
              <div><strong>Owner:</strong> {bookedUser?.displayName || roomPayment?.customerName || 'N/A'}</div>
              <div><strong>Email:</strong> {bookedUser?.email || roomPayment?.customerEmail || 'N/A'}</div>
              {bookedUser?.password && (
                <div><strong>Password:</strong> {bookedUser.password}</div>
              )}
              {(bookedUser?.access_started_at || bookedUser?.access_expires_at) && (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginTop: 6,
                    fontSize: 10,
                    border: '1px solid rgba(148, 163, 184, 0.35)',
                  }}
                >
                  <tbody>
                    <tr>
                      <td style={{ padding: '3px 6px', fontWeight: 700, borderBottom: '1px solid rgba(148, 163, 184, 0.25)' }}>
                        Booked
                      </td>
                      <td style={{ padding: '3px 6px', borderBottom: '1px solid rgba(148, 163, 184, 0.25)' }}>
                        {bookedUser.access_started_at
                          ? new Date(bookedUser.access_started_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 6px', fontWeight: 700 }}>
                        Expiry
                      </td>
                      <td style={{ padding: '3px 6px' }}>
                        {bookedUser.access_expires_at
                          ? new Date(bookedUser.access_expires_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
              {canManageRooms && bookedUser && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}
                >
                  {editingExpiryRoom === room.roomNumber ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <input
                        type="datetime-local"
                        value={customExpiryValue}
                        onChange={(e) => setCustomExpiryValue(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '4px 6px',
                          borderRadius: 6,
                          border: '1px solid #64748b',
                          background: '#ffffff',
                          color: '#0f172a',
                          fontSize: 10.5,
                        }}
                      />
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (!customExpiryValue) return;
                            const iso = new Date(customExpiryValue).toISOString();
                            offlineSqliteDb.changeExpiryDate(bookedUser.uid, iso, userRole || 'manager');
                            setEditingExpiryRoom(null);
                            setRefreshTick((v) => v + 1);
                          }}
                          style={{
                            flex: 1,
                            padding: '4px 6px',
                            borderRadius: 6,
                            border: 'none',
                            background: '#059669',
                            color: '#ffffff',
                            fontSize: 10.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingExpiryRoom(null)}
                          style={{
                            flex: 1,
                            padding: '4px 6px',
                            borderRadius: 6,
                            border: '1px solid #64748b',
                            background: 'transparent',
                            color: 'inherit',
                            fontSize: 10.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const base = bookedUser.access_expires_at
                            ? new Date(bookedUser.access_expires_at)
                            : new Date();
                          const localIso = new Date(base.getTime() - base.getTimezoneOffset() * 60000)
                            .toISOString()
                            .slice(0, 16);
                          setCustomExpiryValue(localIso);
                          setEditingExpiryRoom(room.roomNumber);
                        }}
                        style={{
                          flex: 1,
                          padding: '4px 6px',
                          borderRadius: 6,
                          border: 'none',
                          background: '#2563eb',
                          color: '#ffffff',
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Set Expiry
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          offlineSqliteDb.revokeAccessImmediately(bookedUser.uid, userRole || 'manager');
                          setRefreshTick((v) => v + 1);
                        }}
                        style={{
                          flex: 1,
                          padding: '4px 6px',
                          borderRadius: 6,
                          border: 'none',
                          background: '#dc2626',
                          color: '#ffffff',
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Close Expiry
                      </button>
                    </div>
                  )}
                </div>
              )}
              {roomPayment && (
                <>
                  <div>
                    <strong>Payment:</strong>{' '}
                    <span className={roomPayment.status === 'successful' ? 'bm-pay-ok' : 'bm-pay-pending'}>
                      {roomPayment.status.toUpperCase()} (₹{roomPayment.amountInr.toLocaleString('en-IN')})
                    </span>
                  </div>
                  <div><strong>Duration:</strong> {roomPayment.durationLabel}</div>
                </>
              )}
            </div>
          ) : isBookable ? (
            <div className="bm-room-status is-available">Status: Available (Bookable)</div>
          ) : (
            <div className="bm-room-status is-unavailable">Status: Not Bookable</div>
          )}

          {canManageRooms && (
            <div
              className="bm-room-card-creds"
              onClick={(e) => e.stopPropagation()}
            >
              <div><strong>Email:</strong> {roomEmail}</div>
              <div><strong>Pass:</strong> {roomPassword}</div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // 1) BUILDING OVERVIEW
  if (routeState.view === 'overview-building' || routeState.view === 'overview-rooms') {
    const isBuildingTab = routeState.view === 'overview-building';
    return (
      <div className="bm-shell">
        <div className="bm-topbar">
          <div className="bm-nav-actions">
            {onOpenMobileMenu && (
              <button
                type="button"
                className="bm-btn bm-mobile-only-btn"
                aria-label="Open navigation menu"
                onClick={onOpenMobileMenu}
                style={{ minWidth: 40, minHeight: 36 }}
              >
                <Menu size={18} />
              </button>
            )}
            <div className="bm-segmented" role="tablist" aria-label="Building Overview mode">
            <button
              type="button"
              role="tab"
              aria-selected={isBuildingTab}
              className={`bm-seg-btn ${isBuildingTab ? 'is-active' : ''}`}
              onClick={() => onNavigate({ view: 'overview-building' })}
            >
              Building view
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isBuildingTab}
              className={`bm-seg-btn ${!isBuildingTab ? 'is-active' : ''}`}
              onClick={() => onNavigate({ view: 'overview-rooms' })}
            >
              All 50 rooms
            </button>
          </div>
          </div>
          <div className="bm-nav-actions">
            {isBuildingTab && (
              <button
                type="button"
                className="bm-btn"
                onClick={() => contentRef.current?.requestFullscreen?.()}
              >
                <Maximize2 size={14} />
                Open Full Screen
              </button>
            )}
            {rightControls}
          </div>
        </div>

        {isBuildingTab ? (
          <div className="bm-content bm-content--iframe bm-content--building" ref={contentRef}>
            {isFullscreen && (
              <button
                type="button"
                aria-label="Exit full view"
                title="Exit Full View"
                onClick={() => document.exitFullscreen?.()}
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 14,
                  zIndex: 50,
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.45)',
                  background: 'rgba(15, 23, 42, 0.22)',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <X size={18} />
              </button>
            )}
            <iframe
              ref={buildingIframeRef}
              src="/virtual-tour-site/index.html"
              title="Sentinel AI-X Building Walkthrough"
              className="bm-building-iframe"
              allow="fullscreen"
              allowFullScreen
              loading="lazy"
            />
          </div>
        ) : (
          <div className="bm-content" ref={contentRef}>
            <div className="bm-page-inner">
              <div className="bm-toolbar">
                <div className="bm-search-wrap">
                  <Search size={16} className="bm-search-icon" />
                  <input
                    type="search"
                    className="bm-search-input"
                    placeholder="Search rooms"
                    aria-label="Search rooms"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {filteredFloors.map((floor) => (
                <section key={floor.floorNumber} className="bm-floor-group">
                  <h2 className="bm-floor-heading">
                    {floor.label} ({floor.rangeLabel})
                  </h2>
                  <div className="bm-room-grid">
                    {floor.rooms.map(renderRoomCard)}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2) FLOOR PAGE
  if (routeState.view === 'floor') {
    const floor = BUILDING_FLOORS.find((f) => f.floorNumber === routeState.floorNumber)!;
    return (
      <div className="bm-shell">
        <div className="bm-topbar">
          <div className="bm-nav-actions">
            {onOpenMobileMenu && (
              <button
                type="button"
                className="bm-btn bm-mobile-only-btn"
                aria-label="Open navigation menu"
                onClick={onOpenMobileMenu}
                style={{ minWidth: 40, minHeight: 36 }}
              >
                <Menu size={18} />
              </button>
            )}
            <nav className="bm-breadcrumb" aria-label="Breadcrumb">
            {!isFloorScoped && (
              <>
                <button
                  type="button"
                  className="bm-breadcrumb-link"
                  onClick={() => onNavigate({ view: 'overview-building' })}
                >
                  Building
                </button>
                <span>&gt;</span>
              </>
            )}
            <span className="bm-breadcrumb-current">{floor.label}</span>
          </nav>
          </div>

          <div className="bm-nav-actions">
            {!isFloorScoped && (
              <>
                <button
                  type="button"
                  className="bm-btn"
                  disabled={floor.floorNumber <= 1}
                  onClick={() => onNavigate({ view: 'floor', floorNumber: floor.floorNumber - 1 })}
                >
                  <ChevronLeft size={15} />
                  Previous floor
                </button>
                <button
                  type="button"
                  className="bm-btn"
                  disabled={floor.floorNumber >= 5}
                  onClick={() => onNavigate({ view: 'floor', floorNumber: floor.floorNumber + 1 })}
                >
                  Next floor
                  <ChevronRight size={15} />
                </button>
              </>
            )}
            {rightControls}
          </div>
        </div>

        <div className="bm-content" ref={contentRef}>
          <div className="bm-page-inner">
            <h1 className="bm-floor-heading" style={{ fontSize: '18px', marginBottom: '16px' }}>
              {floor.label} - Rooms {floor.rangeLabel}
            </h1>
            <div className="bm-room-grid">
              {floor.rooms.map(renderRoomCard)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3) ROOM WALKTHROUGH
  const { floorNumber, roomNumber } = routeState;
  const floorStart = floorNumber * 100 + 1;
  const floorEnd = floorNumber * 100 + 10;
  const roomName = getRoomName(roomNumber);

  const iframeStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
  };

  return (
    <div className="bm-shell">
      <div className="bm-topbar bm-topbar--slim">
        <div className="bm-nav-actions">
          {!rightControls && onOpenMobileMenu && (
            <button
              type="button"
              className="bm-btn bm-mobile-only-btn"
              aria-label="Open navigation menu"
              onClick={onOpenMobileMenu}
              style={{ minWidth: 40, minHeight: 36 }}
            >
              <Menu size={18} />
            </button>
          )}
          {!isRoomScoped && (
            <button
              type="button"
              className="bm-btn"
              onClick={() => onNavigate({ view: 'floor', floorNumber })}
            >
              <ChevronLeft size={15} />
              Back
            </button>
          )}

          <nav className="bm-breadcrumb" aria-label="Breadcrumb">
            {!isFloorScoped && !isRoomScoped && (
              <>
                <button
                  type="button"
                  className="bm-breadcrumb-link"
                  onClick={() => onNavigate({ view: 'overview-building' })}
                >
                  Building
                </button>
                <span>&gt;</span>
              </>
            )}
            {!isRoomScoped && (
              <>
                <button
                  type="button"
                  className="bm-breadcrumb-link"
                  onClick={() => onNavigate({ view: 'floor', floorNumber })}
                >
                  Floor {floorNumber}
                </button>
                <span>&gt;</span>
              </>
            )}
            <span className="bm-breadcrumb-current">Room {roomNumber}</span>
          </nav>
        </div>

        <div className="bm-nav-actions">
          {!rightControls && onOpenMobileMenu && (
            <button
              type="button"
              className="bm-btn bm-mobile-only-btn"
              aria-label="Open navigation menu"
              onClick={onOpenMobileMenu}
              style={{ minWidth: 40, minHeight: 36 }}
            >
              <Menu size={18} />
            </button>
          )}
          {rightControls}
        </div>
      </div>

      <div className="bm-content bm-content--iframe" ref={contentRef} style={{ position: 'relative' }}>
        {!isFullscreen && (
          <button
            type="button"
            aria-label="Enter full view"
            title="Full View"
            onClick={() => contentRef.current?.requestFullscreen?.()}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              zIndex: 45,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '7px 11px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.45)',
              background: 'rgba(15, 23, 42, 0.58)',
              color: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              backdropFilter: 'blur(6px)',
            }}
          >
            <Maximize2 size={14} />
            <span>Full View</span>
          </button>
        )}
        {isFullscreen && (
          <button
            type="button"
            aria-label="Exit full view"
            title="Exit Full View"
            onClick={() => document.exitFullscreen?.()}
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              zIndex: 50,
              width: 38,
              height: 38,
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.45)',
              background: 'rgba(15, 23, 42, 0.22)',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              backdropFilter: 'blur(6px)',
            }}
          >
            <X size={18} />
          </button>
        )}
        <iframe
          key={roomNumber}
          ref={tourIframeRef}
          src={getRoomTourUrl(roomNumber)}
          title={`Room ${roomNumber} - ${roomName} walkthrough`}
          className="bm-tour-iframe"
          style={iframeStyle}
          allowFullScreen
        />
      </div>

      <div
        className="bm-topbar bm-topbar--slim"
        style={{ borderTop: '1px solid #e2e8f0', borderBottom: 'none', justifyContent: 'flex-end' }}
      >
        <div className="bm-nav-actions">
          {!isRoomScoped && (
            <>
              <button
                type="button"
                className="bm-btn"
                disabled={roomNumber <= floorStart}
                onClick={() =>
                  onNavigate({ view: 'room', floorNumber, roomNumber: roomNumber - 1 })
                }
              >
                <ChevronLeft size={15} />
                Prev room
              </button>
              <button
                type="button"
                className="bm-btn"
                disabled={roomNumber >= floorEnd}
                onClick={() =>
                  onNavigate({ view: 'room', floorNumber, roomNumber: roomNumber + 1 })
                }
              >
                Next room
                <ChevronRight size={15} />
              </button>
            </>
          )}
          <button
            type="button"
            className="bm-btn"
            onClick={() => contentRef.current?.requestFullscreen?.()}
          >
            <Maximize2 size={14} />
            Full View
          </button>
        </div>
      </div>
    </div>
  );
};
