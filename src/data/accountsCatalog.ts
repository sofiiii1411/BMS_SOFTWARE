export type UserRole =
  | 'super_admin'
  | 'building_manager'
  | 'floor_manager'
  | 'security'
  | 'maintenance'
  | 'reception'
  | 'room_user';

export interface AccountBlueprint {
  email: string;
  displayName: string;
  role: UserRole;
  assignedFloor: number | null;
  assignedRoom: number | null;
  group: 'management' | 'room';
  permissionSummary: string;
}

export const MANAGEMENT_ACCOUNTS: AccountBlueprint[] = [
  {
    email: 'admin@sentinelai-x.com',
    displayName: 'Super Administrator',
    role: 'super_admin',
    assignedFloor: null,
    assignedRoom: null,
    group: 'management',
    permissionSummary: 'Complete building access across all 5 floors, 50 rooms, and user provisioning.',
  },
  {
    email: 'manager@sentinelai-x.com',
    displayName: 'Building Manager',
    role: 'building_manager',
    assignedFloor: null,
    assignedRoom: null,
    group: 'management',
    permissionSummary: 'Operational oversight across all 5 floors and 50 rooms.',
  },
  ...[1, 2, 3, 4, 5].map((floor) => ({
    email: `floor${floor}@sentinelai-x.com`,
    displayName: `Floor ${floor} Manager`,
    role: 'floor_manager' as const,
    assignedFloor: floor,
    assignedRoom: null,
    group: 'management' as const,
    permissionSummary: `Authorized for Floor ${floor} (Rooms ${floor}01–${floor}10) only.`,
  })),
  {
    email: 'security@sentinelai-x.com',
    displayName: 'Security Operations',
    role: 'security',
    assignedFloor: null,
    assignedRoom: null,
    group: 'management',
    permissionSummary: 'Security surveillance, perimeter gates, and access-event monitoring.',
  },
  {
    email: 'maintenance@sentinelai-x.com',
    displayName: 'Maintenance Operations',
    role: 'maintenance',
    assignedFloor: null,
    assignedRoom: null,
    group: 'management',
    permissionSummary: 'Equipment diagnostics, preventive maintenance, and HVAC/power service.',
  },
  {
    email: 'reception@sentinelai-x.com',
    displayName: 'Front Desk & Reception',
    role: 'reception',
    assignedFloor: null,
    assignedRoom: null,
    group: 'management',
    permissionSummary: 'Visitor registration, lobby check-in, and temporary pass logging.',
  },
];

export const ROOM_ACCOUNTS: AccountBlueprint[] = [];
for (let floor = 1; floor <= 5; floor++) {
  for (let idx = 1; idx <= 10; idx++) {
    const roomNumber = floor * 100 + idx;
    ROOM_ACCOUNTS.push({
      email: `room${roomNumber}@sentinelai-x.com`,
      displayName: `Suite ${roomNumber} Occupant`,
      role: 'room_user',
      assignedFloor: floor,
      assignedRoom: roomNumber,
      group: 'room',
      permissionSummary: `Access restricted strictly to Room ${roomNumber} on Floor ${floor}.`,
    });
  }
}

export const INITIAL_60_ACCOUNTS: AccountBlueprint[] = [
  ...MANAGEMENT_ACCOUNTS,
  ...ROOM_ACCOUNTS,
];

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Administrator',
  building_manager: 'Building Manager',
  floor_manager: 'Floor Manager',
  security: 'Security Officer',
  maintenance: 'Maintenance Engineer',
  reception: 'Reception Coordinator',
  room_user: 'Room Occupant',
};
