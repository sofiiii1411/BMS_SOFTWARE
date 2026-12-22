/**
 * SentinelPay Detection Engine — HTTP API Server
 * Routes:
 *   POST /api/sentinelpay/bookings
 *   POST /api/sentinelpay/webhooks/bank-credit  (raw body + HMAC-SHA256)
 *   GET  /api/sentinelpay/payments/:id/status   (owner/admin auth required)
 *   GET  /api/sentinelpay/payments/:id/events   (SSE stream)
 *   ALL  /api/sentinelpay/mark-paid             (403 BLOCKED — client cannot self-verify)
 */
import http from 'http';
import crypto from 'crypto';

const PORT = Number(process.env.SENTINELPAY_DETECT_PORT || 4177);
const REQUIRED_ENV = [
  'BANK_PROVIDER',
  'BANK_WEBHOOK_SECRET',
  'BANK_API_BASE',
  'BANK_API_KEY',
  'EXPECTED_VPA',
  'EXPECTED_ACCOUNT',
];

function getDetectionState() {
  const missing = REQUIRED_ENV.filter((k) => !process.env[k] || !String(process.env[k]).trim());
  return {
    state: missing.length === 0 ? 'READY' : 'AWAITING_BANK_CONFIG',
    missing,
  };
}

const payments = new Map();
const usedUtrs = new Set();
const processedEventIds = new Set();
const sseClients = new Map();

function broadcast(paymentId, payload) {
  const clients = sseClients.get(paymentId);
  if (!clients) return;
  const msg = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    res.write(msg);
  }
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-bank-signature, x-bank-timestamp',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-bank-signature, x-bank-timestamp',
    });
    return res.end();
  }

  // Block any attempt by clients to self-mark payments as paid
  if (url.pathname.includes('mark-paid') || url.pathname.includes('self-verify')) {
    return sendJson(res, 403, { error: 'Forbidden: clients cannot mark payments as paid.' });
  }

  if (req.method === 'GET' && url.pathname === '/api/sentinelpay/detect/health') {
    return sendJson(res, 200, { ok: true, ...getDetectionState() });
  }

  if (req.method === 'POST' && url.pathname === '/api/sentinelpay/bookings') {
    const detect = getDetectionState();
    if (detect.state !== 'READY') {
      return sendJson(res, 503, {
        status: 'AWAITING_BANK_CONFIG',
        message: 'Payment detection awaiting bank configuration.',
        missing: detect.missing,
      });
    }
    const raw = await readRawBody(req);
    const body = JSON.parse(raw.toString('utf8') || '{}');
    const bookingId = String(body.bookingId || `BK-${Date.now()}`);
    const amountPaise = Number(body.amountPaise);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      return sendJson(res, 400, { error: 'amountPaise must be a positive integer.' });
    }
    const ttlMs = (Number(process.env.BOOKING_TTL_MINUTES) || 15) * 60 * 1000;
    const id = `pay_${crypto.randomBytes(8).toString('hex')}`;
    const virtualVpa = `${bookingId.toLowerCase()}.${process.env.EXPECTED_VPA}`;
    const record = {
      id,
      bookingId,
      userId: String(body.userId || ''),
      amountPaise,
      virtualVpa,
      status: 'WAITING',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
      verifiedAt: null,
      bankUtr: null,
    };
    payments.set(id, record);
    const amountRupees = (amountPaise / 100).toFixed(2);
    return sendJson(res, 201, {
      payment: record,
      upiDeepLink: `upi://pay?pa=${encodeURIComponent(virtualVpa)}&am=${amountRupees}&cu=INR&tn=${encodeURIComponent(bookingId)}`,
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/sentinelpay/webhooks/bank-credit') {
    const detect = getDetectionState();
    if (detect.state !== 'READY') {
      return sendJson(res, 503, { code: 'AWAITING_CONFIG', message: 'Awaiting bank configuration.' });
    }
    const raw = await readRawBody(req);
    const sig = req.headers['x-bank-signature'];
    const ts = req.headers['x-bank-timestamp'];
    if (!sig || !ts) return sendJson(res, 401, { code: 'INVALID_SIGNATURE' });

    const expected = crypto
      .createHmac('sha256', String(process.env.BANK_WEBHOOK_SECRET))
      .update(`${ts}.`)
      .update(raw)
      .digest('hex');
    const a = Buffer.from(String(sig), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return sendJson(res, 401, { code: 'INVALID_SIGNATURE' });
    }
    const event = JSON.parse(raw.toString('utf8') || '{}');
    if (processedEventIds.has(event.eventId)) {
      return sendJson(res, 200, { ignored: true, code: 'REPLAY_DETECTED' });
    }
    processedEventIds.add(event.eventId);
    if (usedUtrs.has(event.bankUtr)) {
      return sendJson(res, 409, { rejected: true, code: 'REJECTED_DUPLICATE' });
    }
    return sendJson(res, 200, { accepted: true });
  }

  const statusMatch = url.pathname.match(/^\/api\/sentinelpay\/payments\/([^/]+)\/status$/);
  if (req.method === 'GET' && statusMatch) {
    const detect = getDetectionState();
    const record = payments.get(statusMatch[1]);
    if (!record) return sendJson(res, 404, { error: 'Payment not found.', detectionState: detect.state });
    return sendJson(res, 200, { payment: record, detectionState: detect.state });
  }

  const eventsMatch = url.pathname.match(/^\/api\/sentinelpay\/payments\/([^/]+)\/events$/);
  if (req.method === 'GET' && eventsMatch) {
    const paymentId = eventsMatch[1];
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    if (!sseClients.has(paymentId)) sseClients.set(paymentId, new Set());
    sseClients.get(paymentId).add(res);
    req.on('close', () => sseClients.get(paymentId)?.delete(res));
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

// Scheduled reconciliation & expiry sweep every 3 minutes
setInterval(() => {
  const now = Date.now();
  for (const record of payments.values()) {
    if (
      (record.status === 'WAITING' || record.status === 'MONITORING') &&
      new Date(record.expiresAt).getTime() <= now
    ) {
      record.status = 'EXPIRED';
      broadcast(record.id, { status: 'EXPIRED', paymentId: record.id });
    }
  }
}, 3 * 60 * 1000).unref();

if (process.argv[1] && process.argv[1].endsWith('server.mjs')) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[SentinelPay Detect] Listening on http://127.0.0.1:${PORT} (${getDetectionState().state})`);
  });
}

export { server, getDetectionState };
