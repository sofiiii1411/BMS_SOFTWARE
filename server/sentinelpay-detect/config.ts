/**
 * SentinelPay Detection Engine — Environment Configuration
 * Reads ONLY from process.env. Never hardcode credentials or account numbers.
 * If any required value is missing, detectionState is AWAITING_BANK_CONFIG and
 * verification refuses to proceed.
 */

export type DetectionState = 'READY' | 'AWAITING_BANK_CONFIG';

export interface SentinelPayDetectConfig {
  detectionState: DetectionState;
  missingVars: string[];
  bankProvider: string;
  bankWebhookSecret: string;
  bankApiBase: string;
  bankApiKey: string;
  expectedVpa: string;
  expectedAccount: string;
  webhookIpAllowlist: string[];
  bookingTtlMinutes: number;
}

const REQUIRED_ENV_VARS = [
  'BANK_PROVIDER',
  'BANK_WEBHOOK_SECRET',
  'BANK_API_BASE',
  'BANK_API_KEY',
  'EXPECTED_VPA',
  'EXPECTED_ACCOUNT',
] as const;

export function loadDetectConfig(env: NodeJS.ProcessEnv = process.env): SentinelPayDetectConfig {
  const missingVars = REQUIRED_ENV_VARS.filter((key) => !env[key] || String(env[key]).trim() === '');

  const rawAllowlist = (env.WEBHOOK_IP_ALLOWLIST || '').trim();
  const webhookIpAllowlist = rawAllowlist
    ? rawAllowlist.split(',').map((ip) => ip.trim()).filter(Boolean)
    : [];

  const ttlRaw = Number(env.BOOKING_TTL_MINUTES || 15);
  const bookingTtlMinutes = Number.isFinite(ttlRaw) && ttlRaw > 0 ? Math.floor(ttlRaw) : 15;

  return {
    detectionState: missingVars.length === 0 ? 'READY' : 'AWAITING_BANK_CONFIG',
    missingVars: [...missingVars],
    bankProvider: (env.BANK_PROVIDER || '').trim(),
    bankWebhookSecret: (env.BANK_WEBHOOK_SECRET || '').trim(),
    bankApiBase: (env.BANK_API_BASE || '').trim(),
    bankApiKey: (env.BANK_API_KEY || '').trim(),
    expectedVpa: (env.EXPECTED_VPA || '').trim().toLowerCase(),
    expectedAccount: (env.EXPECTED_ACCOUNT || '').trim(),
    webhookIpAllowlist,
    bookingTtlMinutes,
  };
}
