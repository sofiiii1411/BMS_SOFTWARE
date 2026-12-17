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

const DB_KEY = 'bms_sentinel_offline_sqlite_v1';
const SESSION_KEY = 'bms_sentinel_offline_session_v1';

interface OfflineDatabaseSchema {
  users: OfflineUserRow[];
  access_requests: OfflineAccessRequestRow[];
}

const SEED_USERS: OfflineUserRow[] = [
  {
    uid: 'offline-super-admin',
    email: 'admin@smartbuilding.com',
    displayName: 'Super Administrator',
    role: 'super_admin',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'admin123',
  },
  {
    uid: 'offline-lab1-admin',
    email: 'lab1.sentinelai@gmail.com',
    displayName: 'Sentinel AI-X Admin',
    role: 'super_admin',
    assignedFloor: null,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'sentinel123',
  },
  {
    uid: 'offline-floor-mgr',
    email: 'floor@sentinelai-x.com',
    displayName: 'Floor 1 Manager',
    role: 'floor_manager',
    assignedFloor: 1,
    assignedRoom: null,
    active: true,
    verifiedSource: 'firestore',
    password: 'floor123',
  },
  {
    uid: 'offline-room-user',
    email: 'room@sentinelai-x.com',
    displayName: 'Suite 101 User',
    role: 'room_user',
    assignedFloor: 1,
    assignedRoom: 101,
    active: true,
    verifiedSource: 'firestore',
    password: 'room123',
  },
];

function readDb(): OfflineDatabaseSchema {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OfflineDatabaseSchema>;
      if (Array.isArray(parsed.users) && parsed.users.length > 0) {
        return {
          users: parsed.users,
          access_requests: Array.isArray(parsed.access_requests) ? parsed.access_requests : [],
        };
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
