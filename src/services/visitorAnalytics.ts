import {
  addDoc,
  collection,
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';

export type IntelDateRange = 'today' | 'yesterday' | '7d' | '30d' | 'all';

export interface VisitorSessionRecord {
  sessionId: string;
  visitorId: string;
  currentPath: string;
  firstSeen: number;
  lastSeen: number;
  device: 'Desktop' | 'Mobile' | 'Tablet';
  browser: string;
  os: string;
  source: 'Direct' | 'Search' | 'Social' | 'Referral';
  referrer: string;
  pageViews: number;
  interactions: number;
  active: boolean;
}

export interface VisitorActivityEvent {
  id: string;
  sessionId: string;
  visitorId: string;
  type: 'visit' | 'pageview' | 'interaction';
  path: string;
  label: string;
  device: 'Desktop' | 'Mobile' | 'Tablet';
  browser: string;
  source: 'Direct' | 'Search' | 'Social' | 'Referral';
  timestamp: number;
}

interface StoredIntelState {
  sessions: Record<string, VisitorSessionRecord>;
  events: VisitorActivityEvent[];
  uniqueVisitorIds: string[];
}

const STORAGE_KEY = 'bms_visitor_analytics_v1';
const VISITOR_ID_KEY = 'bms_visitor_id_v1';
const SESSION_ID_KEY = 'bms_visitor_session_id_v1';
const CHANNEL_NAME = 'bms_visitor_intel';
const ACTIVE_TIMEOUT_MS = 60_000;
const MAX_EVENTS = 250;

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = makeId('vis');
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return makeId('vis');
  }
}

export function getOrCreateSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = makeId('ses');
      sessionStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return makeId('ses');
  }
}

function detectDevice(): 'Desktop' | 'Mobile' | 'Tablet' {
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'Tablet';
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'Tablet';
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return 'Mobile';
  if ((navigator as any).userAgentData?.mobile === true) return 'Mobile';
  return 'Desktop';
}

function detectBrowser(): string {
  const ua = navigator.userAgent || '';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  return 'Browser';
}

function detectOS(): string {
  const ua = navigator.userAgent || '';
  if (ua.includes('Windows')) return 'Windows';
  if (ua.includes('Android')) return 'Android';
  if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
  if (ua.includes('Mac OS')) return 'macOS';
  if (ua.includes('Linux')) return 'Linux';
  return 'Unknown';
}

function detectSource(): { source: 'Direct' | 'Search' | 'Social' | 'Referral'; referrer: string } {
  const ref = document.referrer || '';
  if (!ref) return { source: 'Direct', referrer: 'Direct' };
  try {
    const host = new URL(ref).hostname.toLowerCase();
    if (host === window.location.hostname.toLowerCase()) {
      return { source: 'Direct', referrer: 'Internal' };
    }
    if (/google|bing|yahoo|duckduckgo/.test(host)) return { source: 'Search', referrer: host };
    if (/facebook|instagram|linkedin|twitter|x\.com|youtube|whatsapp/.test(host)) {
      return { source: 'Social', referrer: host };
    }
    return { source: 'Referral', referrer: host };
  } catch {
    return { source: 'Direct', referrer: 'Direct' };
  }
}

function readState(): StoredIntelState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sessions: {}, events: [], uniqueVisitorIds: [] };
    const parsed = JSON.parse(raw) as StoredIntelState;
    return {
      sessions: parsed.sessions || {},
      events: Array.isArray(parsed.events) ? parsed.events : [],
      uniqueVisitorIds: Array.isArray(parsed.uniqueVisitorIds) ? parsed.uniqueVisitorIds : [],
    };
  } catch {
    return { sessions: {}, events: [], uniqueVisitorIds: [] };
  }
}

function writeState(state: StoredIntelState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    getChannel()?.postMessage({ type: 'intel-updated', at: Date.now() });
  } catch {
    // Ignore storage quota issues safely
  }
}

