import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_FILE = path.join(__dirname, '.sentinelpay-orders.json');
const AUDIT_FILE = path.join(__dirname, '.sentinelpay-audit.json');
const ENV_FILE = path.join(ROOT_DIR, '.env.payment');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(ENV_FILE);

const PORT = Number(process.env.SENTINELPAY_PORT || 4176);
const MERCHANT_UPI_ID = process.env.SENTINELPAY_MERCHANT_UPI_ID || '';
const MERCHANT_NAME = process.env.SENTINELPAY_MERCHANT_NAME || 'SentinelAI';
const EXPIRY_MINUTES = Number(process.env.SENTINELPAY_EXPIRY_MINUTES || 15);
const VERIFICATION_MODE = (process.env.SENTINELPAY_VERIFICATION_MODE || 'manual').toLowerCase();
const ALLOW_SIMULATOR = (process.env.SENTINELPAY_ALLOW_SIMULATOR ?? 'true').toLowerCase() === 'true';

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
}

function logAudit(event, detail) {
  const logs = readJson(AUDIT_FILE, []);
  logs.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    event,
    detail,
  });
  writeJson(AUDIT_FILE, logs.slice(0, 500));
}

function buildUpiUri({ upiId, merchantName, amountInr, reference, description }) {
  const params = new URLSearchParams();
  params.set('pa', upiId);
  params.set('pn', merchantName);
  params.set('am', Number(amountInr).toFixed(2));
  params.set('cu', 'INR');
  params.set('tr', reference);
  params.set('tn', description);
  return `upi://pay?${params.toString()}`;
}

