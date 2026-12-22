import { getRoomName } from '../../data/buildingDirectory';

export interface SidebarRoomItem {
  id: string;
  roomNumber: number;
  label: string;
  name: string;
  route: string;
}

export interface SidebarFloorItem {
  id: string;
  floorNumber: number;
  label: string;
  rangeLabel: string;
  route: string;
  rooms: SidebarRoomItem[];
}

export interface SidebarSubItem {
  id: string;
  label: string;
  route: string | null;
  futurePath: string;
  floors?: SidebarFloorItem[];
}

export interface SidebarSection {
  id: string;
  orderLabel: string;
  title: string;
  iconName:
    | 'dashboard'
    | 'building'
    | 'devices'
    | 'operations'
    | 'reports'
    | 'admin';
  items: SidebarSubItem[];
}

function buildFloorNav(floorNumber: number): SidebarFloorItem {
  const rooms: SidebarRoomItem[] = [];
  for (let i = 1; i <= 10; i++) {
    const roomNumber = floorNumber * 100 + i;
    rooms.push({
      id: `room-${roomNumber}`,
      roomNumber,
      label: `Room ${roomNumber}`,
      name: getRoomName(roomNumber),
      route: `/dashboard/room/${roomNumber}`,
    });
  }
  const start = floorNumber * 100 + 1;
  const end = floorNumber * 100 + 10;
  return {
    id: `floor-${floorNumber}`,
    floorNumber,
    label: `Floor ${floorNumber}`,
    rangeLabel: `${start}-${end}`,
    route: `/dashboard/floor/${floorNumber}`,
    rooms,
  };
}

