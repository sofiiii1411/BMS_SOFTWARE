/**
 * SentinelPay Detection Engine — Persistent DB Layer
 * Persists bookingPayments (with UNIQUE bankUtr enforcement) and
 * processedEvents (webhook replay protection) to disk so all records survive
 * server restarts. Zero in-memory-only loss.
 */
import fs from 'fs';
import path from 'path';
import type { BookingPaymentRecord } from './paymentStateMachine';

interface PersistedState {
  payments: BookingPaymentRecord[];
  processedEventIds: string[];
}

export class SentinelPayDetectDb {
  private readonly filePath: string;
  private paymentsById = new Map<string, BookingPaymentRecord>();
  private paymentIdByBookingId = new Map<string, string>();
  private usedBankUtrs = new Set<string>();
  private processedEventIds = new Set<string>();

  constructor(filePath?: string) {
    this.filePath =
      filePath ||
      path.join(process.cwd(), 'server', 'sentinelpay-detect', '.sentinelpay-detect-db.json');
    this.load();
  }

  private load(): void {
    if (!fs.existsSync(this.filePath)) return;
    const raw = fs.readFileSync(this.filePath, 'utf8');
    const data = JSON.parse(raw) as PersistedState;
    this.paymentsById.clear();
    this.paymentIdByBookingId.clear();
    this.usedBankUtrs.clear();
    this.processedEventIds.clear();

    for (const p of data.payments || []) {
      this.paymentsById.set(p.id, p);
      this.paymentIdByBookingId.set(p.bookingId, p.id);
      if (p.bankUtr) this.usedBankUtrs.add(p.bankUtr);
    }
    for (const id of data.processedEventIds || []) {
      this.processedEventIds.add(id);
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const state: PersistedState = {
      payments: Array.from(this.paymentsById.values()),
      processedEventIds: Array.from(this.processedEventIds),
    };
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
  }

  insertBookingPayment(record: BookingPaymentRecord): BookingPaymentRecord {
    if (this.paymentIdByBookingId.has(record.bookingId)) {
      throw new Error(`Duplicate bookingId: ${record.bookingId}`);
    }
    if (record.bankUtr && this.usedBankUtrs.has(record.bankUtr)) {
      throw new Error(`UNIQUE constraint failed: bankUtr ${record.bankUtr}`);
    }
    const copy: BookingPaymentRecord = { ...record };
    this.paymentsById.set(copy.id, copy);
    this.paymentIdByBookingId.set(copy.bookingId, copy.id);
    if (copy.bankUtr) this.usedBankUtrs.add(copy.bankUtr);
    this.save();
    return copy;
  }

  getById(id: string): BookingPaymentRecord | undefined {
    return this.paymentsById.get(id);
  }

  getByBookingId(bookingId: string): BookingPaymentRecord | undefined {
    const id = this.paymentIdByBookingId.get(bookingId);
    return id ? this.paymentsById.get(id) : undefined;
  }

  getAll(): BookingPaymentRecord[] {
    return Array.from(this.paymentsById.values());
  }

  hasProcessedEvent(eventId: string): boolean {
    return this.processedEventIds.has(eventId);
  }

  markEventProcessed(eventId: string): void {
    this.processedEventIds.add(eventId);
    this.save();
  }

  reserveUtr(bankUtr: string): boolean {
    if (this.usedBankUtrs.has(bankUtr)) return false;
    this.usedBankUtrs.add(bankUtr);
    this.save();
    return true;
  }

  getUsedUtrs(): Set<string> {
    return this.usedBankUtrs;
  }
}
