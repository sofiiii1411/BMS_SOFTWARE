import { CountryCode } from 'libphonenumber-js';
import { AuthenticatedUserProfile } from '../auth/rbac';
import { computeExpiryUtcIsoInZone, formatIST, IST_TIMEZONE } from '../utils/istTime';
import { validatePhoneNumber } from '../utils/phoneValidation';
import { validateFullName } from '../utils/nameValidation';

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
  requested_duration_hours?: number;
  requested_duration_label?: string;
  requested_expiry_time_24h?: string;
  requested_expiry_timezone?: string;
  requested_expires_at?: string;
  deletion_retention_days?: number | null;
  bhk?: BhkCategory | null;
  paymentRequired?: boolean;
  paymentId?: string | null;
}

export type BhkCategory = '1 BHK' | '2 BHK';

export type PaymentStatus = 'pending' | 'successful' | 'failed' | 'cancelled';

export interface RoomConfigRow {
  roomNumber: number;
  floor: number;
  bhk: BhkCategory;
  paymentEligible: boolean;
}

export interface PricingTierRow {
  id: string;
  label: string;
  hours: number;
  price1Bhk: number;
  price2Bhk: number;
  enabled: boolean;
}

export interface PaymentRecordRow {
  id: string;
  registrationId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  floor: number;
  roomNumber: number;
  bhk: BhkCategory;
  durationLabel: string;
  hours: number;
  amountInr: number;
  upiNumber: string;
  status: PaymentStatus;
  referenceId: string;
  receiptNumber?: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  createdAt: string;
}

export type RoomGridStatus =
  | 'available'
  | 'booked'
  | 'pending'
  | 'held_by_other'
  | 'selected_by_you'
  | 'maintenance';

export interface RoomLockRow {
  roomNumber: number;
  floorNumber: number;
  lockOwnerId: string;
  accessStart: string;
  accessEnd: string;
  lockCreatedAt: string;
  lockExpiresAt: string;
  lockStatus: 'active' | 'released' | 'expired';
}