export const BMS_SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    id: 'dashboard',
    orderLabel: '01',
    title: 'DASHBOARD',
    iconName: 'dashboard',
    items: [
      {
        id: 'dash-building-overview',
        label: 'Building Overview',
        route: '/dashboard/manager',
        futurePath: '/dashboard/manager',
      },
      {
        id: 'dash-live-monitoring',
        label: 'Live Monitoring',
        route: '/dashboard/admin?tab=dash-live-monitoring',
        futurePath: '/dashboard/live-monitoring',
      },
      {
        id: 'dash-active-alerts',
        label: 'Active Alerts',
        route: '/dashboard/admin?tab=dash-active-alerts',
        futurePath: '/dashboard/active-alerts',
      },
      {
        id: 'dash-recent-activities',
        label: 'Recent Activities',
        route: '/dashboard/admin?tab=dash-recent-activities',
        futurePath: '/dashboard/recent-activities',
      },
    ],
  },
  {
    id: 'building-management',
    orderLabel: '02',
    title: 'BUILDING MANAGEMENT',
    iconName: 'building',
    items: [
      {
        id: 'bm-building-overview',
        label: 'Building Overview',
        route: '/dashboard/manager?section=building',
        futurePath: '/dashboard/manager',
      },
      {
        id: 'bm-floor-management',
        label: 'Floor Management',
        route: null,
        futurePath: '/dashboard/floors',
        floors: [1, 2, 3, 4, 5].map(buildFloorNav),
      },
      {
        id: 'bm-room-management',
        label: 'Room Management',
        route: '/dashboard/admin?tab=bm-room-management',
        futurePath: '/dashboard/room-management',
      },
      {
        id: 'bm-room-monitoring',
        label: 'Room Monitoring',
        route: '/dashboard/admin?tab=bm-room-monitoring',
        futurePath: '/dashboard/room-monitoring',
      },
    ],
  },
  {
    id: 'devices-systems',
    orderLabel: '03',
    title: 'DEVICES & SYSTEMS',
    iconName: 'devices',
    items: [
      {
        id: 'dev-all',
        label: 'All Devices',
        route: '?tab=dev-all',
        futurePath: '/dashboard/devices',
      },
      {
        id: 'dev-damper',
        label: 'Damper Management',
        route: '?tab=dev-damper',
        futurePath: '/dashboard/devices/dampers',
      },
      {
        id: 'dev-valve',
        label: 'Valve Management',
        route: '?tab=dev-valve',
        futurePath: '/dashboard/devices/valves',
      },
      {
        id: 'dev-fan',
        label: 'Fan Management',
        route: '?tab=dev-fan',
        futurePath: '/dashboard/devices/fans',
      },
      {
        id: 'dev-lighting',
        label: 'Lighting Management',
        route: '?tab=dev-lighting',
        futurePath: '/dashboard/devices/lighting',
      },
      {
        id: 'dev-ventilation',
        label: 'Ventilation Management',
        route: '?tab=dev-ventilation',
        futurePath: '/dashboard/devices/ventilation',
      },
      {
        id: 'dev-sensor',
        label: 'Sensor Monitoring',
        route: '?tab=dev-sensor',
        futurePath: '/dashboard/devices/sensors',
      },
      {
        id: 'dev-other',
        label: 'Other Equipment',
        route: '?tab=dev-other',
        futurePath: '/dashboard/devices/other',
      },
    ],
  },
  {
    id: 'operations',
    orderLabel: '04',
    title: 'OPERATIONS',
    iconName: 'operations',
    items: [
      {
        id: 'ops-alert-management',
        label: 'Alert Management',
        route: '?tab=ops-alert-management',
        futurePath: '/dashboard/operations/alerts',
      },
      {
        id: 'ops-task-management',
        label: 'Task Management',
        route: '?tab=ops-task-management',
        futurePath: '/dashboard/operations/tasks',
      },
      {
        id: 'ops-sop-management',
        label: 'SOP Management',
        route: '?tab=ops-sop-management',
        futurePath: '/dashboard/operations/sop',
      },
      {
        id: 'ops-sop-assignment',
        label: 'SOP Assignment',
        route: '?tab=ops-sop-assignment',
        futurePath: '/dashboard/operations/sop-assignment',
      },
      {
        id: 'ops-maintenance-requests',
        label: 'Maintenance Requests',
        route: '?tab=ops-maintenance-requests',
        futurePath: '/dashboard/maintenance',
      },
      {
        id: 'ops-work-orders',
        label: 'Work Orders',
        route: '?tab=ops-work-orders',
        futurePath: '/dashboard/operations/work-orders',
      },
      {
        id: 'ops-maintenance-history',
        label: 'Maintenance History',
        route: '?tab=ops-maintenance-history',
        futurePath: '/dashboard/operations/maintenance-history',
      },
    ],
  },
  {
    id: 'reports-analytics',
    orderLabel: '05',
    title: 'REPORTS & ANALYTICS',
    iconName: 'reports',
    items: [
      {
        id: 'rep-building',
        label: 'Building Reports',
        route: '/dashboard/admin?tab=rep-building',
        futurePath: '/dashboard/reports/building',
      },
      {
        id: 'rep-floor',
        label: 'Floor Reports',
        route: '/dashboard/admin?tab=rep-floor',
        futurePath: '/dashboard/reports/floor',
      },
      {
        id: 'rep-room',
        label: 'Room Reports',
        route: '/dashboard/admin?tab=rep-room',
        futurePath: '/dashboard/reports/room',
      },
      {
        id: 'rep-device',
        label: 'Device Reports',
        route: '/dashboard/admin?tab=rep-device',
        futurePath: '/dashboard/reports/device',
      },
      {
        id: 'rep-energy',
        label: 'Energy Reports',
        route: '/dashboard/admin?tab=rep-energy',
        futurePath: '/dashboard/reports/energy',
      },
      {
        id: 'rep-environmental',
        label: 'Environmental Reports',
        route: '/dashboard/admin?tab=rep-environmental',
        futurePath: '/dashboard/reports/environmental',
      },
      {
        id: 'rep-fault-performance',
        label: 'Fault & Performance Reports',
        route: '/dashboard/admin?tab=rep-fault-performance',
        futurePath: '/dashboard/reports/fault-performance',
      },
    ],
  },
  {
    id: 'administration',
    orderLabel: '06',
    title: 'ADMINISTRATION',
    iconName: 'admin',
    items: [
      {
        id: 'adm-user-management',
        label: 'User Management',
        route: '/dashboard/admin?tab=users',
        futurePath: '/dashboard/admin',
      },
      {
        id: 'adm-role-permissions',
        label: 'Role & Permissions',
        route: '/dashboard/admin?tab=roles',
        futurePath: '/dashboard/administration/roles',
      },
      {
        id: 'adm-device-config',
        label: 'Device Configuration',
        route: '/dashboard/admin?tab=devices',
        futurePath: '/dashboard/administration/device-config',
      },
      {
        id: 'adm-system-config',
        label: 'System Configuration',
        route: '/dashboard/admin?tab=system',
        futurePath: '/dashboard/administration/system-config',
      },
      {
        id: 'adm-audit-logs',
        label: 'Audit Logs',
        route: '/dashboard/admin?tab=audit',
        futurePath: '/dashboard/administration/audit-logs',
      },
    ],
  },
];
