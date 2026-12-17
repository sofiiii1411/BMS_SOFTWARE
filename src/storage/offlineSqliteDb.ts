import { AuthenticatedUserProfile } from '../auth/rbac';
import { computeExpiryUtcIso, formatIST } from '../utils/istTime';

export type AccountLifecycleStatus =
  | 'active'
  | 'pending'
  | 'expired'
  | 'scheduled_for_deletion'
  | 'deleted'
  | 'revoked';

export type DeletionStatus = 'none' | 'scheduled' | 'deleted';

export type ExpiryNotificationStage = '3d' | '1d' | '1h' | 'expired' | 'del_3d' | 'deleted';

export interface OfflineUserRow extends AuthenticatedUserProfile {
  password: string;
  is_permanent?: boolean;
  access_started_at?: string | null;
  access_expires_at?: string | null;
  expiry_timezone?: string;
  requested_duration_days?: number | null;
  approved_duration_days?: number | null;
  deletion_scheduled_at?: string | null;
  deletion_retention_days?: number | null;
  account_status?: AccountLifecycleStatus;
  last_expiry_notification?: ExpiryNotificationStage | null;
  deletion_status?: DeletionStatus;
  deleted_at?: string | null;
  createdAt?: string;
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
  requested_duration_days?: number;
  requested_expiry_time_24h?: string;
  requested_expires_at?: string;
  deletion_retention_days?: number | null;
}

export interface NotificationLogRow {
  id: string;
  recipientEmail: string;
  stage: ExpiryNotificationStage;
  subject: string;
  body: string;
  sentAt: string;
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
  notification_logs?: NotificationLogRow[];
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

  verifyCredentials(email: string, password: string, nowMs = Date.now()): AuthenticatedUserProfile {
    this.runExpiryWorker(nowMs);
    const row = this.selectUserByEmail(email);
    if (!row || row.password !== password) {
      throw new Error('Invalid email or password.');
    }
    if (row.account_status === 'deleted') {
      throw new Error('This temporary account has been permanently deleted.');
    }
    if (row.account_status === 'expired' || row.account_status === 'scheduled_for_deletion') {
      throw new Error('ACCOUNT EXPIRED: Your temporary access has expired.');
    }
    if (!row.active || row.account_status === 'revoked') {
      throw new Error('This BMS account is currently deactivated.');
    }
    const { password: _pw, ...profile } = row;
    return profile;
  },

