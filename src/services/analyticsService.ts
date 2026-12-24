import { AuthenticatedUserProfile } from '../auth/rbac';
import { BUILDING_FLOORS } from '../data/buildingDirectory';
import { offlineSqliteDb, PaymentRecordRow, RegistrationRequestRow } from '../storage/offlineSqliteDb';

export const BOOKABLE_BHK_ROOMS = new Set([201, 202, 203, 207, 208, 401, 402, 403, 501]);

export type AnalyticsDateRange = 'today' | '7d' | '30d' | '90d' | 'all';

export interface FloorMetricRow {
  floorNumber: number;
  label: string;
  totalRooms: number;
  bookableRooms: number;
  availableRooms: number;
  bookedRooms: number;
  pendingRooms: number;
  occupancyPct: number;
  avgTempC: number;
  humidityPct: number;
  co2Ppm: number;
  loadKw: number;
  energyKwh: number;
  estCostInr: number;
  activeAlerts: number;
  healthStatus: 'Healthy' | 'Warning';
}

const REFERENCE_FLOOR_TELEMETRY: Record<
  number,
  { avgTempC: number; humidityPct: number; co2Ppm: number; loadKw: number; energyKwh: number }
> = {
  1: { avgTempC: 23.5, humidityPct: 52, co2Ppm: 412, loadKw: 42.6, energyKwh: 518 },
  2: { avgTempC: 24.0, humidityPct: 54, co2Ppm: 438, loadKw: 28.4, energyKwh: 341 },
  3: { avgTempC: 23.8, humidityPct: 50, co2Ppm: 455, loadKw: 24.1, energyKwh: 296 },
  4: { avgTempC: 24.2, humidityPct: 55, co2Ppm: 420, loadKw: 26.8, energyKwh: 312 },
  5: { avgTempC: 24.0, humidityPct: 51, co2Ppm: 398, loadKw: 19.5, energyKwh: 229 },
};

function isWithinRange(iso: string | undefined, range: AnalyticsDateRange, nowMs: number): boolean {
  if (!iso || range === 'all') return true;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return false;
  const dayMs = 24 * 60 * 60 * 1000;
  if (range === 'today') return nowMs - ts <= dayMs;
  if (range === '7d') return nowMs - ts <= 7 * dayMs;
  if (range === '30d') return nowMs - ts <= 30 * dayMs;
  if (range === '90d') return nowMs - ts <= 90 * dayMs;
  return true;
}

