/**
 * Isolated Bank Field Mapper
 * Edit ONLY this file to map your bank's webhook/statement JSON fields into
 * the canonical CreditEvent shape once your bank shares its API documentation.
 */
import type { CreditEvent } from './BankFeedAdapter';

export function mapRawBankEvent(
  raw: Record<string, unknown>,
  source: 'webhook' | 'statement'
): CreditEvent | null {
  const eventId = String(raw.eventId ?? raw.id ?? '').trim();
  const creditedVpa = String(raw.creditedVpa ?? raw.vpa ?? raw.payeeVpa ?? '').trim().toLowerCase();
  const parentAccount = String(raw.parentAccount ?? raw.accountNumber ?? raw.merchantAccount ?? '').trim();
  const bankUtr = String(raw.bankUtr ?? raw.utr ?? raw.rrn ?? '').trim();
  const eventTimestampIso = String(raw.eventTimestamp ?? raw.timestamp ?? raw.creditedAt ?? '').trim();

  const amountPaiseRaw = raw.amountPaise;
  const amountPaise =
    typeof amountPaiseRaw === 'number' && Number.isInteger(amountPaiseRaw) && amountPaiseRaw > 0
      ? amountPaiseRaw
      : NaN;

  const statusRaw = String(raw.status ?? '').trim().toUpperCase();
  const status: CreditEvent['status'] =
    statusRaw === 'SUCCESS' || statusRaw === 'CREDITED'
      ? 'SUCCESS'
      : statusRaw === 'FAILED'
      ? 'FAILED'
      : 'PENDING';

  if (!eventId || !creditedVpa || !bankUtr || !eventTimestampIso || !Number.isFinite(amountPaise)) {
    return null;
  }

  return {
    eventId,
    creditedVpa,
    parentAccount,
    amountPaise,
    status,
    bankUtr,
    eventTimestampIso,
    source,
  };
}