  saveSession(profile: AuthenticatedUserProfile, rememberMe: boolean): void {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, JSON.stringify(profile));
  },

  getSession(nowMs = Date.now()): AuthenticatedUserProfile | null {
    try {
      this.runExpiryWorker(nowMs);
      const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const profile = JSON.parse(raw) as AuthenticatedUserProfile;
      const row = this.selectUserByEmail(profile.email);
      if (!row || !row.active || row.account_status === 'expired' || row.account_status === 'scheduled_for_deletion' || row.account_status === 'deleted' || row.account_status === 'revoked') {
        this.clearSession();
        return null;
      }
      return profile;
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
    requestedDurationDays?: number;
    expiryTime24h?: string;
    deletionRetentionDays?: number | null;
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

    const requestedDurationDays = Math.max(1, Math.floor(input.requestedDurationDays ?? 30));
    const expiryTime24h = input.expiryTime24h || '23:59';
    const deletionRetentionDays =
      input.deletionRetentionDays === undefined ? 30 : input.deletionRetentionDays;
    const requestedExpiresAt = computeExpiryUtcIso(Date.now(), requestedDurationDays, expiryTime24h);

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
      requested_duration_days: requestedDurationDays,
      requested_expiry_time_24h: expiryTime24h,
      requested_expires_at: requestedExpiresAt,
      deletion_retention_days: deletionRetentionDays,
    };
    db.registration_requests.push(row);
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'REGISTRATION_REQUESTED',
      actor: normalizedEmail,
      target: approverEmail,
      details: `Pending ${input.accountType} request for Floor ${input.floor}${input.roomNumber ? ` Room ${input.roomNumber}` : ''} (${requestedDurationDays}d, expires ${formatIST(requestedExpiresAt)})`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return row;
  },

  approveRegistrationByToken(
    token: string,
    options?: {
      approvedDurationDays?: number;
      customExpiresAtIso?: string;
      actorEmail?: string;
      nowMs?: number;
    }
  ): RegistrationRequestRow {
    const db = readDb();
    const req = db.registration_requests.find((r) => r.approvalToken === token);
    if (!req) throw new Error('Invalid approval token.');
    if (req.tokenUsed) throw new Error('Approval token has already been used.');
    const nowMs = options?.nowMs ?? Date.now();
    if (new Date(req.tokenExpiresAt).getTime() < nowMs) {
      throw new Error('Approval token has expired.');
    }

    const approvedDurationDays =
      options?.approvedDurationDays ?? req.requested_duration_days ?? 30;
    const accessStartedAt = new Date(nowMs).toISOString();
    const accessExpiresAt =
      options?.customExpiresAtIso ??
      computeExpiryUtcIso(nowMs, approvedDurationDays, req.requested_expiry_time_24h || '23:59');

    req.status = 'approved';
    req.tokenUsed = true;
    db.users.push({
      uid: `cust-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      email: req.personalEmail,
      displayName: req.fullName,
      role: req.accountType,
      assignedFloor: req.floor,
      assignedRoom: req.roomNumber,
      active: true,
      verifiedSource: 'firestore',
      password: req.password,
      is_permanent: false,
      access_started_at: accessStartedAt,
      access_expires_at: accessExpiresAt,
      expiry_timezone: 'Asia/Kolkata',
      requested_duration_days: req.requested_duration_days ?? 30,
      approved_duration_days: approvedDurationDays,
      deletion_retention_days: req.deletion_retention_days ?? null,
      deletion_scheduled_at: null,
      account_status: 'active',
      last_expiry_notification: null,
      deletion_status: 'none',
      deleted_at: null,
      createdAt: req.createdAt,
    });
    db.audit_logs.push({
      id: `aud-${nowMs}`,
      action: 'REGISTRATION_APPROVED',
      actor: options?.actorEmail ?? req.approverEmail,
      target: req.personalEmail,
      details: `Approved ${req.accountType} access for ${approvedDurationDays}d (expires ${formatIST(accessExpiresAt)})`,
      createdAt: new Date(nowMs).toISOString(),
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

  getNotificationLogs(): NotificationLogRow[] {
    return readDb().notification_logs ?? [];
  },

  getAuditLogs(): AuditLogRow[] {
    return readDb().audit_logs;
  },

  getLifecycleAccounts(): OfflineUserRow[] {
    return readDb().users.filter((u) => !u.is_permanent && !u.uid.startsWith('seed-'));
  },

  runExpiryWorker(nowMs = Date.now()): { expiredCount: number; deletedCount: number; notificationsSent: number } {
    const db = readDb();
    if (!db.notification_logs) db.notification_logs = [];
    let changed = false;
    let expiredCount = 0;
    let deletedCount = 0;
    let notificationsSent = 0;
    const nowIso = new Date(nowMs).toISOString();

    const recordNotification = (user: OfflineUserRow, stage: ExpiryNotificationStage, subject: string, body: string) => {
      if (user.last_expiry_notification === stage) return;
      user.last_expiry_notification = stage;
      db.notification_logs!.push({
        id: `notif-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
        recipientEmail: user.email,
        stage,
        subject,
        body,
        sentAt: nowIso,
      });
      notificationsSent++;
      changed = true;
    };

    for (const user of db.users) {
      if (user.is_permanent || user.uid.startsWith('seed-')) continue;
      if (user.account_status === 'deleted') continue;

      if (user.access_expires_at && (user.account_status === 'active' || !user.account_status)) {
        const expMs = new Date(user.access_expires_at).getTime();
        const remainingMs = expMs - nowMs;

        if (remainingMs <= 0) {
          user.active = false;
          expiredCount++;
          if (user.deletion_retention_days && user.deletion_retention_days > 0) {
            const delMs = expMs + user.deletion_retention_days * 24 * 3600 * 1000;
            user.deletion_scheduled_at = new Date(delMs).toISOString();
            user.deletion_status = 'scheduled';
            user.account_status = 'scheduled_for_deletion';
          } else {
            user.account_status = 'expired';
          }
          db.audit_logs.push({
            id: `aud-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
            action: 'ACCOUNT_EXPIRED',
            actor: 'system_expiry_worker',
            target: user.email,
            details: `Access expired at ${formatIST(user.access_expires_at)}`,
            createdAt: nowIso,
          });
          recordNotification(
            user,
            'expired',
            'BMS SENTINELAI-X – Account Expired',
            `Your temporary access expired on ${formatIST(user.access_expires_at)}.`
          );
          changed = true;
        } else if (remainingMs <= 60 * 60 * 1000 && user.last_expiry_notification !== '1h') {
          recordNotification(
            user,
            '1h',
            'BMS SENTINELAI-X – Access Expires in 1 Hour',
            `Your access expires on ${formatIST(user.access_expires_at)}.`
          );
        } else if (remainingMs <= 24 * 3600 * 1000 && !['1d', '1h'].includes(user.last_expiry_notification || '')) {
          recordNotification(
            user,
            '1d',
            'BMS SENTINELAI-X – Access Expires in 1 Day',
            `Your access expires on ${formatIST(user.access_expires_at)}.`
          );
        } else if (remainingMs <= 3 * 24 * 3600 * 1000 && !['3d', '1d', '1h'].includes(user.last_expiry_notification || '')) {
          recordNotification(
            user,
            '3d',
            'BMS SENTINELAI-X – Access Expires in 3 Days',
            `Your access expires on ${formatIST(user.access_expires_at)}.`
          );
        }
      }

      if (user.deletion_status === 'scheduled' && user.deletion_scheduled_at) {
        const delMs = new Date(user.deletion_scheduled_at).getTime();
        const remDelMs = delMs - nowMs;
        if (remDelMs <= 0) {
          user.active = false;
          user.account_status = 'deleted';
          user.deletion_status = 'deleted';
          user.deleted_at = nowIso;
          user.password = '[DELETED]';
          deletedCount++;
          db.audit_logs.push({
            id: `aud-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
            action: 'ACCOUNT_DELETED',
            actor: 'system_expiry_worker',
            target: user.email,
            details: `Temporary account permanently deleted after retention period`,
            createdAt: nowIso,
          });
          recordNotification(
            user,
            'deleted',
            'BMS SENTINELAI-X – Temporary Account Deleted',
            `Your temporary account was permanently deleted on ${formatIST(nowIso)}.`
          );
          changed = true;
        } else if (remDelMs <= 3 * 24 * 3600 * 1000 && user.last_expiry_notification !== 'del_3d') {
          recordNotification(
            user,
            'del_3d',
            'BMS SENTINELAI-X – Account Deletion Warning (3 Days)',
            `Your expired account is scheduled for permanent deletion on ${formatIST(user.deletion_scheduled_at)}.`
          );
        }
      }
    }

    if (changed) {
      writeDb(db);
    }
    return { expiredCount, deletedCount, notificationsSent };
  },

  extendAccess(uid: string, extraDays: number, actorEmail = 'adminsentinelai@gmail.com'): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user || user.is_permanent) throw new Error('Temporary user not found.');
    const baseMs = Math.max(Date.now(), user.access_expires_at ? new Date(user.access_expires_at).getTime() : Date.now());
    const newExpIso = new Date(baseMs + extraDays * 24 * 3600 * 1000).toISOString();
    user.access_expires_at = newExpIso;
    user.approved_duration_days = (user.approved_duration_days ?? 0) + extraDays;
    user.active = true;
    user.account_status = 'active';
    user.deletion_status = 'none';
    user.deletion_scheduled_at = null;
    user.last_expiry_notification = null;
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'ACCESS_EXTENDED',
      actor: actorEmail,
      target: user.email,
      details: `Extended access by ${extraDays} days; new expiry ${formatIST(newExpIso)}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  changeExpiryDate(uid: string, newExpiresAtIso: string, actorEmail = 'adminsentinelai@gmail.com'): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user || user.is_permanent) throw new Error('Temporary user not found.');
    user.access_expires_at = newExpiresAtIso;
    if (new Date(newExpiresAtIso).getTime() > Date.now()) {
      user.active = true;
      user.account_status = 'active';
      user.deletion_status = 'none';
      user.deletion_scheduled_at = null;
      user.last_expiry_notification = null;
    }
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'EXPIRY_CHANGED',
      actor: actorEmail,
      target: user.email,
      details: `Changed expiry to ${formatIST(newExpiresAtIso)}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  revokeAccessImmediately(uid: string, actorEmail = 'adminsentinelai@gmail.com'): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user || user.is_permanent) throw new Error('Temporary user not found.');
    user.active = false;
    user.account_status = 'revoked';
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'ACCESS_REVOKED',
      actor: actorEmail,
      target: user.email,
      details: 'Administrator revoked access immediately',
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  restoreEligibleAccount(uid: string, newExpiresAtIso: string, actorEmail = 'adminsentinelai@gmail.com'): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user || user.is_permanent || user.account_status === 'deleted') {
      throw new Error('Account is not eligible for restoration.');
    }
    user.active = true;
    user.account_status = 'active';
    user.deletion_status = 'none';
    user.deletion_scheduled_at = null;
    user.access_expires_at = newExpiresAtIso;
    user.last_expiry_notification = null;
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'ACCOUNT_RESTORED',
      actor: actorEmail,
      target: user.email,
      details: `Restored account until ${formatIST(newExpiresAtIso)}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  cancelScheduledDeletion(uid: string, actorEmail = 'adminsentinelai@gmail.com'): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user || user.is_permanent) throw new Error('Temporary user not found.');
    user.deletion_status = 'none';
    user.deletion_scheduled_at = null;
    if (user.account_status === 'scheduled_for_deletion') {
      user.account_status = 'expired';
    }
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'DELETION_CANCELLED',
      actor: actorEmail,
      target: user.email,
      details: 'Cancelled scheduled deletion',
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  permanentlyDeleteAccount(uid: string, actorEmail = 'adminsentinelai@gmail.com'): void {
    const db = readDb();
    const user = db.users.find((u) => u.uid === uid);
    if (!user || user.is_permanent) throw new Error('Temporary user not found.');
    const nowIso = new Date().toISOString();
    user.active = false;
    user.account_status = 'deleted';
    user.deletion_status = 'deleted';
    user.deleted_at = nowIso;
    user.password = '[DELETED]';
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'ACCOUNT_DELETED_BY_ADMIN',
      actor: actorEmail,
      target: user.email,
      details: 'Administrator permanently deleted temporary account',
      createdAt: nowIso,
    });
    writeDb(db);
  },
};
