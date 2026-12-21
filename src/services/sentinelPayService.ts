export type SentinelPayStatus =
  | 'created'
  | 'waiting'
  | 'pending_verification'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'test_successful';

export interface SentinelPayOrder {
  paymentReference: string;
  bookingId: string;
  roomNumber: number;
  customerUserId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  durationLabel: string;
  amountInr: number;
  currency: 'INR';
  merchantUpiId: string;
  merchantName: string;
  upiUri: string;
  description: string;
  status: SentinelPayStatus;
  mode: 'real' | 'test';
  submittedUtr: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  receiptNumber: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface CreateSentinelPayPayload {
  bookingId: string;
  roomNumber: number;
  customerUserId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  durationLabel: string;
  amountInr: number;
}

const API_BASE = 'http://127.0.0.1:4176/api/sentinelpay';

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function getQrImageUrl(upiUri: string, size = 240): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(upiUri)}`;
}

export async function getSentinelPayHealth(): Promise<{
  ok: boolean;
  merchantConfigured: boolean;
  merchantName: string;
  simulatorEnabled: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Unavailable');
    return await res.json();
  } catch {
    return {
      ok: false,
      merchantConfigured: false,
      merchantName: 'SentinelAI',
      simulatorEnabled: false,
    };
  }
}

export async function createSentinelPayOrder(
  payload: CreateSentinelPayPayload
): Promise<SentinelPayOrder> {
  const res = await fetch(`${API_BASE}/create-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not create SentinelPay request.');
  }
  return data.order;
}

export async function getSentinelPayStatus(bookingId: string): Promise<SentinelPayOrder | null> {
  try {
    const res = await fetch(`${API_BASE}/status/${encodeURIComponent(bookingId)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.order || null;
  } catch {
    return null;
  }
}

export async function submitSentinelPayUtr(
  bookingId: string,
  utr: string
): Promise<SentinelPayOrder> {
  const res = await fetch(`${API_BASE}/submit-utr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bookingId, utr }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not submit UPI transaction reference.');
  }
  return data.order;
}

export async function simulateSentinelPay(
  bookingId: string,
  scenario: 'success' | 'failed' | 'cancelled' | 'expired' | 'pending'
): Promise<SentinelPayOrder> {
  const res = await fetch(`${API_BASE}/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bookingId, scenario }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Simulation failed.');
  }
  return data.order;
}
