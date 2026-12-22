/**
 * Reconciliation Job — Expires stale open bookings and reconciles bank
 * statements using the exact same matcher and idempotent activation service.
 */
import type { SentinelPayDetectConfig } from './config';
import type { BookingPaymentRecord } from './paymentStateMachine';
import { transitionBookingStatus } from './paymentStateMachine';
import { matchCreditEvent } from './matcher';
import type { StatementAdapter } from './adapters/StatementAdapter';
import type { ActivationService } from './activationService';
import type { AuditLog } from './auditLog';

export async function runReconcileCycle(params: {
  config: SentinelPayDetectConfig;
  bookings: BookingPaymentRecord[];
  usedUtrs: Set<string>;
  statementAdapter: StatementAdapter;
  activationService: ActivationService;
  auditLog: AuditLog;
  nowMs?: number;
}): Promise<{ expiredCount: number; verifiedCount: number; awaitingConfig: boolean }> {
  const nowMs = params.nowMs ?? Date.now();
  let expiredCount = 0;
  let verifiedCount = 0;

  // 1. Expire bookings past expiresAt
  for (const booking of params.bookings) {
    if (
      (booking.status === 'CREATED' || booking.status === 'WAITING' || booking.status === 'MONITORING') &&
      new Date(booking.expiresAt).getTime() <= nowMs
    ) {
      transitionBookingStatus(booking, 'EXPIRED');
      params.auditLog.append('BOOKING_EXPIRED', { bookingId: booking.bookingId }, booking.bookingId);
      expiredCount++;
    }
  }

  // 2. Skip bank API fetch if credentials are not configured
  if (params.config.detectionState !== 'READY') {
    return { expiredCount, verifiedCount, awaitingConfig: true };
  }

  const openBookings = params.bookings.filter(
    (b) => b.status === 'WAITING' || b.status === 'MONITORING'
  );
  if (openBookings.length === 0) {
    return { expiredCount, verifiedCount, awaitingConfig: false };
  }

  const fromIso = new Date(nowMs - params.config.bookingTtlMinutes * 60 * 1000).toISOString();
  const toIso = new Date(nowMs).toISOString();
  const statementResult = await params.statementAdapter.fetchStatement(fromIso, toIso);
  if (!Array.isArray(statementResult)) {
    return { expiredCount, verifiedCount, awaitingConfig: true };
  }

  for (const event of statementResult) {
    const booking = openBookings.find(
      (b) => b.virtualVpa.toLowerCase() === event.creditedVpa.toLowerCase()
    );
    if (!booking) continue;

    const match = matchCreditEvent(event, booking, params.config, params.usedUtrs);
    if (!match.matched) {
      params.auditLog.append(match.code, { reason: match.reason, source: 'statement' }, booking.bookingId);
      continue;
    }

    params.usedUtrs.add(event.bankUtr);
    transitionBookingStatus(booking, 'DETECTED');
    transitionBookingStatus(booking, 'VERIFYING');
    transitionBookingStatus(booking, 'VERIFIED', { bankUtr: event.bankUtr });
    params.activationService.activate(booking, params.auditLog);
    verifiedCount++;
  }

  return { expiredCount, verifiedCount, awaitingConfig: false };
}
