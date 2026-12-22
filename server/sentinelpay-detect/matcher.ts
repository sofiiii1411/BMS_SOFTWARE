/**
 * Strict 6-condition CreditEvent Matcher.
 * Matches ONLY if ALL 6 checks pass. Never matches on amount alone, note text,
 * or user-supplied UTR.
 */
import type { CreditEvent } from './adapters/BankFeedAdapter';
import type { BookingPaymentRecord } from './paymentStateMachine';
import type { SentinelPayDetectConfig } from './config';

export type MatchResult =
  | { matched: true; bookingId: string; bankUtr: string }
  | {
      matched: false;
      code:
        | 'REJECTED_VPA_OR_ACCOUNT'
        | 'REJECTED_AMOUNT'
        | 'REJECTED_STATUS'
        | 'REJECTED_EXPIRED_OR_WINDOW'
        | 'REJECTED_BOOKING_STATE'
        | 'REJECTED_DUPLICATE';
      reason: string;
    };

export function matchCreditEvent(
  event: CreditEvent,
  booking: BookingPaymentRecord,
  config: SentinelPayDetectConfig,
  usedUtrs: ReadonlySet<string>
): MatchResult {
  // 1. Credited VPA matches booking virtualVpa AND parent account matches EXPECTED_*
  const vpaOk = event.creditedVpa.toLowerCase() === booking.virtualVpa.toLowerCase();
  const parentOk =
    Boolean(config.expectedAccount) &&
    event.parentAccount === config.expectedAccount;
  if (!vpaOk || !parentOk) {
    return {
      matched: false,
      code: 'REJECTED_VPA_OR_ACCOUNT',
      reason: 'Credited VPA or parent account does not match booking and configured EXPECTED_ACCOUNT.',
    };
  }

  // 2. Exact integer paise match (zero tolerance)
  if (!Number.isInteger(event.amountPaise) || event.amountPaise !== booking.amountPaise) {
    return {
      matched: false,
      code: 'REJECTED_AMOUNT',
      reason: `Amount mismatch: expected ${booking.amountPaise} paise, got ${event.amountPaise} paise.`,
    };
  }

  // 3. Bank status must be SUCCESS
  if (event.status !== 'SUCCESS') {
    return {
      matched: false,
      code: 'REJECTED_STATUS',
      reason: `Bank event status is ${event.status}, not SUCCESS.`,
    };
  }

  // 4. Event timestamp within [createdAt, expiresAt]
  const evMs = new Date(event.eventTimestampIso).getTime();
  const createdMs = new Date(booking.createdAt).getTime();
  const expiresMs = new Date(booking.expiresAt).getTime();
  if (Number.isNaN(evMs) || evMs < createdMs || evMs > expiresMs) {
    return {
      matched: false,
      code: 'REJECTED_EXPIRED_OR_WINDOW',
      reason: 'Bank event timestamp is outside booking validity window.',
    };
  }

  // 5. Booking must be in WAITING or MONITORING state
  if (booking.status !== 'WAITING' && booking.status !== 'MONITORING') {
    return {
      matched: false,
      code: 'REJECTED_BOOKING_STATE',
      reason: `Booking is in state ${booking.status}, cannot accept credit event.`,
    };
  }

  // 6. Bank UTR / RRN must not have been used before
  if (usedUtrs.has(event.bankUtr)) {
    return {
      matched: false,
      code: 'REJECTED_DUPLICATE',
      reason: 'Duplicate bank UTR/RRN detected.',
    };
  }

  return { matched: true, bookingId: booking.bookingId, bankUtr: event.bankUtr };
}
