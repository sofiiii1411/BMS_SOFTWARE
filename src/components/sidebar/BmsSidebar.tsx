import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardList,
  Cpu,
  DoorOpen,
  FileText,
  History,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  PanelLeft,
  Settings,
  ShieldCheck,
  Sliders,
  Users,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import {
  BMS_SIDEBAR_SECTIONS,
  SidebarFloorItem,
  SidebarRoomItem,
  SidebarSection,
  SidebarSubItem,
} from './sidebarConfig';
import './sidebar.css';

interface BmsSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function renderSectionIcon(iconName: SidebarSection['iconName']) {
  switch (iconName) {
    case 'dashboard':
      return <LayoutDashboard size={18} strokeWidth={1.75} />;
    case 'building':
      return <Building2 size={18} strokeWidth={1.75} />;
    case 'devices':
      return <Cpu size={18} strokeWidth={1.75} />;
    case 'operations':
      return <ClipboardList size={18} strokeWidth={1.75} />;
    case 'reports':
      return <BarChart3 size={18} strokeWidth={1.75} />;
    case 'admin':
      return <ShieldCheck size={18} strokeWidth={1.75} />;
  }
}

function renderSubItemIcon(id: string) {
  if (id.includes('overview')) return <Building2 size={15} strokeWidth={1.75} />;
  if (id.includes('monitoring') || id.includes('sensor')) return <Activity size={15} strokeWidth={1.75} />;
  if (id.includes('alert')) return <Bell size={15} strokeWidth={1.75} />;
  if (id.includes('recent') || id.includes('history') || id.includes('audit')) {
    return <History size={15} strokeWidth={1.75} />;
  }
  if (id.includes('floor')) return <Layers size={15} strokeWidth={1.75} />;
  if (id.includes('room')) return <DoorOpen size={15} strokeWidth={1.75} />;
  if (id.includes('lighting')) return <Lightbulb size={15} strokeWidth={1.75} />;
  if (id.includes('ventilation') || id.includes('fan')) return <Wind size={15} strokeWidth={1.75} />;
  if (id.includes('damper') || id.includes('valve') || id.includes('config')) {
    return <Sliders size={15} strokeWidth={1.75} />;
  }
  if (id.includes('maintenance') || id.includes('work') || id.includes('other')) {
    return <Wrench size={15} strokeWidth={1.75} />;
  }
  if (id.includes('user') || id.includes('role')) return <Users size={15} strokeWidth={1.75} />;
  if (id.includes('report')) return <FileText size={15} strokeWidth={1.75} />;
  if (id.includes('system')) return <Settings size={15} strokeWidth={1.75} />;
  return <ClipboardList size={15} strokeWidth={1.75} />;
}