export interface RoomAvailabilityItem {
  roomNumber: number;
  floor: number;
  bhk: BhkCategory;
  status: RoomGridStatus;
  lockExpiresAt?: string | null;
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
  room_configs?: RoomConfigRow[];
  pricing_tiers?: PricingTierRow[];
  custom_pricing_rule?: { perHour1Bhk: number; perHour2Bhk: number };
  payment_records?: PaymentRecordRow[];
  room_locks?: RoomLockRow[];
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
          const normalizedEmail = (nextEmail || u.email).toLowerCase();
          const isSeedAccount = SEED_USERS.some((s) => s.email.toLowerCase() === normalizedEmail);
          if (nextEmail || (isSeedAccount && u.password !== 'Sobia123@')) {
            migrated = true;
            return {
              ...u,
              email: nextEmail || u.email,
              password: isSeedAccount ? 'Sobia123@' : u.password,
            };
          }
          return u;
        });
        for (const seed of SEED_USERS) {
          if (!users.some((u) => u.email.toLowerCase() === seed.email.toLowerCase())) {
            users.push(seed);
            migrated = true;
          }
        }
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
    if (!row) {
      const normalized = email.trim().toLowerCase();
      const pendingReq = readDb().registration_requests.find(
        (r) => r.personalEmail.toLowerCase() === normalized && r.status === 'pending' && r.password === password
      );
      if (pendingReq) {
        throw new Error(
          pendingReq.paymentRequired
            ? 'Your registration is pending payment verification.'
            : 'Your registration is pending administrator approval.'
        );
      }
      throw new Error('Invalid email or password.');
    }
    if (row.password !== password) {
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
    phoneCountry?: CountryCode;
    accountType: 'room_user' | 'floor_manager';
    floor: number;
    roomNumber: number | null;
    roomPin: string;
    password: string;
    requestedDurationDays?: number;
    expiryTime24h?: string;
    expiryTimeZone?: string;
    deletionRetentionDays?: number | null;
  }): RegistrationRequestRow {
    const nameCheck = validateFullName(input.fullName);
    if (!nameCheck.valid) {
      throw new Error(nameCheck.error || 'Invalid full name.');
    }
    const phoneCheck = validatePhoneNumber(input.phone, input.phoneCountry ?? 'IN');
    if (!phoneCheck.valid || !phoneCheck.e164) {
      throw new Error(phoneCheck.error || 'Invalid phone number.');
    }

    const db = readDb();
    const normalizedEmail = input.personalEmail.trim().toLowerCase();
    const beforePendingCount = db.registration_requests.length;
    db.registration_requests = db.registration_requests.filter(
      (r) => !(r.personalEmail.toLowerCase() === normalizedEmail && r.status === 'pending')
    );
    if (db.registration_requests.length !== beforePendingCount) {
      writeDb(db);
    }

    if (input.accountType === 'room_user') {
      if (!input.roomNumber) throw new Error('Please select a room.');
      const expectedHash = ROOM_PIN_HASHES[input.roomNumber];
      if (!expectedHash || hashPin(input.roomNumber, input.roomPin.trim()) !== expectedHash) {
        throw new Error('Invalid Room PIN for the selected room.');
      }
      const reqStartIso = new Date().toISOString();
      const reqEndIso = computeExpiryUtcIsoInZone(
        Date.now(),
        Math.max(1, Math.floor(input.requestedDurationDays ?? 30)),
        input.expiryTime24h || '23:59',
        input.expiryTimeZone || IST_TIMEZONE
      );
      const avail = this.getRoomAvailabilityForFloor(input.floor, reqStartIso, reqEndIso, 'submit-check');
      const roomItem = avail.find((r) => r.roomNumber === input.roomNumber);
      if (roomItem && (roomItem.status === 'booked' || roomItem.status === 'pending')) {
        throw new Error('This room is unavailable during your selected access period. Please choose another time or room.');
      }
    }

    const approverEmail =
      input.accountType === 'floor_manager'
        ? 'adminsentinelai@gmail.com'
        : `room${input.roomNumber}@sentinelai-x.com`;

    const requestedDurationDays = Math.max(1, Math.floor(input.requestedDurationDays ?? 30));
    const expiryTime24h = input.expiryTime24h || '23:59';
    const expiryTimeZone = input.expiryTimeZone || IST_TIMEZONE;
    const deletionRetentionDays =
      input.deletionRetentionDays === undefined ? 30 : input.deletionRetentionDays;
    const requestedExpiresAt = computeExpiryUtcIsoInZone(
      Date.now(),
      requestedDurationDays,
      expiryTime24h,
      expiryTimeZone
    );

    const row: RegistrationRequestRow = {
      id: `reg-${Date.now()}`,
      fullName: nameCheck.normalized,
      personalEmail: normalizedEmail,
      phone: phoneCheck.e164,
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
      requested_expiry_timezone: expiryTimeZone,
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
    if (req.paymentRequired && req.paymentId && options?.actorEmail !== 'self-checkout') {
      const payment = (db.payment_records ?? []).find((p) => p.id === req.paymentId);
      if (!payment || payment.status !== 'successful') {
        throw new Error('Cannot approve: required QR payment is not yet verified.');
      }
    }

    const approvedDurationDays =
      options?.approvedDurationDays ?? req.requested_duration_days ?? 30;
    const accessStartedAt = new Date(nowMs).toISOString();
    const accessExpiresAt =
      options?.customExpiresAtIso ??
      computeExpiryUtcIsoInZone(
        nowMs,
        approvedDurationDays,
        req.requested_expiry_time_24h || '23:59',
        req.requested_expiry_timezone || IST_TIMEZONE
      );

    if (req.accountType === 'room_user' && req.roomNumber) {
      const reqStart = new Date(accessStartedAt).getTime();
      const reqEnd = new Date(accessExpiresAt).getTime();
      const conflict = db.users.some(
        (u) =>
          !u.is_permanent &&
          u.assignedRoom === req.roomNumber &&
          u.active &&
          (u.account_status === 'active' || !u.account_status) &&
          u.access_started_at &&
          u.access_expires_at &&
          new Date(u.access_started_at).getTime() < reqEnd &&
          new Date(u.access_expires_at).getTime() > reqStart
      );
      if (conflict) {
        throw new Error('Cannot approve: room already has an overlapping confirmed assignment.');
      }
    }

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
      expiry_timezone: req.requested_expiry_timezone || IST_TIMEZONE,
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

  setUserActiveState(email: string, active: boolean): void {
    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) return;
    user.active = active;
    user.account_status = active ? 'active' : 'revoked';
    writeDb(db);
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

  getRoomConfigs(): RoomConfigRow[] {
    const db = readDb();
    if (!db.room_configs || db.room_configs.length === 0) {
      const configs: RoomConfigRow[] = [];
      for (let f = 1; f <= 5; f++) {
        for (let r = 1; r <= 10; r++) {
          const roomNumber = f * 100 + r;
          configs.push({
            roomNumber,
            floor: f,
            bhk: r <= 5 ? '1 BHK' : '2 BHK',
            paymentEligible: false,
          });
        }
      }
      db.room_configs = configs;
      writeDb(db);
    }
    return db.room_configs;
  },

  getRoomConfig(roomNumber: number): RoomConfigRow {
    const found = this.getRoomConfigs().find((c) => c.roomNumber === roomNumber);
    if (!found) throw new Error(`Room ${roomNumber} configuration not found.`);
    return found;
  },

  updateRoomConfig(
    roomNumber: number,
    patch: Partial<Pick<RoomConfigRow, 'bhk' | 'paymentEligible'>>,
    actorEmail = 'adminsentinelai@gmail.com'
  ): RoomConfigRow {
    const configs = this.getRoomConfigs();
    const db = readDb();
    db.room_configs = configs;
    const idx = db.room_configs.findIndex((c) => c.roomNumber === roomNumber);
    if (idx === -1) throw new Error(`Room ${roomNumber} not found.`);
    db.room_configs[idx] = { ...db.room_configs[idx], ...patch };
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'ROOM_CONFIG_UPDATED',
      actor: actorEmail,
      target: `Room ${roomNumber}`,
      details: `Updated room config: ${JSON.stringify(patch)}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return db.room_configs[idx];
  },

  getPricingTiers(): PricingTierRow[] {
    const db = readDb();
    if (!db.pricing_tiers || db.pricing_tiers.length === 0) {
      db.pricing_tiers = [
        { id: '1h', label: '1 Hour', hours: 1, price1Bhk: 300, price2Bhk: 450, enabled: true },
        { id: '2h', label: '2 Hours', hours: 2, price1Bhk: 500, price2Bhk: 750, enabled: true },
        { id: '3h', label: '3 Hours', hours: 3, price1Bhk: 700, price2Bhk: 1050, enabled: true },
        { id: '6h', label: '6 Hours', hours: 6, price1Bhk: 1000, price2Bhk: 1500, enabled: true },
        { id: '12h', label: '12 Hours', hours: 12, price1Bhk: 1500, price2Bhk: 2200, enabled: true },
        { id: '1d', label: '1 Day', hours: 24, price1Bhk: 2000, price2Bhk: 2800, enabled: true },
        { id: '2d', label: '2 Days', hours: 48, price1Bhk: 3000, price2Bhk: 4200, enabled: true },
        { id: '3d', label: '3 Days', hours: 72, price1Bhk: 3800, price2Bhk: 5300, enabled: true },
        { id: '5d', label: '5 Days', hours: 120, price1Bhk: 5000, price2Bhk: 7000, enabled: true },
        { id: '7d', label: '7 Days', hours: 168, price1Bhk: 6000, price2Bhk: 8400, enabled: true },
        { id: '10d', label: '10 Days', hours: 240, price1Bhk: 7500, price2Bhk: 10500, enabled: true },
        { id: '15d', label: '15 Days', hours: 360, price1Bhk: 9500, price2Bhk: 13300, enabled: true },
        { id: '30d', label: '30 Days', hours: 720, price1Bhk: 15000, price2Bhk: 21000, enabled: true },
      ];
      writeDb(db);
    }
    return db.pricing_tiers;
  },

  updatePricingTier(
    id: string,
    patch: Partial<Pick<PricingTierRow, 'price1Bhk' | 'price2Bhk' | 'enabled'>>,
    actorEmail = 'adminsentinelai@gmail.com'
  ): PricingTierRow {
    const tiers = this.getPricingTiers();
    const db = readDb();
    db.pricing_tiers = tiers;
    const idx = db.pricing_tiers.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Pricing tier not found.');
    db.pricing_tiers[idx] = { ...db.pricing_tiers[idx], ...patch };
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'PRICING_UPDATED',
      actor: actorEmail,
      target: db.pricing_tiers[idx].label,
      details: `Updated pricing: ${JSON.stringify(patch)}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return db.pricing_tiers[idx];
  },

  getCustomPricingRule(): { perHour1Bhk: number; perHour2Bhk: number } {
    const db = readDb();
    return db.custom_pricing_rule ?? { perHour1Bhk: 250, perHour2Bhk: 350 };
  },

  updateCustomPricingRule(
    rule: { perHour1Bhk: number; perHour2Bhk: number },
    actorEmail = 'adminsentinelai@gmail.com'
  ): void {
    const db = readDb();
    db.custom_pricing_rule = rule;
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'CUSTOM_PRICING_UPDATED',
      actor: actorEmail,
      target: 'Custom Duration Rule',
      details: `1 BHK: ₹${rule.perHour1Bhk}/hr, 2 BHK: ₹${rule.perHour2Bhk}/hr`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  },

  calculateRoomPrice(
    roomNumber: number,
    durationId: string,
    customHours?: number
  ): { bhk: BhkCategory; paymentEligible: boolean; label: string; hours: number; amountInr: number } {
    const room = this.getRoomConfig(roomNumber);
    if (durationId === 'custom') {
      const hours = Math.max(1, Math.floor(customHours || 24));
      const rule = this.getCustomPricingRule();
      const rate = room.bhk === '1 BHK' ? rule.perHour1Bhk : rule.perHour2Bhk;
      return {
        bhk: room.bhk,
        paymentEligible: room.paymentEligible,
        label: `${hours} Hours (Custom)`,
        hours,
        amountInr: hours * rate,
      };
    }
    const tier = this.getPricingTiers().find((t) => t.id === durationId && t.enabled);
    if (!tier) throw new Error('Selected duration is not available.');
    return {
      bhk: room.bhk,
      paymentEligible: room.paymentEligible,
      label: tier.label,
      hours: tier.hours,
      amountInr: room.bhk === '1 BHK' ? tier.price1Bhk : tier.price2Bhk,
    };
  },

  createPaymentRequest(input: {
    registrationId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    floor: number;
    roomNumber: number;
    durationId: string;
    customHours?: number;
  }): PaymentRecordRow {
    const calc = this.calculateRoomPrice(input.roomNumber, input.durationId, input.customHours);
    const db = readDb();
    if (!db.payment_records) db.payment_records = [];
    const existing = db.payment_records.find(
      (p) => p.registrationId === input.registrationId && p.status === 'pending'
    );
    if (existing) return existing;

    const record: PaymentRecordRow = {
      id: `pay-${Date.now()}`,
      registrationId: input.registrationId,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      floor: input.floor,
      roomNumber: input.roomNumber,
      bhk: calc.bhk,
      durationLabel: calc.label,
      hours: calc.hours,
      amountInr: calc.amountInr,
      upiNumber: '+91 9342858152',
      status: 'pending',
      referenceId: `BMSPAY-${Date.now().toString(36).toUpperCase()}`,
      receiptNumber: null,
      verifiedBy: null,
      verifiedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.payment_records.push(record);
    const regIdx = db.registration_requests.findIndex((r) => r.id === input.registrationId);
    if (regIdx !== -1) {
      db.registration_requests[regIdx].paymentRequired = true;
      db.registration_requests[regIdx].paymentId = record.id;
      db.registration_requests[regIdx].bhk = calc.bhk;
    }
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: 'PAYMENT_INITIATED',
      actor: input.customerEmail,
      target: record.referenceId,
      details: `Pending ₹${calc.amountInr} (${calc.bhk}, ${calc.label}) for Room ${input.roomNumber}`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return record;
  },

  getPaymentRecords(): PaymentRecordRow[] {
    return readDb().payment_records ?? [];
  },

  verifyPayment(
    paymentId: string,
    status: Exclude<PaymentStatus, 'pending'>,
    actorEmail = 'adminsentinelai@gmail.com'
  ): PaymentRecordRow {
    const db = readDb();
    if (!db.payment_records) db.payment_records = [];
    const idx = db.payment_records.findIndex((p) => p.id === paymentId);
    if (idx === -1) {
      if (actorEmail === 'self-checkout') {
        const fallback: PaymentRecordRow = {
          id: paymentId,
          registrationId: '',
          customerName: '',
          customerEmail: '',
          customerPhone: '',
          floor: 1,
          roomNumber: 101,
          bhk: '1 BHK',
          durationLabel: '',
          hours: 0,
          amountInr: 0,
          upiNumber: '+91 9342858152',
          status,
          referenceId: paymentId,
          receiptNumber: `RCPT-${Date.now().toString(36).toUpperCase()}`,
          verifiedBy: actorEmail,
          verifiedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        db.payment_records.push(fallback);
        writeDb(db);
        return fallback;
      }
      throw new Error('Payment record not found.');
    }
    const nowIso = new Date().toISOString();
    db.payment_records[idx] = {
      ...db.payment_records[idx],
      status,
      verifiedBy: actorEmail,
      verifiedAt: nowIso,
      receiptNumber: status === 'successful' ? `RCPT-${Date.now().toString(36).toUpperCase()}` : null,
    };
    db.audit_logs.push({
      id: `aud-${Date.now()}`,
      action: `PAYMENT_${status.toUpperCase()}`,
      actor: actorEmail,
      target: db.payment_records[idx].referenceId,
      details: `Payment marked ${status} for ${db.payment_records[idx].customerEmail} (₹${db.payment_records[idx].amountInr})`,
      createdAt: nowIso,
    });
    const updatedPayment = db.payment_records[idx];
    writeDb(db);

    if (status === 'successful') {
      const reg = this.getRegistrationRequests().find((r) => r.id === updatedPayment.registrationId);
      if (reg && reg.status === 'pending' && !reg.tokenUsed) {
        this.approveRegistrationByToken(reg.approvalToken, { actorEmail });
      }
    }

    return updatedPayment;
  },

  getActiveBookedUserForRoom(roomNumber: number, nowMs = Date.now()): OfflineUserRow | null {
    const db = readDb();
    const defaultRoomEmail = `room${roomNumber}@sentinelai-x.com`;
    const user = db.users.find((u) => {
      if (u.is_permanent || u.assignedRoom !== roomNumber || !u.active) return false;
      if (u.email.toLowerCase() === defaultRoomEmail) return false;
      if (u.account_status && u.account_status !== 'active') return false;
      if (!u.access_expires_at) return true;
      return new Date(u.access_expires_at).getTime() > nowMs;
    });
    return user ?? null;
  },

  getRoomAvailabilityForFloor(
    floor: number,
    requestedStartIso: string,
    requestedEndIso: string,
    currentClientId: string,
    nowMs = Date.now()
  ): RoomAvailabilityItem[] {
    const db = readDb();
    const configs = this.getRoomConfigs().filter((c) => c.floor === floor);
    if (!db.room_locks) db.room_locks = [];

    let locksChanged = false;
    for (const lock of db.room_locks) {
      if (lock.lockStatus === 'active' && new Date(lock.lockExpiresAt).getTime() <= nowMs) {
        lock.lockStatus = 'expired';
        locksChanged = true;
      }
    }
    if (locksChanged) writeDb(db);

    const reqStart = new Date(requestedStartIso).getTime();
    const reqEnd = new Date(requestedEndIso).getTime();
    const overlaps = (sIso?: string | null, eIso?: string | null) => {
      if (!sIso || !eIso) return false;
      const s = new Date(sIso).getTime();
      const e = new Date(eIso).getTime();
      return s < reqEnd && e > reqStart;
    };

    return configs.map((cfg) => {
      const RESIDENTIAL_BOOKABLE_ROOMS = new Set([201, 202, 203, 207, 208, 401, 402, 403, 501]);
      if (!RESIDENTIAL_BOOKABLE_ROOMS.has(cfg.roomNumber)) {
        return { roomNumber: cfg.roomNumber, floor, bhk: cfg.bhk, status: 'maintenance' };
      }

      const defaultRoomEmail = `room${cfg.roomNumber}@sentinelai-x.com`;
      const hasConfirmed = db.users.some(
        (u) =>
          !u.is_permanent &&
          u.email.toLowerCase() !== defaultRoomEmail &&
          u.assignedRoom === cfg.roomNumber &&
          u.active &&
          (u.account_status === 'active' || !u.account_status) &&
          overlaps(u.access_started_at, u.access_expires_at)
      );
      if (hasConfirmed) {
        return { roomNumber: cfg.roomNumber, floor, bhk: cfg.bhk, status: 'booked' };
      }

      const PENDING_HOLD_MS = 10 * 60 * 1000;
      const hasPending = db.registration_requests.some(
        (r) =>
          r.roomNumber === cfg.roomNumber &&
          r.status === 'pending' &&
          nowMs - new Date(r.createdAt).getTime() < PENDING_HOLD_MS &&
          overlaps(r.createdAt, r.requested_expires_at)
      );
      if (hasPending) {
        return { roomNumber: cfg.roomNumber, floor, bhk: cfg.bhk, status: 'pending' };
      }

      const activeLock = db.room_locks!.find(
        (l) =>
          l.roomNumber === cfg.roomNumber &&
          l.lockStatus === 'active' &&
          new Date(l.lockExpiresAt).getTime() > nowMs &&
          overlaps(l.accessStart, l.accessEnd)
      );
      if (activeLock) {
        return {
          roomNumber: cfg.roomNumber,
          floor,
          bhk: cfg.bhk,
          status: activeLock.lockOwnerId === currentClientId ? 'selected_by_you' : 'held_by_other',
          lockExpiresAt: activeLock.lockExpiresAt,
        };
      }

      return { roomNumber: cfg.roomNumber, floor, bhk: cfg.bhk, status: 'available' };
    });
  },

  acquireRoomLock(
    roomNumber: number,
    floorNumber: number,
    lockOwnerId: string,
    accessStart: string,
    accessEnd: string,
    nowMs = Date.now()
  ): RoomLockRow {
    const availability = this.getRoomAvailabilityForFloor(
      floorNumber,
      accessStart,
      accessEnd,
      lockOwnerId,
      nowMs
    );
    const target = availability.find((r) => r.roomNumber === roomNumber);
    if (!target) throw new Error(`Room ${roomNumber} not found.`);
    if (target.status === 'maintenance') {
      throw new Error('Only residential apartments (1 BHK, 2 BHK, 3 BHK) are available for room booking.');
    }
    if (target.status === 'booked') {
      throw new Error('This room is already assigned. Please select another available room.');
    }
    if (target.status === 'pending') {
      throw new Error('This room has a pending access request. Please select another available room.');
    }
    if (target.status === 'held_by_other') {
      throw new Error('This room is currently being selected by another user.');
    }

    const db = readDb();
    if (!db.room_locks) db.room_locks = [];
    for (const l of db.room_locks) {
      if (l.lockOwnerId === lockOwnerId && l.lockStatus === 'active') {
        l.lockStatus = 'released';
      }
    }
    const newLock: RoomLockRow = {
      roomNumber,
      floorNumber,
      lockOwnerId,
      accessStart,
      accessEnd,
      lockCreatedAt: new Date(nowMs).toISOString(),
      lockExpiresAt: new Date(nowMs + 5 * 60 * 1000).toISOString(),
      lockStatus: 'active',
    };
    db.room_locks.push(newLock);
    writeDb(db);
    return newLock;
  },

  releaseRoomLock(lockOwnerId: string, roomNumber?: number): void {
    const db = readDb();
    if (!db.room_locks) return;
    let changed = false;
    for (const l of db.room_locks) {
      if (
        l.lockOwnerId === lockOwnerId &&
        l.lockStatus === 'active' &&
        (roomNumber === undefined || l.roomNumber === roomNumber)
      ) {
        l.lockStatus = 'released';
        changed = true;
      }
    }
    if (changed) writeDb(db);
  },
};
