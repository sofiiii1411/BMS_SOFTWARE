/**
 * Indian Standard Time (IST - Asia/Kolkata, UTC+05:30) utilities.
 * All user-facing dates/times use Asia/Kolkata regardless of browser local timezone.
 * Database timestamps are stored in UTC ISO-8601 format.
 */

export const IST_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export function formatISTDate(utcInput: string | number | Date): string {
  const date = new Date(utcInput);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatISTTime(utcInput: string | number | Date): string {
  const date = new Date(utcInput);
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted.toUpperCase()} IST`;
}

export function formatIST(utcInput: string | number | Date): string {
  return `${formatISTDate(utcInput)}, ${formatISTTime(utcInput)}`;
}

/**
 * Computes the exact UTC ISO timestamp for (startUtcMs + durationDays) at a given
 * 24-hour IST time (e.g. "23:59" -> 11:59 PM IST).
 */
export function computeExpiryUtcIso(
  startUtcMs: number,
  durationDays: number,
  time24h = '23:59'
): string {
  const [hhStr, mmStr] = time24h.split(':');
  const hh = Math.min(23, Math.max(0, Number(hhStr) || 0));
  const mm = Math.min(59, Math.max(0, Number(mmStr) || 0));

  // Shift to IST wall-clock coordinates
  const istStart = new Date(startUtcMs + IST_OFFSET_MS);
  const targetIstWall = Date.UTC(
    istStart.getUTCFullYear(),
    istStart.getUTCMonth(),
    istStart.getUTCDate() + Math.max(1, Math.floor(durationDays)),
    hh,
    mm,
    0,
    0
  );
  return new Date(targetIstWall - IST_OFFSET_MS).toISOString();
}

/**
 * Computes UTC ISO timestamp from an explicit IST date string (YYYY-MM-DD)
 * and 24-hour IST time string (HH:MM).
 */
export function istDateTimeToUtcIso(dateYmd: string, time24h = '23:59'): string {
  const [y, m, d] = dateYmd.split('-').map(Number);
  const [hh, mm] = time24h.split(':').map(Number);
  const wallUtc = Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return new Date(wallUtc - IST_OFFSET_MS).toISOString();
}

/**
 * Returns YYYY-MM-DD in IST for a given UTC timestamp.
 */
export function getISTDateInputValue(utcInput: string | number | Date): string {
  const d = new Date(new Date(utcInput).getTime() + IST_OFFSET_MS);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatRemainingTime(expiresAtIso: string | null | undefined, nowMs = Date.now()): string {
  if (!expiresAtIso) return 'Permanent';
  const diff = new Date(expiresAtIso).getTime() - nowMs;
  if (diff <= 0) return 'Expired';
  const days = Math.floor(diff / (24 * 3600 * 1000));
  const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
  const mins = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
