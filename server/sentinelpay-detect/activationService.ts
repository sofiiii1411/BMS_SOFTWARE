/**
 * Idempotent Activation Service keyed on bookingId.
 * Must be called ONLY after the payment state machine reaches VERIFIED.
 * A second call for the same bookingId is a safe no-op.
 */
import type { BookingPaymentRecord } from './paymentStateMachine';
import type { AuditLog } from './auditLog';

export interface ActivationResult {
  activated: boolean;
  alreadyActivated: boolean;
  bookingId: string;
}

export class ActivationService {
  private readonly activatedBookings = new Set<string>();

  activate(
    booking: BookingPaymentRecord,
    auditLog: AuditLog,
    onGrantAccess?: (booking: BookingPaymentRecord) => void
  ): ActivationResult {
    if (booking.status !== 'VERIFIED') {
      throw new Error(`Refusing activation: booking ${booking.bookingId} is in state ${booking.status}.`);
    }

    if (this.activatedBookings.has(booking.bookingId)) {
      auditLog.append('ACTIVATION_SKIPPED_IDEMPOTENT', { bookingId: booking.bookingId }, booking.bookingId);
      return { activated: false, alreadyActivated: true, bookingId: booking.bookingId };
    }

    this.activatedBookings.add(booking.bookingId);
    if (onGrantAccess) {
      onGrantAccess(booking);
    }

    auditLog.append(
      'PORTAL_ACCESS_ACTIVATED',
      { bookingId: booking.bookingId, userId: booking.userId, amountPaise: booking.amountPaise },
      booking.bookingId
    );
    return { activated: true, alreadyActivated: false, bookingId: booking.bookingId };
  }
}
