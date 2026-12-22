/**
 * BankFeedAdapter Interface
 * Only authorized business current account bank feeds may implement this interface.
 * Forbidden: SMS reading, notification scraping, screen scraping, screenshots, or
 * user-entered UTRs as proof of payment.
 */

export interface CreditEvent {
  eventId: string;
  creditedVpa: string;
  parentAccount: string;
  amountPaise: number;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  bankUtr: string;
  eventTimestampIso: string;
  source: 'webhook' | 'statement';
}

export interface RejectResult {
  rejected: true;
  code:
    | 'AWAITING_CONFIG'
    | 'INVALID_SIGNATURE'
    | 'STALE_TIMESTAMP'
    | 'REPLAY_DETECTED'
    | 'IP_NOT_ALLOWED'
    | 'INVALID_PAYLOAD';
  reason: string;
}

export interface VirtualVpaResult {
  vpa: string;
  expiresAt: string;
}

export interface AwaitingConfigResult {
  status: 'AWAITING_CONFIG';
  reason: string;
}

export interface WebhookRequestLike {
  rawBody: string | Buffer;
  headers: Record<string, string | string[] | undefined>;
  remoteIp?: string;
}

export interface BankFeedAdapter {
  verifyWebhook(req: WebhookRequestLike): CreditEvent | RejectResult;
  fetchStatement(fromIso: string, toIso: string): Promise<CreditEvent[] | AwaitingConfigResult>;
  createVirtualVpa(bookingId: string, amountPaise: number): Promise<VirtualVpaResult | AwaitingConfigResult>;
}
