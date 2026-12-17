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

export interface RegistrationRequestRow {
  id: string;
  fullName: string;
  personalEmail: string;
  phone: string;
  accountType: 'room_user' | 'floor_manager';
  floor: number;
  roomNumber: number | null;
  approverEmail: string;
  approvalToken: string;
  tokenExpiresAt: string;
  tokenUsed: boolean;
  status: 'pending' | 'approved' | 'rejected';
  password: string;
  createdAt: string;
}

export interface AuditLogRow {
  id: string;
  action: string;
  actor: string;
  target: string;
  details: string;
  createdAt: string;
}

const DB_KEY = 'bms_sentinel_offline_sqlite_v2';
const SESSION_KEY = 'bms_sentinel_offline_session_v1';

interface OfflineDatabaseSchema {
  users: OfflineUserRow[];
  access_requests: OfflineAccessRequestRow[];
  registration_requests: RegistrationRequestRow[];
  audit_logs: AuditLogRow[];
}

function hashPin(roomNumber: number, pin: string): string {
  const input = `bms-pin:${roomNumber}:${pin}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const ROOM_PIN_HASHES: Record<number, string> = Object.fromEntries(
  Array.from({ length: 5 }, (_, fIdx) => {
    const floor = fIdx + 1;
    return Array.from({ length: 10 }, (__, rIdx) => {
      const room = floor * 100 + (rIdx + 1);
      const defaultPin = String(room).padStart(4, '0');
      return [room, hashPin(room, defaultPin)];
    });
  }).flat()
);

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
          registration_requests: Array.isArray(parsed.registration_requests)
            ? parsed.registration_requests
            : [],
          audit_logs: Array.isArray(parsed.audit_logs) ? parsed.audit_logs : [],
        };
        if (migrated) writeDb(schema);
        return schema;
      }
    }
  } catch {
    // Fallback to seed data if storage is corrupted
  }
  const initial: OfflineDatabaseSchema = {
    users: SEED_USERS,
    access_requests: [],
    registration_requests: [],
    audit_logs: [],
  };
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

  registerCustomerWithPin(input: {
    fullName: string;
    personalEmail: string;
    phone: string;
    accountType: 'room_user' | 'floor_manager';
    floor: number;
    roomNumber: number | null;
    roomPin: string;
    password: string;
  }): RegistrationRequestRow {
    const db = readDb();
    const normalizedEmail = input.personalEmail.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }
    if (
      db.registration_requests.some(
        (r) => r.personalEmail.toLowerCase() === normalizedEmail && r.status === 'pending'
      )
    ) {
      throw new Error('A pending registration already exists for this email.');
    }

    if (input.accountType === 'room_user') {
      if (!input.roomNumber) throw new Error('Please select a room.');
      const expectedHash = ROOM_PIN_HASHES[input.roomNumber];
      if (!expectedHash || hashPin(input.roomNumber, input.roomPin.trim()) !== expectedHash) {
        throw new Error('Invalid Room PIN for the selected room.');
      }
    }

    const approverEmail =
      input.accountType === 'floor_manager'
        ? 'adminsentinelai@gmail.com'
        : `room${input.roomNumber}@sentinelai-x.com`;

    const row: RegistrationRequestRow = {
      id: `reg-${Date.now()}`,
      fullName: input.fullName.trim(),
      personalEmail: normalizedEmail,
      phone: input.phone.trim(),
      accountType: input.accountType,
      floor: input.floor,
      roomNumber: input.accountType === 'room_user' ? input.roomNumber : null,
      approverEmail,
      approvalToken: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      tokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      tokenUsed: false,
      status: 'pending',
      password: input.password,
      createdAt: new Date().toISOString(),
    };
    db.registration_requests.push(row);
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'REGISTRATION_REQUESTED',
      actor: normalizedEmail,
      target: approverEmail,
      details: `Pending ${input.accountType} request for Floor ${input.floor}${input.roomNumber ? ` Room ${input.roomNumber}` : ''}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return row;
  },

  approveRegistrationByToken(token: string): RegistrationRequestRow {
    const db = readDb();
    const req = db.registration_requests.find((r) => r.approvalToken === token);
    if (!req) throw new Error('Invalid approval token.');
    if (req.tokenUsed) throw new Error('Approval token has already been used.');
    if (new Date(req.tokenExpiresAt).getTime() < Date.now()) {
      throw new Error('Approval token has expired.');
    }

    req.status = 'approved';
    req.tokenUsed = true;
    db.users.push({
      uid: `cust-${Date.now()}`,
      email: req.personalEmail,
      displayName: req.fullName,
      role: req.accountType,
      assignedFloor: req.floor,
      assignedRoom: req.roomNumber,
      active: true,
      verifiedSource: 'firestore',
      password: req.password,
    });
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'REGISTRATION_APPROVED',
      actor: req.approverEmail,
      target: req.personalEmail,
      details: `Approved ${req.accountType} access`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return req;
  },

  rejectRegistrationByToken(token: string): RegistrationRequestRow {
    const db = readDb();
    const req = db.registration_requests.find((r) => r.approvalToken === token);
    if (!req) throw new Error('Invalid approval token.');
    if (req.tokenUsed) throw new Error('Approval token has already been used.');
    req.status = 'rejected';
    req.tokenUsed = true;
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'REGISTRATION_REJECTED',
      actor: req.approverEmail,
      target: req.personalEmail,
      details: `Rejected ${req.accountType} access`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return req;
  },

  revokeCustomerAccess(uid: string): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user) throw new Error('User not found.');
    user.active = false;
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'ACCESS_REVOKED',
      actor: 'adminsentinelai@gmail.com',
      target: user.email,
      details: 'Customer access revoked',
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  getRegistrationRequests(): RegistrationRequestRow[] {
    return readDb().registration_requests;
  },
};
