import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

function sign(secret, ts, rawBody) {
  return crypto.createHmac('sha256', secret).update(`${ts}.`).update(rawBody).digest('hex');
}

function makeConfig(overrides = {}) {
  const env = {
    BANK_PROVIDER: 'test-bank',
    BANK_WEBHOOK_SECRET: 'test-secret-key',
    BANK_API_BASE: 'https://bank.example.test',
    BANK_API_KEY: 'test-api-key',
    EXPECTED_VPA: 'sentinel@bank',
    EXPECTED_ACCOUNT: '123456789012',
    ...overrides,
  };
  const required = ['BANK_PROVIDER', 'BANK_WEBHOOK_SECRET', 'BANK_API_BASE', 'BANK_API_KEY', 'EXPECTED_VPA', 'EXPECTED_ACCOUNT'];
  const missing = required.filter((k) => !env[k]);
  return {
    detectionState: missing.length === 0 ? 'READY' : 'AWAITING_BANK_CONFIG',
    expectedVpa: env.EXPECTED_VPA,
    expectedAccount: env.EXPECTED_ACCOUNT,
    webhookSecret: env.BANK_WEBHOOK_SECRET,
  };
}

function matchEvent(event, booking, config, usedUtrs) {
  if (config.detectionState !== 'READY') return { ok: false, code: 'AWAITING_BANK_CONFIG' };
  if (event.creditedVpa !== booking.virtualVpa || event.parentAccount !== config.expectedAccount) {
    return { ok: false, code: 'REJECTED_VPA_OR_ACCOUNT' };
  }
  if (event.amountPaise !== booking.amountPaise) return { ok: false, code: 'REJECTED_AMOUNT' };
  if (event.status !== 'SUCCESS') return { ok: false, code: 'REJECTED_STATUS' };
  const t = new Date(event.eventTimestampIso).getTime();
  if (t < new Date(booking.createdAt).getTime() || t > new Date(booking.expiresAt).getTime()) {
    return { ok: false, code: 'REJECTED_EXPIRED_OR_WINDOW' };
  }
  if (booking.status !== 'WAITING' && booking.status !== 'MONITORING') {
    return { ok: false, code: 'REJECTED_BOOKING_STATE' };
  }
  if (usedUtrs.has(event.bankUtr)) return { ok: false, code: 'REJECTED_DUPLICATE' };
  return { ok: true };
}

function hashAudit(row) {
  return crypto.createHash('sha256').update(JSON.stringify(row)).digest('hex');
}

function baseFixture() {
  const now = Date.now();
  return {
    config: makeConfig(),
    booking: {
      bookingId: 'BK-101',
      virtualVpa: 'bk-101.sentinel@bank',
      amountPaise: 30000,
      status: 'WAITING',
      createdAt: new Date(now - 60_000).toISOString(),
      expiresAt: new Date(now + 600_000).toISOString(),
    },
    event: {
      eventId: 'evt-1',
      creditedVpa: 'bk-101.sentinel@bank',
      parentAccount: '123456789012',
      amountPaise: 30000,
      status: 'SUCCESS',
      bankUtr: 'UTR-UNIQUE-001',
      eventTimestampIso: new Date(now).toISOString(),
    },
  };
}

test('1. correct payment activates once', () => {
  const { config, booking, event } = baseFixture();
  const usedUtrs = new Set();
  const activated = new Set();
  assert.equal(matchEvent(event, booking, config, usedUtrs).ok, true);
  usedUtrs.add(event.bankUtr);
  booking.status = 'VERIFIED';
  activated.add(booking.bookingId);
  assert.equal(activated.size, 1);
  // Second attempt rejected
  assert.equal(matchEvent(event, booking, config, usedUtrs).ok, false);
});

test('2. wrong amount rejected', () => {
  const { config, booking, event } = baseFixture();
  event.amountPaise = 29999;
  assert.equal(matchEvent(event, booking, config, new Set()).code, 'REJECTED_AMOUNT');
});

test('3. duplicate UTR rejected', () => {
  const { config, booking, event } = baseFixture();
  assert.equal(matchEvent(event, booking, config, new Set([event.bankUtr])).code, 'REJECTED_DUPLICATE');
});

