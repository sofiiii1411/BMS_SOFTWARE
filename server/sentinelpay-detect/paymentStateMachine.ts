/**
 * Server-only Payment State Machine.
 * CREATED -> WAITING -> MONITORING -> DETECTED -> VERIFYING -> VERIFIED | FAILED | EXPIRED
 * Any illegal transition throws immediately.
 */

export type BookingPaymentStatus =
  | 'CREATED'
  | 'WAITING'
  | 'MONITORING'
  | 'DETECTED'
  | 'VERIFYING'
  | 'VERIFIED'
  | 'FAILED'
  | 'EXPIRED';

export interface BookingPaymentRecord {
  id: string;
  bookingId: string;
  userId: string;
  amountPaise: number;
  virtualVpa: string;
  status: BookingPaymentStatus;
  createdAt: string;
  expiresAt: string;
  verifiedAt: string | null;
  bankUtr: string | null;
}

const ALLOWED_TRANSITIONS: Record<BookingPaymentStatus, ReadonlyArray<BookingPaymentStatus>> = {
  CREATED: ['WAITING', 'EXPIRED', 'FAILED'],
  WAITING: ['MONITORING', 'DETECTED', 'EXPIRED', 'FAILED'],
  MONITORING: ['DETECTED', 'EXPIRED', 'FAILED'],
  DETECTED: ['VERIFYING', 'FAILED', 'EXPIRED'],
  VERIFYING: ['VERIFIED', 'FAILED', 'EXPIRED'],
  VERIFIED: [],
  FAILED: [],
  EXPIRED: [],
};

export function assertValidTransition(from: BookingPaymentStatus, to: BookingPaymentStatus): void {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new Error(`Illegal payment state transition: ${from} -> ${to}`);
  }
}

export function transitionBookingStatus(
  record: BookingPaymentRecord,
  to: BookingPaymentStatus,
  meta?: { bankUtr?: string; verifiedAt?: string }
): BookingPaymentRecord {
  assertValidTransition(record.status, to);
  record.status = to;
  if (to === 'VERIFIED') {
    record.bankUtr = meta?.bankUtr ?? record.bankUtr;
    record.verifiedAt = meta?.verifiedAt ?? new Date().toISOString();
  }
  return record;
}