function upsertSession(state: StoredIntelState, path: string): { session: VisitorSessionRecord; isNewSession: boolean } {
  const now = Date.now();
  const sessionId = getOrCreateSessionId();
  const visitorId = getOrCreateVisitorId();
  const existing = state.sessions[sessionId];

  if (!state.uniqueVisitorIds.includes(visitorId)) {
    state.uniqueVisitorIds.push(visitorId);
  }

  if (existing) {
    existing.currentPath = path;
    existing.lastSeen = now;
    existing.active = true;
    return { session: existing, isNewSession: false };
  }

  const { source, referrer } = detectSource();
  const session: VisitorSessionRecord = {
    sessionId,
    visitorId,
    currentPath: path,
    firstSeen: now,
    lastSeen: now,
    device: detectDevice(),
    browser: detectBrowser(),
    os: detectOS(),
    source,
    referrer,
    pageViews: 0,
    interactions: 0,
    active: true,
  };
  state.sessions[sessionId] = session;
  return { session, isNewSession: true };
}

export function recordPageView(path: string): void {
  if (typeof window === 'undefined') return;
  const state = readState();
  const now = Date.now();
  const { session, isNewSession } = upsertSession(state, path);
  session.pageViews += 1;
  session.lastSeen = now;

  if (isNewSession) {
    state.events.unshift({
      id: makeId('evt'),
      sessionId: session.sessionId,
      visitorId: session.visitorId,
      type: 'visit',
      path,
      label: `New visitor arrived on ${path}`,
      device: session.device,
      browser: session.browser,
      source: session.source,
      timestamp: now,
    });
  }

  state.events.unshift({
    id: makeId('evt'),
    sessionId: session.sessionId,
    visitorId: session.visitorId,
    type: 'pageview',
    path,
    label: `Viewed ${path}`,
    device: session.device,
    browser: session.browser,
    source: session.source,
    timestamp: now,
  });

  if (state.events.length > MAX_EVENTS) {
    state.events = state.events.slice(0, MAX_EVENTS);
  }
  writeState(state);

  // Sync atomically to shared Firebase Firestore backend (cross-device global counter)
  if (isFirebaseConfigured && db) {
    const counterRef = doc(db, 'publicStats', 'websiteCounter');
    void setDoc(
      counterRef,
      { totalViews: increment(1), updatedAt: serverTimestamp() },
      { merge: true }
    ).catch(() => {
      // Offline or rules not yet deployed; localStorage remains intact
    });
    void addDoc(collection(db, 'websiteAnalyticsEvents'), {
      type: 'pageview',
      path: path.slice(0, 200),
      device: session.device,
      browser: session.browser,
      source: session.source,
      createdAt: serverTimestamp(),
    }).catch(() => {});
  }
}

export function subscribeGlobalWebsiteCounter(
  onCount: (count: number) => void
): () => void {
  if (!isFirebaseConfigured || !db) return () => {};
  const counterRef = doc(db, 'publicStats', 'websiteCounter');
  return onSnapshot(
    counterRef,
    (snap) => {
      if (snap.exists()) {
        const val = snap.data()?.totalViews;
        if (typeof val === 'number' && Number.isFinite(val)) {
          onCount(val);
        }
      }
    },
    () => {
      // Ignore permission/offline errors safely; local fallback remains active
    }
  );
}

export function subscribeGlobalDeviceBreakdown(
  onCounts: (counts: { Desktop: number; Mobile: number; Tablet: number }) => void
): () => void {
  if (!isFirebaseConfigured || !db) return () => {};
  const eventsRef = collection(db, 'websiteAnalyticsEvents');
  return onSnapshot(
    eventsRef,
    (snap) => {
      const counts = { Desktop: 0, Mobile: 0, Tablet: 0 };
      snap.forEach((docSnap) => {
        const d = docSnap.data()?.device as string | undefined;
        if (d === 'Desktop' || d === 'Mobile' || d === 'Tablet') {
          counts[d] += 1;
        }
      });
      if (counts.Desktop + counts.Mobile + counts.Tablet > 0) {
        onCounts(counts);
      }
    },
    () => {
      // Ignore permission/offline errors safely; local fallback remains active
    }
  );
}

export function recordInteraction(path: string, label: string): void {
  if (typeof window === 'undefined') return;
  const state = readState();
  const now = Date.now();
  const { session } = upsertSession(state, path);
  session.interactions += 1;
  session.lastSeen = now;

  state.events.unshift({
    id: makeId('evt'),
    sessionId: session.sessionId,
    visitorId: session.visitorId,
    type: 'interaction',
    path,
    label: label.slice(0, 80),
    device: session.device,
    browser: session.browser,
    source: session.source,
    timestamp: now,
  });

  if (state.events.length > MAX_EVENTS) {
    state.events = state.events.slice(0, MAX_EVENTS);
  }
  writeState(state);
}

