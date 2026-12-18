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

export interface TimeZoneOption {
  id: string;
  abbr: string;
  offsetLabel: string;
}

const FALLBACK_TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
  'Asia/Tokyo',
  'America/Toronto',
  'America/Sao_Paulo',
];

export function getTimeZoneMeta(timeZone: string, refDate = new Date()): { abbr: string; offsetLabel: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(refDate);
    const abbr = parts.find((p) => p.type === 'timeZoneName')?.value || timeZone;

    const offsetParts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(refDate);
    const offsetLabel = offsetParts.find((p) => p.type === 'timeZoneName')?.value || 'UTC';
    return { abbr, offsetLabel };
  } catch {
    return { abbr: 'IST', offsetLabel: 'UTC+5:30' };
  }
}

let cachedZones: TimeZoneOption[] | null = null;

export function getSupportedTimeZones(): TimeZoneOption[] {
  if (cachedZones) return cachedZones;
  const intlWithSupported = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
  const rawList =
    typeof intlWithSupported.supportedValuesOf === 'function'
      ? intlWithSupported.supportedValuesOf('timeZone')
      : FALLBACK_TIMEZONES;

  const refDate = new Date();
  const options = rawList.map((id) => {
    const { abbr, offsetLabel } = getTimeZoneMeta(id, refDate);
    return { id, abbr, offsetLabel };
  });

  const kolkataIdx = options.findIndex((z) => z.id === 'Asia/Kolkata');
  if (kolkataIdx > 0) {
    const [kolkata] = options.splice(kolkataIdx, 1);
    options.unshift(kolkata);
  }
  cachedZones = options;
  return options;
}

export function formatDateInTimeZone(utcInput: string | number | Date, timeZone = IST_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(utcInput));
}

export function formatTimeInTimeZone(utcInput: string | number | Date, timeZone = IST_TIMEZONE): string {
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(utcInput));
  return formatted.toUpperCase();
}

export function computeExpiryUtcIsoInZone(
  startUtcMs: number,
  durationDays: number,
  time24h = '23:59',
  timeZone = IST_TIMEZONE
): string {
  if (timeZone === IST_TIMEZONE) {
    return computeExpiryUtcIso(startUtcMs, durationDays, time24h);
  }
  const [hhStr, mmStr] = time24h.split(':');
  const hh = Math.min(23, Math.max(0, Number(hhStr) || 0));
  const mm = Math.min(59, Math.max(0, Number(mmStr) || 0));

  // Get start date in target IANA timezone
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(startUtcMs));
  const y = Number(parts.find((p) => p.type === 'year')?.value || 2026);
  const m = Number(parts.find((p) => p.type === 'month')?.value || 1);
  const d = Number(parts.find((p) => p.type === 'day')?.value || 1);

  const targetWallUtc = Date.UTC(y, m - 1, d + Math.max(1, Math.floor(durationDays)), hh, mm, 0, 0);
  // Determine timezone offset at that approximate instant (handles DST)
  const approxDate = new Date(targetWallUtc);
  const tzParts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(approxDate);
  const getNum = (t: string) => Number(tzParts.find((p) => p.type === t)?.value || 0);
  const tzWallAtApprox = Date.UTC(
    getNum('year'),
    getNum('month') - 1,
    getNum('day'),
    getNum('hour') % 24,
    getNum('minute'),
    getNum('second')
  );
  const offsetMs = tzWallAtApprox - approxDate.getTime();
  return new Date(targetWallUtc - offsetMs).toISOString();
}
