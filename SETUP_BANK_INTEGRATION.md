# SentinelPay Detection Engine — Bank Integration Setup Guide

This project uses a **strict bank-credit verification architecture** (no third-party gateway like Razorpay/Cashfree/PhonePe, and **no** SMS reading, notification scraping, screenshots, or user-entered UTRs as proof).

## Current Status
**`AWAITING_BANK_CONFIG`** — No business current account bank API credentials or webhook secret are configured yet. Until real credentials are provided, the detection engine refuses to verify any payment and never returns mock success.

## Bank Requirements
To enable live automatic UPI payment detection, you need:

1. **Business Current Account** with an Indian bank supporting corporate API banking (e.g., ICICI, HDFC, Axis, Kotak, Yes Bank, or SBI Corporate).
2. **Business KYC & API Onboarding** completed with your bank's corporate banking team.
3. **Virtual UPI / Virtual Account (VA) API Access** so each booking can receive its own unique `virtualVpa` mapped to your parent `EXPECTED_ACCOUNT`.
4. **Signed Credit Webhook Activation** configured to send HTTP POST credit events with:
   - `x-bank-timestamp`: Unix ms or ISO timestamp (must be within ±5 minutes)
   - `x-bank-signature`: `HMAC-SHA256(BANK_WEBHOOK_SECRET, "<timestamp>.<rawBody>")` hex digest
5. **Public HTTPS Webhook URL** (external bank webhooks cannot reach `http://127.0.0.1:4176`). Host the Node.js server behind HTTPS (Cloud Run, Railway, Render, Fly.io, or your own VPS with TLS).
6. **Sandbox & Live Credentials** stored only in server-side environment variables (never in React frontend code or Git).

## Required Environment Variables
Copy `.env.example` to your server `.env` and fill in the values from your bank:

- `BANK_PROVIDER` — e.g. `icici`, `hdfc`, `axis`, `kotak`
- `BANK_WEBHOOK_SECRET` — shared HMAC-SHA256 secret from bank portal
- `BANK_API_BASE` — bank API base HTTPS URL
- `BANK_API_KEY` — server-side API key / token
- `EXPECTED_VPA` — parent business UPI ID to verify against
- `EXPECTED_ACCOUNT` — parent business current account number
- `WEBHOOK_IP_ALLOWLIST` — comma-separated bank webhook source IPs
- `BOOKING_TTL_MINUTES` — booking expiry window (default `15`)

## Field Mapping
When your bank provides its exact webhook/statement JSON schema, edit **only**:
`server/sentinelpay-detect/adapters/bankFieldMapper.ts`

## Security Guarantees
- **NO VERIFIED BANK CREDIT = NO PORTAL ACCESS.**
- Strict 6-check matcher: virtual VPA + parent account, exact integer paise amount (zero tolerance), `SUCCESS` status, inside `[createdAt, expiresAt]`, booking in `WAITING`/`MONITORING`, unique `bankUtr`.
- Append-only SHA-256 hash-chained audit log (`AuditLog.verifyChain()`).
- Idempotent activation keyed on `bookingId`.
