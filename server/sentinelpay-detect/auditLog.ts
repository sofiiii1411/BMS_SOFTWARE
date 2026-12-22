/**
 * Append-only SHA-256 hash-chained Audit Log.
 * No UPDATE or DELETE methods are exposed. Never log secrets or full account numbers.
 */
import crypto from 'crypto';

export interface AuditEntry {
  index: number;
  timestampIso: string;
  eventType: string;
  bookingId?: string;
  details: Record<string, string | number | boolean | null>;
  prevHash: string;
  hash: string;
}

function computeHash(entryWithoutHash: Omit<AuditEntry, 'hash'>): string {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(entryWithoutHash))
    .digest('hex');
}

export class AuditLog {
  private readonly rows: AuditEntry[] = [];

  append(
    eventType: string,
    details: Record<string, string | number | boolean | null>,
    bookingId?: string
  ): Readonly<AuditEntry> {
    const prevHash = this.rows.length > 0 ? this.rows[this.rows.length - 1].hash : 'GENESIS';
    const base: Omit<AuditEntry, 'hash'> = {
      index: this.rows.length,
      timestampIso: new Date().toISOString(),
      eventType,
      bookingId,
      details,
      prevHash,
    };
    const row: AuditEntry = { ...base, hash: computeHash(base) };
    this.rows.push(row);
    return Object.freeze({ ...row });
  }

  getAll(): ReadonlyArray<Readonly<AuditEntry>> {
    return this.rows.map((r) => Object.freeze({ ...r }));
  }

  verifyChain(): { valid: boolean; brokenAtIndex: number | null } {
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i];
      const expectedPrev = i === 0 ? 'GENESIS' : this.rows[i - 1].hash;
      if (row.prevHash !== expectedPrev) {
        return { valid: false, brokenAtIndex: i };
      }
      const { hash, ...rest } = row;
      if (computeHash(rest) !== hash) {
        return { valid: false, brokenAtIndex: i };
      }
    }
    return { valid: true, brokenAtIndex: null };
  }
}