export function recordHeartbeat(path: string): void {
  if (typeof window === 'undefined') return;
  const state = readState();
  const { session } = upsertSession(state, path);
  session.currentPath = path;
  session.lastSeen = Date.now();
  session.active = true;
  writeState(state);
}

export function markSessionInactive(): void {
  if (typeof window === 'undefined') return;
  const state = readState();
  const sessionId = getOrCreateSessionId();
  if (state.sessions[sessionId]) {
    state.sessions[sessionId].active = false;
    state.sessions[sessionId].lastSeen = Date.now() - ACTIVE_TIMEOUT_MS - 1000;
    writeState(state);
  }
}

export function subscribeVisitorIntel(onUpdate: () => void): () => void {
  const ch = getChannel();
  const handleChannel = () => onUpdate();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onUpdate();
  };
  ch?.addEventListener('message', handleChannel);
  window.addEventListener('storage', handleStorage);
  return () => {
    ch?.removeEventListener('message', handleChannel);
    window.removeEventListener('storage', handleStorage);
  };
}

function getRangeBounds(range: IntelDateRange): { start: number; end: number } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfNow = Date.now();
  switch (range) {
    case 'today':
      return { start: startOfToday, end: endOfNow };
    case 'yesterday':
      return { start: startOfToday - 86_400_000, end: startOfToday };
    case '7d':
      return { start: endOfNow - 7 * 86_400_000, end: endOfNow };
    case '30d':
      return { start: endOfNow - 30 * 86_400_000, end: endOfNow };
    case 'all':
    default:
      return { start: 0, end: endOfNow };
  }
}

export interface VisitorIntelSnapshot {
  activeVisitors: number;
  uniqueVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  totalInteractions: number;
  deviceBreakdown: Array<{ label: string; count: number; color: string }>;
  topPages: Array<{ path: string; count: number }>;
  sourceBreakdown: Array<{ label: string; count: number }>;
  recentEvents: VisitorActivityEvent[];
  activeSessions: VisitorSessionRecord[];
  lastUpdatedIst: string;
}

export function getVisitorIntelSnapshot(range: IntelDateRange = 'today'): VisitorIntelSnapshot {
  const state = readState();
  const now = Date.now();
  const { start, end } = getRangeBounds(range);

  const allSessions = Object.values(state.sessions);
  const activeSessions = allSessions.filter(
    (s) => s.active && now - s.lastSeen <= ACTIVE_TIMEOUT_MS
  );

  const filteredEvents = state.events.filter(
    (e) => e.timestamp >= start && e.timestamp <= end
  );
  const filteredSessions = allSessions.filter(
    (s) => s.lastSeen >= start && s.lastSeen <= end
  );

  const uniqueInRange = new Set(filteredEvents.map((e) => e.visitorId)).size;
  const totalPageViews = filteredEvents.filter((e) => e.type === 'pageview').length;
  const totalInteractions = filteredEvents.filter((e) => e.type === 'interaction').length;

  const deviceCounts: Record<string, number> = { Desktop: 0, Mobile: 0, Tablet: 0 };
  const sourceCounts: Record<string, number> = { Direct: 0, Search: 0, Social: 0, Referral: 0 };
  for (const s of filteredSessions) {
    deviceCounts[s.device] = (deviceCounts[s.device] || 0) + 1;
    sourceCounts[s.source] = (sourceCounts[s.source] || 0) + 1;
  }

  const pageMap = new Map<string, number>();
  for (const e of filteredEvents) {
    if (e.type === 'pageview') {
      pageMap.set(e.path, (pageMap.get(e.path) || 0) + 1);
    }
  }
  const topPages = Array.from(pageMap.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const lastUpdatedIst = new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }) + ' IST';

  return {
    activeVisitors: activeSessions.length,
    uniqueVisitors: uniqueInRange,
    totalSessions: filteredSessions.length,
    totalPageViews,
    totalInteractions,
    deviceBreakdown: [
      { label: 'Desktop', count: deviceCounts.Desktop, color: '#6D28D9' },
      { label: 'Mobile', count: deviceCounts.Mobile, color: '#0891B2' },
      { label: 'Tablet', count: deviceCounts.Tablet, color: '#D97706' },
    ],
    topPages,
    sourceBreakdown: Object.entries(sourceCounts)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    recentEvents: filteredEvents.slice(0, 25),
    activeSessions,
    lastUpdatedIst,
  };
}