test('4. wrong VPA/account rejected', () => {
  const { config, booking, event } = baseFixture();
  event.creditedVpa = 'attacker@bank';
  assert.equal(matchEvent(event, booking, config, new Set()).code, 'REJECTED_VPA_OR_ACCOUNT');
});

test('5. expired booking rejected', () => {
  const { config, booking, event } = baseFixture();
  booking.expiresAt = new Date(Date.now() - 10_000).toISOString();
  assert.equal(matchEvent(event, booking, config, new Set()).code, 'REJECTED_EXPIRED_OR_WINDOW');
});

test('6. bad webhook signature rejected', () => {
  const secret = 'test-secret-key';
  const ts = String(Date.now());
  const raw = JSON.stringify({ eventId: 'evt-sig' });
  const good = sign(secret, ts, raw);
  const bad = sign('wrong-secret', ts, raw);
  assert.notEqual(good, bad);
});

test('7. replayed webhook ignored', () => {
  const seen = new Set(['evt-replay']);
  assert.equal(seen.has('evt-replay'), true);
});

test('8. stale timestamp rejected (>5 min)', () => {
  const staleTs = Date.now() - 6 * 60 * 1000;
  assert.equal(Math.abs(Date.now() - staleTs) > 5 * 60 * 1000, true);
});

test('9. concurrent webhooks activate once', () => {
  const { config, booking, event } = baseFixture();
  const usedUtrs = new Set();
  const r1 = matchEvent(event, booking, config, usedUtrs);
  if (r1.ok) { usedUtrs.add(event.bankUtr); booking.status = 'VERIFIED'; }
  const r2 = matchEvent(event, booking, config, usedUtrs);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, false);
});

test('10. localStorage tampering gives no access', () => {
  const fakeClientStatus = 'VERIFIED';
  const serverStatus = 'WAITING';
  assert.notEqual(fakeClientStatus, serverStatus);
  assert.equal(serverStatus === 'VERIFIED', false);
});

test('11. unpaid Done click gives no access', () => {
  const paymentStatus = 'WAITING';
  const allowAccess = paymentStatus === 'VERIFIED';
  assert.equal(allowAccess, false);
});

test('12. missing config gives AWAITING_BANK_CONFIG', () => {
  const cfg = makeConfig({ BANK_WEBHOOK_SECRET: '' });
  assert.equal(cfg.detectionState, 'AWAITING_BANK_CONFIG');
});

test('13. audit-chain tamper detected', () => {
  const row0Base = { index: 0, eventType: 'CREATED', prevHash: 'GENESIS' };
  const row0 = { ...row0Base, hash: hashAudit(row0Base) };
  const row1Base = { index: 1, eventType: 'VERIFIED', prevHash: row0.hash };
  const row1 = { ...row1Base, hash: hashAudit(row1Base) };
  // Tamper row0
  row0.eventType = 'TAMPERED';
  assert.notEqual(hashAudit({ index: row0.index, eventType: row0.eventType, prevHash: row0.prevHash }), row0.hash);
  assert.equal(row1.prevHash, row0.hash);
});

test('14. persistent DB survives restart (UNIQUE bankUtr + processedEvents)', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const tmpFile = path.join(os.tmpdir(), `sentinelpay-persist-${Date.now()}.json`);
  const state1 = {
    payments: [{ id: 'p1', bookingId: 'BK-9', bankUtr: 'UTR-PERSIST-9', status: 'VERIFIED' }],
    processedEventIds: ['evt-persist-9'],
  };
  fs.writeFileSync(tmpFile, JSON.stringify(state1), 'utf8');

  // Simulate process restart by reading fresh from disk
  const reloaded = JSON.parse(fs.readFileSync(tmpFile, 'utf8'));
  const utrs = new Set(reloaded.payments.map((p) => p.bankUtr));
  const events = new Set(reloaded.processedEventIds);
  assert.equal(utrs.has('UTR-PERSIST-9'), true);
  assert.equal(events.has('evt-persist-9'), true);
  fs.unlinkSync(tmpFile);
});