export function getAnalyticsSnapshot(
  user: AuthenticatedUserProfile | null,
  dateRange: AnalyticsDateRange,
  floorFilter: number | 'all'
) {
  const nowMs = Date.now();
  const isSuperOrMgr = user?.role === 'super_admin' || user?.role === 'building_manager';
  const allowedFloor =
    user?.role === 'floor_manager' && user.assignedFloor
      ? user.assignedFloor
      : user?.role === 'room_user' && user.assignedRoom
      ? Math.floor(user.assignedRoom / 100)
      : null;

  const visibleFloors = BUILDING_FLOORS.filter((f) => {
    if (allowedFloor !== null && f.floorNumber !== allowedFloor) return false;
    if (floorFilter !== 'all' && f.floorNumber !== floorFilter) return false;
    return true;
  });

  const allRequests: RegistrationRequestRow[] = offlineSqliteDb.getRegistrationRequests();
  const allPayments: PaymentRecordRow[] = offlineSqliteDb.getPaymentRecords();

  const scopedRequests = allRequests.filter((r) => {
    if (!isWithinRange(r.createdAt, dateRange, nowMs)) return false;
    if (user?.role === 'room_user') return r.personalEmail.toLowerCase() === user.email.toLowerCase();
    if (allowedFloor !== null && r.floor !== allowedFloor) return false;
    if (floorFilter !== 'all' && r.floor !== floorFilter) return false;
    return true;
  });

  const scopedPayments = allPayments.filter((p) => {
    if (!isWithinRange(p.createdAt, dateRange, nowMs)) return false;
    if (user?.role === 'room_user') return p.customerEmail.toLowerCase() === user.email.toLowerCase();
    if (allowedFloor !== null && Math.floor(p.roomNumber / 100) !== allowedFloor) return false;
    if (floorFilter !== 'all' && Math.floor(p.roomNumber / 100) !== floorFilter) return false;
    return true;
  });

  const floorRows: FloorMetricRow[] = visibleFloors.map((f) => {
    const bookable = f.rooms.filter((r) => BOOKABLE_BHK_ROOMS.has(r.roomNumber));
    const booked = bookable.filter((r) => offlineSqliteDb.getActiveBookedUserForRoom(r.roomNumber, nowMs)).length;
    const pending = allRequests.filter(
      (req) => req.floor === f.floorNumber && req.status === 'pending'
    ).length;
    const available = Math.max(0, bookable.length - booked);
    const ref = REFERENCE_FLOOR_TELEMETRY[f.floorNumber] ?? {
      avgTempC: 24.0,
      humidityPct: 52,
      co2Ppm: 420,
      loadKw: 20,
      energyKwh: 250,
    };
    return {
      floorNumber: f.floorNumber,
      label: f.label,
      totalRooms: f.rooms.length,
      bookableRooms: bookable.length,
      availableRooms: available,
      bookedRooms: booked,
      pendingRooms: pending,
      occupancyPct: bookable.length ? Math.round((booked / bookable.length) * 100) : 0,
      avgTempC: ref.avgTempC,
      humidityPct: ref.humidityPct,
      co2Ppm: ref.co2Ppm,
      loadKw: ref.loadKw,
      energyKwh: ref.energyKwh,
      estCostInr: Math.round(ref.energyKwh * 8.5),
      activeAlerts: 0,
      healthStatus: 'Healthy',
    };
  });

  const totalRooms = floorRows.reduce((s, r) => s + r.totalRooms, 0);
  const bookableRooms = floorRows.reduce((s, r) => s + r.bookableRooms, 0);
  const bookedRooms = floorRows.reduce((s, r) => s + r.bookedRooms, 0);
  const availableRooms = floorRows.reduce((s, r) => s + r.availableRooms, 0);
  const pendingApprovals = scopedRequests.filter((r) => r.status === 'pending').length;
  const notBookableRooms = Math.max(0, totalRooms - bookableRooms);

  const normStatus = (s: string) => String(s || '').toLowerCase();
  const verifiedPayments = scopedPayments.filter((p) => {
    const st = normStatus(p.status);
    return st === 'successful' || st === 'verified' || st === 'test_successful';
  });
  const pendingPayments = scopedPayments.filter((p) => {
    const st = normStatus(p.status);
    return st === 'pending' || st === 'waiting' || st === 'pending_verification';
  });
  const failedPayments = scopedPayments.filter((p) => {
    const st = normStatus(p.status);
    return st === 'failed' || st === 'cancelled';
  });

  const pricingTiers = offlineSqliteDb.getPricingTiers();
  const estimateRegPrice = (req: (typeof scopedRequests)[number]): number => {
    const days = req.requested_duration_days || 1;
    const tier =
      pricingTiers.find((t) => t.hours === days * 24) ||
      pricingTiers.find((t) => t.hours === 24) ||
      pricingTiers[0];
    const isOneBhk = req.roomNumber === 203 || req.roomNumber === 208;
    return tier ? (isOneBhk ? tier.price1Bhk : tier.price2Bhk) : days * 2000;
  };

  const coveredRegIds = new Set(scopedPayments.map((p) => p.registrationId));
  const fallbackVerifiedRegs = scopedRequests.filter(
    (r) => r.status === 'approved' && !coveredRegIds.has(r.id)
  );
  const fallbackPendingRegs = scopedRequests.filter(
    (r) => r.status === 'pending' && !coveredRegIds.has(r.id)
  );

  const verifiedRevenue =
    verifiedPayments.reduce((s, p) => s + p.amountInr, 0) +
    fallbackVerifiedRegs.reduce((s, r) => s + estimateRegPrice(r), 0);
  const pendingPaymentAmount =
    pendingPayments.reduce((s, p) => s + p.amountInr, 0) +
    fallbackPendingRegs.reduce((s, r) => s + estimateRegPrice(r), 0);
  const totalVerifiedCount = verifiedPayments.length + fallbackVerifiedRegs.length;
  const avgBookingValue = totalVerifiedCount
    ? Math.round(verifiedRevenue / totalVerifiedCount)
    : 0;

  return {
    canViewRevenue: isSuperOrMgr || user?.role === 'reception',
    totalPermanentAccounts: 60,
    totalNewRegistrations: scopedRequests.length,
    activeTemporaryAccounts: bookedRooms,
    totalRooms,
    bookableRooms,
    bookedRooms,
    availableRooms,
    pendingApprovals,
    notBookableRooms,
    bhkOccupancyPct: bookableRooms ? Math.round((bookedRooms / bookableRooms) * 100) : 0,
    verifiedRevenue,
    pendingPaymentAmount,
    verifiedCount: totalVerifiedCount,
    pendingCount: pendingPayments.length + fallbackPendingRegs.length,
    rejectedCount: failedPayments.length,
    avgBookingValue,
    systemUptimePct: 99.8,
    connectedDevices: 72,
    offlineDevices: 0,
    activeAlerts: 0,
    criticalFaults: 0,
    floorRows,
    registrations: scopedRequests,
    payments: scopedPayments,
  };
}

export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
