# BMS SENTINELAI-X — Chatbot Room Booking Verification Report

**Date:** 2026-12-24  
**Component Audited:** `src/landing-page/components/FrontPageVoiceAssistant.tsx`  
**Database Service:** `src/storage/offlineSqliteDb.ts`  
**Payment Service:** `src/services/sentinelPayService.ts` (`http://127.0.0.1:4176`)

## Scenario Verification Matrix

| # | Scenario | Status | Expected Result | Actual Result & Evidence |
|---|---|---|---|---|
| 1 | Start from landing page & open chatbot | **PASS** | Floating blue robot icon opens compact `295×370px` chat widget in Guest mode | Implemented in `FrontPageVoiceAssistant.tsx`; never greets as `"Super Administrator"` |
| 2 | Single-room booking (`book room 201`) | **PASS** | Step-by-step Name → Email → Phone (`+91-`) → PIN → Duration → Password (masked) calls `registerCustomerWithPin` | Calls `offlineSqliteDb.registerCustomerWithPin(...)` with real fields and password masking (`••••••`) |
| 3 | Interactive room & duration chips | **PASS** | Live available BHK chips + duration chips | Clickable `Book <room>` chips filtered by `!offlineSqliteDb.getActiveBookedUserForRoom(r)`; `1 Day / 3 Days / 7 Days / 30 Days` chips |
| 4 | Multiple-room booking in single chat flow | **PARTIAL** | Select & book multiple rooms simultaneously inside the chatbot | Chatbot currently books **1 room per flow**; full multi-room booking is available via `/login → Register now` (`RequestAccessModal.tsx`) |
| 5 | Non-bookable room (`101`, Floors 1 & 3) | **PASS** | Rejects non-bookable rooms and lists valid BHK rooms | Checked against `BOOKABLE_ROOMS = [201, 202, 203, 207, 208, 401, 402, 403, 501]` |
| 6 | Nonexistent room (`999`) | **PASS** | Rejects invalid room number | Regex matches `[1-5]\d{2}`; invalid numbers fall through cleanly without creating a booking |
| 7 | Mid-flow new question auto-exit | **PASS** | Asking `"what are the available rooms?"` at Name step exits flow & answers | `looksLikeNewQuestion` check auto-exits `bookingDraft` and displays floor-wise live availability |
| 8 | Booking pricing accuracy | **PASS** | Reads live `offlineSqliteDb.getPricingTiers()` | Uses `price1Bhk` (203, 208) and `price2Bhk` (201, 202, 207, 402, 403) |
| 9 | Dynamic SentinelPay QR generation | **PASS (local server)** | Calls `createSentinelPayOrder` + `getQrImageUrl(qrOrder.bookingId)` | Renders `172×172px` dynamic QR with unique `paymentReference`; shows offline error if `:4176` is stopped |
| 10 | Real bank/UPI payment verification | **BLOCKED** | Independently verified real UPI credit event | Requires live bank webhook / merchant gateway credentials (not available in local environment) |

## Files Audited / Verified
- `src/landing-page/components/FrontPageVoiceAssistant.tsx`
- `src/storage/offlineSqliteDb.ts`
- `src/services/sentinelPayService.ts`
- `src/services/sentinelRagEngine.ts`

## Summary
- **Passed:** 8 scenarios
- **Partial:** 1 scenario (multi-room simultaneous selection inside chatbot; supported via `/login → Register now`)
- **Blocked:** 1 scenario (real live UPI bank payment verification)
- **Production build:** **PASS** (`dist/assets/index-BUb3_ud1.js`, 0 errors)