function setCors(req, res) {
  const origin = req.headers.origin || '';
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function generateReference(bookingId) {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const cleanBooking = String(bookingId).replace(/[^A-Za-z0-9]/g, '').slice(-6).toUpperCase();
  return `SP-${cleanBooking}-${suffix}`;
}

function checkExpired(orders) {
  let changed = false;
  const now = Date.now();
  for (const o of orders) {
    if ((o.status === 'created' || o.status === 'waiting') && new Date(o.expiresAt).getTime() <= now) {
      o.status = 'expired';
      changed = true;
    }
  }
  if (changed) writeJson(DATA_FILE, orders);
}

const server = http.createServer(async (req, res) => {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);

  try {
    // 1. Health & configuration status (never exposes secrets)
    if (req.method === 'GET' && url.pathname === '/api/sentinelpay/health') {
      sendJson(res, 200, {
        ok: true,
        engine: 'SentinelPay',
        merchantConfigured: Boolean(MERCHANT_UPI_ID),
        merchantName: MERCHANT_NAME,
        expiryMinutes: EXPIRY_MINUTES,
        verificationMode: VERIFICATION_MODE,
        simulatorEnabled: ALLOW_SIMULATOR,
      });
      return;
    }

    // 2. List all orders (Admin Billing)
    if (req.method === 'GET' && url.pathname === '/api/sentinelpay/orders') {
      const orders = readJson(DATA_FILE, []);
      checkExpired(orders);
      sendJson(res, 200, { orders });
      return;
    }

    // 3. Get audit logs (Admin)
    if (req.method === 'GET' && url.pathname === '/api/sentinelpay/audit') {
      sendJson(res, 200, { logs: readJson(AUDIT_FILE, []) });
      return;
    }

    // 4. Create dynamic UPI payment request
    if (req.method === 'POST' && url.pathname === '/api/sentinelpay/create-payment') {
      if (!MERCHANT_UPI_ID) {
        sendJson(res, 503, {
          error: 'Merchant UPI ID is not configured in .env.payment (SENTINELPAY_MERCHANT_UPI_ID).',
        });
        return;
      }

      const body = await readBody(req);
      const {
        bookingId,
        roomNumber,
        customerUserId,
        customerName,
        customerEmail,
        customerPhone,
        durationLabel,
        amountInr,
      } = body;

      if (!bookingId || !roomNumber || !amountInr || Number(amountInr) <= 0) {
        sendJson(res, 400, { error: 'Invalid bookingId, roomNumber, or amountInr.' });
        return;
      }

      const orders = readJson(DATA_FILE, []);
      checkExpired(orders);

      const existing = orders.find(
        (o) =>
          o.bookingId === String(bookingId) &&
          (o.status === 'waiting' || o.status === 'pending_verification' || o.status === 'verified')
      );
      if (existing) {
        sendJson(res, 200, { order: existing });
        return;
      }

      const numericAmount = Number(Number(amountInr).toFixed(2));
      const paymentReference = generateReference(bookingId);
      const description = `Room ${roomNumber} ${durationLabel || ''}`.trim().slice(0, 60);
      const upiUri = buildUpiUri({
        upiId: MERCHANT_UPI_ID,
        merchantName: MERCHANT_NAME,
        amountInr: numericAmount,
        reference: paymentReference,
        description,
      });

      const createdAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60_000).toISOString();

      const order = {
        paymentReference,
        bookingId: String(bookingId),
        roomNumber: Number(roomNumber),
        customerUserId: String(customerUserId || customerEmail || ''),
        customerName: String(customerName || ''),
        customerEmail: String(customerEmail || ''),
        customerPhone: String(customerPhone || ''),
        durationLabel: String(durationLabel || ''),
        amountInr: numericAmount,
        currency: 'INR',
        merchantUpiId: MERCHANT_UPI_ID,
        merchantName: MERCHANT_NAME,
        upiUri,
        description,
        status: 'waiting',
        mode: 'real',
        submittedUtr: null,
        verifiedBy: null,
        verifiedAt: null,
        receiptNumber: null,
        createdAt,
        expiresAt,
      };

      orders.unshift(order);
      writeJson(DATA_FILE, orders);
      logAudit('PAYMENT_CREATED', { paymentReference, bookingId: order.bookingId, amountInr: numericAmount });
      sendJson(res, 201, { order });
      return;
    }

    // 5. Get payment status by bookingId
    const statusMatch = url.pathname.match(/^\/api\/sentinelpay\/status\/([^/]+)$/);
    if (req.method === 'GET' && statusMatch) {
      const bookingId = decodeURIComponent(statusMatch[1]);
      const orders = readJson(DATA_FILE, []);
      checkExpired(orders);
      const order = orders.find((o) => o.bookingId === bookingId);
      if (!order) {
        sendJson(res, 404, { error: 'Payment not found.' });
        return;
      }
      sendJson(res, 200, { order });
      return;
    }

    // 6. Customer submits UPI Transaction Reference (Mode A: Manual Verification)
    if (req.method === 'POST' && url.pathname === '/api/sentinelpay/submit-utr') {
      const { bookingId, utr } = await readBody(req);
      const cleanUtr = String(utr || '').trim();
      if (!bookingId || cleanUtr.length < 6) {
        sendJson(res, 400, { error: 'Please enter a valid UPI transaction reference (at least 6 characters).' });
        return;
      }

      const orders = readJson(DATA_FILE, []);
      checkExpired(orders);
      const duplicate = orders.find(
        (o) => o.submittedUtr && o.submittedUtr.toLowerCase() === cleanUtr.toLowerCase() && o.bookingId !== bookingId
      );
      if (duplicate) {
        sendJson(res, 409, { error: 'This UPI transaction reference has already been submitted for another booking.' });
        return;
      }

      const idx = orders.findIndex((o) => o.bookingId === bookingId);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Payment order not found.' });
        return;
      }
      const order = orders[idx];
      if (order.status === 'verified' || order.status === 'test_successful') {
        sendJson(res, 200, { order });
        return;
      }

      order.submittedUtr = cleanUtr;
      order.status = order.status === 'expired' ? 'under_review' : 'pending_verification';
      orders[idx] = order;
      writeJson(DATA_FILE, orders);
      logAudit('UTR_SUBMITTED', { bookingId, utr: cleanUtr, status: order.status });
      sendJson(res, 200, { order });
      return;
    }

    // 7. Admin approve / reject payment
    if (req.method === 'POST' && url.pathname === '/api/sentinelpay/admin/review') {
      const { bookingId, action, adminEmail } = await readBody(req);
      if (!bookingId || !['approve', 'reject'].includes(action)) {
        sendJson(res, 400, { error: 'Invalid bookingId or action.' });
        return;
      }

      const orders = readJson(DATA_FILE, []);
      const idx = orders.findIndex((o) => o.bookingId === bookingId);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Payment order not found.' });
        return;
      }

      const order = orders[idx];
      if (action === 'approve') {
        if (order.status === 'verified') {
          sendJson(res, 200, { order });
          return;
        }
        order.status = 'verified';
        order.verifiedBy = String(adminEmail || 'admin@sentinelai-x.com');
        order.verifiedAt = new Date().toISOString();
        order.receiptNumber = `SPR-${Date.now().toString(36).toUpperCase()}`;
        logAudit('ADMIN_APPROVED', { bookingId, adminEmail: order.verifiedBy, receiptNumber: order.receiptNumber });
      } else {
        order.status = 'rejected';
        order.verifiedBy = String(adminEmail || 'admin@sentinelai-x.com');
        order.verifiedAt = new Date().toISOString();
        logAudit('ADMIN_REJECTED', { bookingId, adminEmail: order.verifiedBy });
      }

      orders[idx] = order;
      writeJson(DATA_FILE, orders);
      sendJson(res, 200, { order });
      return;
    }

    // 8. Development-only simulator (Mode B: TEST MODE)
    if (req.method === 'POST' && url.pathname === '/api/sentinelpay/simulate') {
      if (!ALLOW_SIMULATOR) {
        sendJson(res, 403, { error: 'Simulator is disabled in this environment.' });
        return;
      }

      const { bookingId, scenario } = await readBody(req);
      const orders = readJson(DATA_FILE, []);
      const idx = orders.findIndex((o) => o.bookingId === bookingId);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Payment order not found.' });
        return;
      }
      const order = orders[idx];

      switch (scenario) {
        case 'success':
          order.status = 'test_successful';
          order.mode = 'test';
          order.submittedUtr = `TESTUTR${Date.now().toString().slice(-8)}`;
          order.verifiedBy = 'SENTINELPAY_TEST_SIMULATOR';
          order.verifiedAt = new Date().toISOString();
          order.receiptNumber = `TEST-SPR-${Date.now().toString(36).toUpperCase()}`;
          break;
        case 'failed':
          order.status = 'failed';
          order.mode = 'test';
          break;
        case 'cancelled':
          order.status = 'cancelled';
          order.mode = 'test';
          break;
        case 'expired':
          order.status = 'expired';
          order.mode = 'test';
          break;
        case 'pending':
          order.status = 'pending_verification';
          order.mode = 'test';
          break;
        default:
          sendJson(res, 400, { error: `Unknown simulation scenario: ${scenario}` });
          return;
      }

      orders[idx] = order;
      writeJson(DATA_FILE, orders);
      logAudit('TEST_SIMULATION', { bookingId, scenario, status: order.status });
      sendJson(res, 200, { order });
      return;
    }

    sendJson(res, 404, { error: 'Not found.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SentinelPay server error.';
    logAudit('SERVER_ERROR', { message });
    sendJson(res, 500, { error: message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[SentinelPay Server] Listening on http://127.0.0.1:${PORT} (upi=${MERCHANT_UPI_ID || 'NOT_SET'}, simulator=${ALLOW_SIMULATOR})`
  );
});
