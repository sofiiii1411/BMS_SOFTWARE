import { AuthenticatedUserProfile } from '../auth/rbac';

export interface OfflineUserRow extends AuthenticatedUserProfile {
  password: string;
}

export interface OfflineAccessRequestRow {
  id: string;
  fullName: string;
  employeeId: string;
  email: string;
  department: string;
  requestedRole: AuthenticatedUserProfile['role'];
  floor: number | null;
  roomNumber: number | null;
  reason: string;
  status: 'pending';
  createdAt: string;
}

const DB_KEY = 'bms_sentinel_offline_sqlite_v2';
const SESSION_KEY = 'bms_sentinel_offline_session_v1';

interface OfflineDatabaseSchema {
  users: OfflineUserRow[];
  access_requests: OfflineAccessRequestRow[];
}

const SEED_USERS: OfflineUserRow[] = [
  // 50 Room Users (101-110, 201-210, 301-310, 401-410, 501-510)
  ...Array.from({ length: 5 }, (_, floorIdx) => {
    const floor = floorIdx + 1;
    return Array.from({ length: 10 }, (__, roomIdx) => {
      const roomNumber = floor * 100 + (roomIdx + 1);
      return {
        uid: `offline-room-${roomNumber}`,
        email: `room${roomNumber}@sentinelai-x.com`,
        displayName: `Suite ${roomNumber} User`,
        role: 'room_user' as const,
        assignedFloor: floor,
        assignedRoom: roomNumber,
        active: true,
        verifiedSource: 'firestore' as const,
        password: 'Sobia123@',
      };
    });
  }).flat(),
  // 5 Floor Managers (floor1..floor5)
  ...Array.from({ length: 5 }, (_, floorIdx) => {
    const floor = floorIdx + 1;
    return {
      uid: `offline-floor-${floor}`,
      email: `floor${floor}.sentinelai@gmail.com`,
      displayName: `Floor ${floor} Manager`,
      role: 'floor_manager' as const,
      assignedFloor: floor,
      assignedRoom: null,
      active: true,
      verifiedSource: 'firestore' as const,
      password: 'Sobia123@',
    };
  }),
  // 5 Admin & Operations Roles (60 total)
  {
    uid: 'offline-super-admin',
    email: 'adminsentinelai@gmail.com',
    displayName: 'Super Administrator',
    role: 'super_admin',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'Sobia123@',
  },
  {
    uid: 'offline-smart-admin',
    email: 'admin@smartbuilding.com',
    displayName: 'Building Administrator',
    role: 'super_admin',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'Sobia123@',
  },
  {
    uid: 'offline-reception',
    email: 'reception@sentinelai-x.com',
    displayName: 'Front Desk Reception',
    role: 'reception',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'Sobia123@',
  },
  {
    uid: 'offline-maintenance',
    email: 'maintenance@sentinelai-x.com',
    displayName: 'Maintenance Lead',
    role: 'maintenance',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'Sobia123@',
  },
  {
    uid: 'offline-security',
    email: 'security@sentinelai-x.com',
    displayName: 'Security Control',
    role: 'security',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'Sobia123@',
  },
];

const EMAIL_MIGRATIONS: Record<string, string> = {
  'admin@sentinelai-x.com': 'adminsentinelai@gmail.com',
  'floor1@sentinelai-x.com': 'floor1.sentinelai@gmail.com',
  'floor2@sentinelai-x.com': 'floor2.sentinelai@gmail.com',
  'floor3@sentinelai-x.com': 'floor3.sentinelai@gmail.com',
  'floor4@sentinelai-x.com': 'floor4.sentinelai@gmail.com',
  'floor5@sentinelai-x.com': 'floor5.sentinelai@gmail.com',
};

function readDb(): OfflineDatabaseSchema {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OfflineDatabaseSchema>;
      if (Array.isArray(parsed.users) && parsed.users.length > 0) {
        let migrated = false;
        const users = parsed.users.map((u) => {
          const nextEmail = EMAIL_MIGRATIONS[u.email.toLowerCase()];
          if (nextEmail) {
            migrated = true;
            return { ...u, email: nextEmail };
          }
          return u;
        });
        const schema: OfflineDatabaseSchema = {
          users,
          access_requests: Array.isArray(parsed.access_requests) ? parsed.access_requests : [],
        };
        if (migrated) writeDb(schema);
        return schema;
      }
    }
  } catch {
    // Fallback to seed data if storage is corrupted
  }
  const initial: OfflineDatabaseSchema = { users: SEED_USERS, access_requests: [] };
  writeDb(initial);
  return initial;
}

function writeDb(data: OfflineDatabaseSchema): void {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

export const offlineSqliteDb = {
  selectUserByEmail(email: string): OfflineUserRow | null {
    const db = readDb();
    const normalized = email.trim().toLowerCase();
    return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  verifyCredentials(email: string, password: string): AuthenticatedUserProfile {
    const row = this.selectUserByEmail(email);
    if (!row || row.password !== password) {
      throw new Error('Invalid email or password.');
    }
    if (!row.active) {
      throw new Error('This BMS account is currently deactivated.');
    }
    const { password: _pw, ...profile } = row;
    return profile;
  },

  saveSession(profile: AuthenticatedUserProfile, rememberMe: boolean): void {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, JSON.stringify(profile));
  },

  getSession(): AuthenticatedUserProfile | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AuthenticatedUserProfile) : null;
    } catch {
      return null;
    }
  },

  clearSession(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  },

  updatePassword(email: string, newPassword: string): void {
    const db = readDb();
    const normalized = email.trim().toLowerCase();
    const idx = db.users.findIndex((u) => u.email.toLowerCase() === normalized);
    if (idx === -1) {
      throw new Error('Account not found.');
    }
    db.users[idx] = { ...db.users[idx], password: newPassword };
    writeDb(db);
  },

  insertAccessRequest(
    payload: Omit<OfflineAccessRequestRow, 'id' | 'status' | 'createdAt'>
  ): OfflineAccessRequestRow {
    const db = readDb();
    const row: OfflineAccessRequestRow = {
      ...payload,
      id: `req-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.access_requests.push(row);
    writeDb(db);
    return row;
  },
};
