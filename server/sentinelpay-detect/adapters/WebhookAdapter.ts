/**
 * WebhookAdapter — HMAC-SHA256 verification over raw request body,
 * constant-time comparison, 5-minute timestamp tolerance, replay protection,
 * and optional IP allowlist.
 * Returns AWAITING_CONFIG if bank credentials are missing.
 */
import crypto from 'crypto';
import type {
  BankFeedAdapter,
  CreditEvent,
  RejectResult,
  WebhookRequestLike,
} from './BankFeedAdapter';
import type { SentinelPayDetectConfig } from '../config';
import { mapRawBankEvent } from './bankFieldMapper';

const TIMESTAMP_TOLERANCE_MS = 5 * 60 * 1000;

export class WebhookAdapter implements Pick<BankFeedAdapter, 'verifyWebhook'> {
  private readonly seenEventIds = new Set<string>();

  constructor(private readonly config: SentinelPayDetectConfig) {}

  verifyWebhook(req: WebhookRequestLike): CreditEvent | RejectResult {
    if (this.config.detectionState !== 'READY') {
      return {
        rejected: true,
        code: 'AWAITING_CONFIG',
        reason: 'Payment detection awaiting bank configuration.',
      };
    }

    // IP Allowlist check (if configured)
    if (this.config.webhookIpAllowlist.length > 0) {
      const ip = (req.remoteIp || '').trim();
      if (!ip || !this.config.webhookIpAllowlist.includes(ip)) {
        return {
          rejected: true,
          code: 'IP_NOT_ALLOWED',
          reason: `Webhook source IP is not allowlisted.`,
        };
      }
    }

    const sigHeader = req.headers['x-bank-signature'];
    const tsHeader = req.headers['x-bank-timestamp'];
    const providedSig = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;
    const providedTs = Array.isArray(tsHeader) ? tsHeader[0] : tsHeader;

    if (!providedSig || !providedTs) {
      return {
        rejected: true,
        code: 'INVALID_SIGNATURE',
        reason: 'Missing webhook signature or timestamp header.',
      };
    }

    // Timestamp tolerance (5 minutes)
    const tsMs = Number(providedTs);
    const parsedMs = Number.isFinite(tsMs) ? tsMs : new Date(providedTs).getTime();
    if (Number.isNaN(parsedMs) || Math.abs(Date.now() - parsedMs) > TIMESTAMP_TOLERANCE_MS) {
      return {
        rejected: true,
        code: 'STALE_TIMESTAMP',
        reason: 'Webhook timestamp is outside the 5-minute tolerance window.',
      };
    }

    // HMAC-SHA256 over rawBody with constant-time compare
    const rawBuf = Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.from(req.rawBody, 'utf8');
    const expectedHex = crypto
      .createHmac('sha256', this.config.bankWebhookSecret)
      .update(`${providedTs}.`)
      .update(rawBuf)
      .digest('hex');

    const providedBuf = Buffer.from(String(providedSig).trim(), 'utf8');
    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      return {
        rejected: true,
        code: 'INVALID_SIGNATURE',
        reason: 'Invalid HMAC-SHA256 webhook signature.',
      };
    }

    let json: Record<string, unknown>;
    try {
      json = JSON.parse(rawBuf.toString('utf8'));
    } catch {
      return {
        rejected: true,
        code: 'INVALID_PAYLOAD',
        reason: 'Malformed JSON webhook body.',
      };
    }

    const event = mapRawBankEvent(json, 'webhook');
    if (!event) {
      return {
        rejected: true,
        code: 'INVALID_PAYLOAD',
        reason: 'Webhook payload missing required CreditEvent fields.',
      };
    }

    // Replay protection
    if (this.seenEventIds.has(event.eventId)) {
      return {
        rejected: true,
        code: 'REPLAY_DETECTED',
        reason: `Event ${event.eventId} was already processed.`,
      };
    }
    this.seenEventIds.add(event.eventId);

    return event;
  }
}
