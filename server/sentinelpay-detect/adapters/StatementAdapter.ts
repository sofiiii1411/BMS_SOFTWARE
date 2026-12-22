/**
 * StatementAdapter — Scheduled bank statement API reconciliation.
 * Without real bank credentials, returns AWAITING_CONFIG. Never returns mock success.
 */
import type { AwaitingConfigResult, CreditEvent, VirtualVpaResult } from './BankFeedAdapter';
import type { SentinelPayDetectConfig } from '../config';
import { mapRawBankEvent } from './bankFieldMapper';

export class StatementAdapter {
  constructor(private readonly config: SentinelPayDetectConfig) {}

  async fetchStatement(fromIso: string, toIso: string): Promise<CreditEvent[] | AwaitingConfigResult> {
    if (this.config.detectionState !== 'READY') {
      return {
        status: 'AWAITING_CONFIG',
        reason: 'Bank statement API credentials are not configured.',
      };
    }

    const url = `${this.config.bankApiBase.replace(/\/$/, '')}/statements?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.config.bankApiKey}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Bank statement API returned HTTP ${res.status}`);
    }
    const payload = (await res.json()) as { transactions?: Array<Record<string, unknown>> };
    const list = Array.isArray(payload.transactions) ? payload.transactions : [];
    const events: CreditEvent[] = [];
    for (const raw of list) {
      const mapped = mapRawBankEvent(raw, 'statement');
      if (mapped) events.push(mapped);
    }
    return events;
  }

  async createVirtualVpa(bookingId: string, amountPaise: number): Promise<VirtualVpaResult | AwaitingConfigResult> {
    if (this.config.detectionState !== 'READY') {
      return {
        status: 'AWAITING_CONFIG',
        reason: 'Virtual VPA creation awaits business current account bank API credentials.',
      };
    }

    const url = `${this.config.bankApiBase.replace(/\/$/, '')}/virtual-vpa`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.bankApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bookingId,
        amountPaise,
        parentAccount: this.config.expectedAccount,
        ttlMinutes: this.config.bookingTtlMinutes,
      }),
    });
    if (!res.ok) {
      throw new Error(`Bank virtual-VPA API returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as { vpa: string; expiresAt: string };
    return { vpa: data.vpa, expiresAt: data.expiresAt };
  }
}