export const BmsSidebar: React.FC<BmsSidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [expandAll, setExpandAll] = useState(false);
  const [expandedSectionId, setExpandedSectionId] = useState<string>('dashboard');
  const [floorManagementOpen, setFloorManagementOpen] = useState(false);
  const [expandedFloorId, setExpandedFloorId] = useState<string | null>(null);
  const [activeItemId, setActiveItemId] = useState<string>('dash-building-overview');

  // Synchronize active section/floor/room cleanly with current route + query tab
  useEffect(() => {
    const path = location.pathname;
    const full = `${path}${location.search}`;
    const exactSection = BMS_SIDEBAR_SECTIONS.find((sec) =>
      sec.items.some((it) => it.route === full || (location.search && it.route === location.search))
    );
    if (exactSection) {
      const exactItem = exactSection.items.find(
        (it) => it.route === full || (location.search && it.route === location.search)
      );
      if (exactItem) {
        setExpandedSectionId(exactSection.id);
        setActiveItemId(exactItem.id);
        return;
      }
    }
    if (path.startsWith('/dashboard/room/')) {
      const roomNum = Number(path.split('/').pop());
      const floorNum = Math.floor(roomNum / 100);
      setExpandedSectionId('building-management');
      setFloorManagementOpen(true);
      if (floorNum >= 1 && floorNum <= 5) {
        setExpandedFloorId(`floor-${floorNum}`);
      }
      setActiveItemId(`room-${roomNum}`);
    } else if (path.startsWith('/dashboard/floor/')) {
      const floorNum = Number(path.split('/').pop());
      setExpandedSectionId('building-management');
      setFloorManagementOpen(true);
      if (floorNum >= 1 && floorNum <= 5) {
        setExpandedFloorId(`floor-${floorNum}`);
        setActiveItemId(`floor-${floorNum}`);
      }
    } else if (path === '/dashboard/admin') {
      setExpandedSectionId('administration');
      setActiveItemId('adm-user-management');
    } else if (path === '/dashboard/maintenance') {
      setExpandedSectionId('operations');
      setActiveItemId('ops-maintenance-requests');
    } else if (path === '/dashboard/manager') {
      setExpandedSectionId('dashboard');
      setActiveItemId('dash-building-overview');
    }
  }, [location.pathname, location.search]);

  const handleToggleSection = (sectionId: string) => {
    if (collapsed) {
      setCollapsed(false);
      setExpandedSectionId(sectionId);
      return;
    }
    setExpandedSectionId((prev) => (prev === sectionId ? '' : sectionId));
  };

  const handleSubItemClick = (item: SidebarSubItem) => {
    if (item.floors) {
      setFloorManagementOpen((prev) => !prev);
      setActiveItemId(item.id);
      return;
    }
    setActiveItemId(item.id);
    if (item.route) {
      navigate(item.route);
      onCloseMobile();
    }
  };

  const handleFloorClick = (floor: SidebarFloorItem) => {
    setExpandedFloorId((prev) => (prev === floor.id ? null : floor.id));
    setActiveItemId(floor.id);
    if (user?.role === 'room_user') {
      return;
    }
    navigate(floor.route);
    onCloseMobile();
  };

  const handleRoomClick = (room: SidebarRoomItem) => {
    setActiveItemId(room.id);
    navigate(room.route);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="bms-sb-backdrop"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="BMS SENTINELAI-X Navigation Sidebar"
        className={`bms-sb ${collapsed ? 'bms-sb-collapsed' : ''} ${
          mobileOpen ? 'bms-sb-mobile-open' : ''
        }`}
      >
        {/* Top Sidebar Header */}
        <div className="bms-sb-header">
          {!collapsed && (
            <div className="bms-sb-brand">
              <img
                src="/images/logo.png"
                alt="BMS SENTINELAI-X"
                style={{ width: 32, height: 32, objectFit: 'contain', borderRadius: 8, flexShrink: 0 }}
              />
              <div className="bms-sb-brand-copy">
                <strong>BMS SENTINELAI-X</strong>
              </div>
            </div>
          )}

          {!collapsed && (
            <button
              type="button"
              className="bms-sb-collapse-btn bms-sb-expand-all-btn"
              onClick={() => {
                setExpandAll((prev) => {
                  const next = !prev;
                  if (!next) {
                    setExpandedSectionId('');
                    setFloorManagementOpen(false);
                    setExpandedFloorId(null);
                  }
                  return next;
                });
              }}
              aria-label={expandAll ? 'Collapse all sections' : 'View all sections'}
              title={expandAll ? 'Collapse all' : 'View all'}
            >
              {expandAll ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
            </button>
          )}
          <button
            type="button"
            className="bms-sb-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <img
                src="/icons/icon-48x48.png"
                alt="Expand sidebar"
                style={{ width: 32, height: 32, objectFit: 'contain' }}
              />
            ) : (
              <PanelLeft size={17} />
            )}
          </button>

          <button
            type="button"
            className="bms-sb-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable 6-Section Menu */}
        <nav className="bms-sb-nav" aria-label="BMS Sections">
          {BMS_SIDEBAR_SECTIONS.filter((section) => {
            if (!user) return true;
            if (user.role === 'super_admin' || user.role === 'building_manager') return true;
            if (user.role === 'room_user' || user.role === 'floor_manager') {
              return section.id === 'building-management';
            }
            if (user.role === 'maintenance') {
              return section.id === 'devices-systems' || section.id === 'operations';
            }
            if (user.role === 'security') {
              return section.id === 'dashboard' || section.id === 'operations';
            }
            if (user.role === 'reception') {
              return section.id === 'dashboard' || section.id === 'building-management';
            }
            return true;
          }).map((section, sectionIdx) => {
            const displayOrderLabel = String(sectionIdx + 1).padStart(2, '0');
            const isSectionOpen = !collapsed && (expandAll || expandedSectionId === section.id);
            const isSectionActive =
              expandedSectionId === section.id ||
              section.items.some(
                (it) =>
                  it.id === activeItemId ||
                  it.floors?.some(
                    (fl) =>
                      fl.id === activeItemId || fl.rooms.some((rm) => rm.id === activeItemId)
                  )
              );

            return (
              <div key={section.id} className="bms-sb-section">
                <button
                  type="button"
                  className={`bms-sb-section-btn ${isSectionActive ? 'active' : ''}`}
                  aria-expanded={isSectionOpen}
                  data-tooltip={`${displayOrderLabel}. ${section.title}`}
                  onClick={() => handleToggleSection(section.id)}
                >
                  <span className="bms-sb-section-icon">
                    {renderSectionIcon(section.iconName)}
                  </span>
                  {collapsed && (
                    <span className="bms-sb-rail-label">
                      {section.id === 'dashboard'
                        ? 'Home'
                        : section.id === 'building-management'
                        ? 'Building'
                        : section.id === 'devices-systems'
                        ? 'Devices'
                        : section.id === 'operations'
                        ? 'Ops'
                        : section.id === 'reports-analytics'
                        ? 'Reports'
                        : 'Admin'}
                    </span>
                  )}

                  {!collapsed && (
                    <>
                      <span className="bms-sb-section-label">
                        <span className="bms-sb-order">{displayOrderLabel}.</span> {section.title}
                      </span>
                      <span className="bms-sb-chevron">
                        {isSectionOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      </span>
                    </>
                  )}
                </button>

                {/* Subsection List */}
                {!collapsed && (
                  <div className={`bms-sb-sublist-wrap ${isSectionOpen ? 'open' : ''}`}>
                    <div className="bms-sb-sublist">
                      {section.items
                        .filter((item) => {
                          if (user?.role === 'room_user' || user?.role === 'floor_manager') {
                            return item.id === 'bm-floor-management';
                          }
                          return true;
                        })
                        .map((item) => {
                        const isItemActive = activeItemId === item.id;
                        const hasFloors = Boolean(item.floors && item.floors.length > 0);

                        return (
                          <div key={item.id} className="bms-sb-subitem-group">
                            <button
                              type="button"
                              className={`bms-sb-subitem-btn ${isItemActive ? 'active' : ''}`}
                              data-future-route={item.futurePath}
                              aria-expanded={hasFloors ? floorManagementOpen : undefined}
                              onClick={() => handleSubItemClick(item)}
                            >
                              <span className="bms-sb-subitem-icon">
                                {renderSubItemIcon(item.id)}
                              </span>
                              <span className="bms-sb-subitem-text">{item.label}</span>
                              {hasFloors && (
                                <span className="bms-sb-chevron">
                                  {floorManagementOpen ? (
                                    <ChevronDown size={14} />
                                  ) : (
                                    <ChevronRight size={14} />
                                  )}
                                </span>
                              )}
                            </button>

                            {/* Nested Floor 1..5 -> Room x01..x10 Tree */}
                            {hasFloors && item.floors && (
                              <div
                                className={`bms-sb-nested-wrap ${
                                  expandAll || floorManagementOpen ? 'open' : ''
                                }`}
                              >
                                <div className="bms-sb-floor-list">
                                  {item.floors
                                    .filter((floor) => {
                                      if (user?.role === 'floor_manager' && user.assignedFloor) {
                                        return floor.floorNumber === user.assignedFloor;
                                      }
                                      if (user?.role === 'room_user' && user.assignedRoom) {
                                        return floor.floorNumber === Math.floor(user.assignedRoom / 100);
                                      }
                                      return true;
                                    })
                                    .map((floor) => {
                                    const isFloorOpen = expandAll || expandedFloorId === floor.id;
                                    const isFloorActive = activeItemId === floor.id;

                                    return (
                                      <div key={floor.id} className="bms-sb-floor-group">
                                        <button
                                          type="button"
                                          className={`bms-sb-floor-btn ${
                                            isFloorActive ? 'active' : ''
                                          }`}
                                          aria-expanded={isFloorOpen}
                                          onClick={() => handleFloorClick(floor)}
                                        >
                                          <span className="bms-sb-floor-dot" />
                                          <span className="bms-sb-floor-label">{floor.label}</span>
                                          <span className="bms-sb-floor-range">
                                            {floor.floorNumber}01–{floor.floorNumber}10
                                          </span>
                                          <span className="bms-sb-chevron">
                                            {isFloorOpen ? (
                                              <ChevronDown size={13} />
                                            ) : (
                                              <ChevronRight size={13} />
                                            )}
                                          </span>
                                        </button>

                                        {/* Expandable 10 Rooms for Selected Floor Only */}
                                        <div
                                          className={`bms-sb-nested-wrap ${
                                            isFloorOpen ? 'open' : ''
                                          }`}
                                        >
                                          <div className="bms-sb-room-list">
                                            {floor.rooms
                                              .filter((room) => {
                                                if (user?.role === 'room_user' && user.assignedRoom) {
                                                  return room.roomNumber === user.assignedRoom;
                                                }
                                                return true;
                                              })
                                              .map((room) => {
                                              const isRoomActive = activeItemId === room.id;
                                              return (
                                                <button
                                                  key={room.id}
                                                  type="button"
                                                  className={`bms-sb-room-btn ${
                                                    isRoomActive ? 'active' : ''
                                                  }`}
                                                  aria-current={isRoomActive ? 'page' : undefined}
                                                  onClick={() => handleRoomClick(room)}
                                                  onKeyDown={(e) => {
                                                    if (e.key === 'ArrowDown') {
                                                      e.preventDefault();
                                                      (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
                                                    } else if (e.key === 'ArrowUp') {
                                                      e.preventDefault();
                                                      (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
                                                    }
                                                  }}
                                                >
                                                  <span className="bms-sb-room-badge">
                                                    {room.roomNumber}
                                                  </span>
                                                  <span className="bms-sb-room-name" title={`${room.label} — ${room.name}`}>
                                                    {room.name}
                                                  </span>
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile & Logout Footer */}
        {user && (
          <div
            style={{
              borderTop: '1px solid #e2e8f0',
              padding: collapsed ? '10px 8px' : '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'space-between',
              gap: 10,
              flexShrink: 0,
            }}
            className="bms-sb-user-footer"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div
                style={{
                  position: 'relative',
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #2563eb, #6d28d9)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {(user.displayName || user.email || 'U')
                  .split(/\s+/)
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
                <span
                  style={{
                    position: 'absolute',
                    bottom: -2,
                    right: -2,
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: '#10b981',
                    border: '2px solid #ffffff',
                  }}
                />
              </div>

              {!collapsed && (
                <div style={{ minWidth: 0 }}>
                  <div
                    className="bms-sb-user-name"
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user.displayName}
                  </div>
                  <div
                    className="bms-sb-user-email"
                    style={{
                      fontSize: 11.5,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user.email}
                  </div>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                className="bms-sb-logout-btn"
                aria-label="Log out"
                title="Log out"
                onClick={async () => {
                  await logout();
                  navigate('/login', { replace: true });
                }}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
};
