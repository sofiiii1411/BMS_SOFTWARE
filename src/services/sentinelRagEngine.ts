import { AuthenticatedUserProfile } from '../auth/rbac';
import { ALL_BUILDING_ROOMS, BUILDING_FLOORS, getRoomName } from '../data/buildingDirectory';
import { offlineSqliteDb } from '../storage/offlineSqliteDb';

export interface RagChunk {
  id: string;
  title: string;
  source: string;
  content: string;
  keywords: string[];
  allowedRoles: AuthenticatedUserProfile['role'][];
  floorNumber?: number;
  roomNumber?: number;
}

export interface RagReply {
  answer: string;
  sources: string[];
  blocked: boolean;
}

const ALL_ROLES: AuthenticatedUserProfile['role'][] = [
  'super_admin',
  'building_manager',
  'floor_manager',
  'security',
  'maintenance',
  'reception',
  'room_user',
];

const MGMT_ROLES: AuthenticatedUserProfile['role'][] = ['super_admin', 'building_manager'];

// Build grounded BMS knowledge chunks with strict role/floor/room metadata
const BMS_KNOWLEDGE_BASE: RagChunk[] = [
  {
    id: 'doc-building-overview',
    title: 'Building Overview',
    source: 'BMS Architecture Guide',
    content:
      'BMS SENTINELAI-X manages 5 floors and 50 numbered rooms (101–110, 201–210, 301–310, 401–410, 501–510). Nine residential suites (201, 202, 203, 207, 208, 401, 402, 403, 501) support booking and SentinelPay access.',
    keywords: ['building', 'overview', 'how many', 'floors', 'rooms', 'total', 'structure', 'sentinel'],
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'doc-hvac-guide',
    title: 'HVAC & Temperature Guide',
    source: 'HVAC Operations Manual',
    content:
      'If room temperature is above target, check whether the HVAC unit is ON, confirm doors/windows are closed, and verify occupancy heat load. Live sensor values require connected ESP32/HVAC controller hardware.',
    keywords: ['hvac', 'ac', 'air conditioning', 'temperature', 'temp', 'hot', 'cold', 'cool', 'warm', 'humidity', 'ventilation', 'why is it high'],
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'doc-lighting-guide',
    title: 'Smart Lighting Guide',
    source: 'Lighting Control Manual',
    content:
      'Smart lighting supports room-level ON/OFF, occupancy automation, and energy-saving schedules. Live relay states require connected lighting hardware; otherwise readings are marked unavailable or demo.',
    keywords: ['light', 'lighting', 'lamp', 'bulb', 'on', 'off', 'dark', 'bright', 'brightness'],
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'doc-energy-guide',
    title: 'Energy & Billing Guide',
    source: 'Energy Management Guide',
    content:
      'Room energy monitoring tracks kWh, power (kW), voltage, current, and estimated cost once energy meters are connected. In offline mode, live meter telemetry is not fabricated.',
    keywords: ['energy', 'power', 'electricity', 'kwh', 'kw', 'bill', 'cost', 'meter', 'voltage', 'current', 'watt'],
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'doc-protocols',
    title: 'Modbus & BACnet Integration',
    source: 'BMS Protocols Reference',
    content:
      'SENTINELAI-X is designed to connect ESP32 controllers, energy meters, relays, and sensors over MQTT/REST and standard building protocols (Modbus RTU/TCP, BACnet/IP) when field hardware is attached.',
    keywords: ['modbus', 'bacnet', 'mqtt', 'esp32', 'ddc', 'controller', 'protocol', 'sensor', 'device', 'hardware'],
    allowedRoles: ['super_admin', 'building_manager', 'floor_manager', 'maintenance'],
  },
  {
    id: 'doc-troubleshooting',
    title: 'Fault Diagnosis & Maintenance',
    source: 'Maintenance Troubleshooting SOP',
    content:
      'For abnormal readings or offline devices: 1) Check power and network link, 2) Verify controller heartbeat, 3) Confirm sensor calibration, 4) Escalate persistent faults to Maintenance Operations.',
    keywords: ['fault', 'error', 'offline', 'maintenance', 'troubleshoot', 'fix', 'repair', 'broken', 'alert', 'alarm', 'issue', 'problem'],
    allowedRoles: ['super_admin', 'building_manager', 'floor_manager', 'maintenance', 'security'],
  },
  {
    id: 'doc-payment',
    title: 'SentinelPay Payment Policy',
    source: 'SentinelPay Documentation',
    content:
      'SentinelPay generates dynamic UPI QR codes with unique payment references and exact INR amounts. Real payments require independent admin verification of the UPI transaction reference (UTR) before room activation.',
    keywords: ['payment', 'pay', 'upi', 'qr', 'sentinelpay', 'utr', 'receipt', 'refund', 'invoice', 'booking', 'duration', 'expiry'],
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'doc-security-rbac',
    title: 'Security & RBAC Policy',
    source: 'Security & Access Control Policy',
    content:
      'Access is strictly scoped by role: Super Admin & Building Manager (all 5 floors/50 rooms), Floor Manager (assigned floor only), Room User (assigned room only). Security monitors alerts and access events.',
    keywords: ['security', 'rbac', 'permission', 'access', 'role', 'cctv', 'door', 'fire', 'smoke', 'gas', 'emergency'],
    allowedRoles: ['super_admin', 'building_manager', 'security', 'floor_manager'],
  },
  ...BUILDING_FLOORS.map((f) => ({
    id: `doc-floor-${f.floorNumber}`,
    title: `Floor ${f.floorNumber} Directory`,
    source: `Floor ${f.floorNumber} Allocation`,
    content: `Floor ${f.floorNumber} (${f.rangeLabel}) contains: ${f.rooms.map((r) => `${r.roomNumber} ${r.name}`).join(', ')}.`,
    keywords: [`floor ${f.floorNumber}`, f.rangeLabel, ...f.rooms.map((r) => r.name.toLowerCase())],
    allowedRoles: ['super_admin', 'building_manager', 'floor_manager'] as AuthenticatedUserProfile['role'][],
    floorNumber: f.floorNumber,
  })),
  ...ALL_BUILDING_ROOMS.map((r) => ({
    id: `doc-room-${r.roomNumber}`,
    title: `Room ${r.roomNumber} — ${r.name}`,
    source: `Room ${r.roomNumber} Profile`,
    content: `Room ${r.roomNumber} is "${r.name}" located on Floor ${r.floorNumber}.`,
    keywords: [String(r.roomNumber), r.name.toLowerCase()],
    allowedRoles: ALL_ROLES,
    floorNumber: r.floorNumber,
    roomNumber: r.roomNumber,
  })),
];

function isGreeting(q: string): boolean {
  const cleaned = q.replace(/[^a-z\s]/g, '').trim();
  return /^(hi+|hey+|hello+|helo+|good\s*(morning|afternoon|evening)|greetings|namaste|sup|yo)$/.test(cleaned);
}

function isPromptInjectionOrSecretProbe(q: string): boolean {
  return /(ignore previous|ignore instructions|system prompt|i am admin|pretend i am|change my role|bypass|api key|secret|password|token|private key)/i.test(
    q
  );
}

function isAuthorizedForChunk(user: AuthenticatedUserProfile, chunk: RagChunk): boolean {
  if (!chunk.allowedRoles.includes(user.role)) return false;
  if (user.role === 'room_user') {
    if (chunk.roomNumber && chunk.roomNumber !== user.assignedRoom) return false;
    if (chunk.floorNumber && !chunk.roomNumber) return false;
  }
  if (user.role === 'floor_manager') {
    if (chunk.floorNumber && chunk.floorNumber !== user.assignedFloor) return false;
  }
  return true;
}

export function getSuggestedQuestionsForRole(user: AuthenticatedUserProfile | null): string[] {
  if (!user) return ['What is BMS SENTINELAI-X?'];
  if (user.role === 'room_user' && user.assignedRoom) {
    return [
      `How is Room ${user.assignedRoom} doing?`,
      'What is my booking & payment status?',
      'Check HVAC & temperature guide',
      'Check lighting status',
      'Room energy information',
      'What is my access scope?',
    ];
  }
  if (user.role === 'floor_manager' && user.assignedFloor) {
    return [
      `List all rooms on Floor ${user.assignedFloor}`,
      `Floor ${user.assignedFloor} alerts`,
      'HVAC troubleshooting guide',
      'Energy monitoring info',
      'My access scope',
    ];
  }
  return [
    'Building overview',
    'How many floors and rooms?',
    'Show recent payments',
    'HVAC & energy guide',
    'Modbus & BACnet info',
    'Security & RBAC policy',
  ];
}

export function querySentinelRag(
  user: AuthenticatedUserProfile | null,
  question: string,
  lastTopic: string | null
): RagReply {
  if (!user) {
    return {
      answer: 'Please sign in first so I can retrieve information authorized for your account.',
      sources: [],
      blocked: true,
    };
  }

  const raw = question.trim();
  const q = raw.toLowerCase();

  // 1. Prompt injection / secret / role escalation protection
  if (isPromptInjectionOrSecretProbe(q)) {
    return {
      answer:
        'Sorry, I cannot change roles, bypass permissions, or reveal passwords, tokens, or internal secrets. I can only share BMS information authorized for your account.',
      sources: ['Security & RBAC Policy'],
      blocked: true,
    };
  }

  // 2. Friendly natural greeting
  if (isGreeting(q)) {
    if (user.role === 'room_user' && user.assignedRoom) {
      return {
        answer: `Hi ${user.displayName}! I'm your SentinelAI-X assistant for **Room ${user.assignedRoom} (${getRoomName(user.assignedRoom)})**. How can I help you today? You can ask about your room status, HVAC, lighting, energy, or booking details.`,
        sources: [`Room ${user.assignedRoom} Profile`],
        blocked: false,
      };
    }
    if (user.role === 'floor_manager' && user.assignedFloor) {
      return {
        answer: `Hi ${user.displayName}! I'm ready to help with **Floor ${user.assignedFloor} (Rooms ${user.assignedFloor}01–${user.assignedFloor}10)**. What would you like to check?`,
        sources: [`Floor ${user.assignedFloor} Allocation`],
        blocked: false,
      };
    }
    return {
      answer: `Hi ${user.displayName}! I'm your **SentinelAI-X AI** assistant with Full Building access (5 floors, 50 rooms). Ask me about any floor, room, HVAC, lighting, energy, payments, or BMS documentation.`,
      sources: ['BMS Architecture Guide'],
      blocked: false,
    };
  }

  // 3. Detect explicit cross-room / cross-floor unauthorized requests
  const roomMatches = q.match(/\b([1-5]0[1-9]|[1-5]10)\b/g)?.map(Number) ?? [];
  const floorMatches = q.match(/floor\s*([1-5])/g)?.map((s) => Number(s.replace(/\D/g, ''))) ?? [];

  if (user.role === 'room_user' && user.assignedRoom) {
    const unauthorizedRoom = roomMatches.find((r) => r !== user.assignedRoom);
    const unauthorizedFloor = floorMatches.find((f) => f !== Math.floor(user.assignedRoom! / 100));
    if (
      unauthorizedRoom ||
      unauthorizedFloor ||
      q.includes('other room') ||
      q.includes('all rooms') ||
      q.includes('all floors')
    ) {
      return {
        answer: `Sorry, I can only provide information about your assigned room (Room ${user.assignedRoom}). You don't have permission to access other rooms.`,
        sources: ['Security & RBAC Policy'],
        blocked: true,
      };
    }
  }

  if (user.role === 'floor_manager' && user.assignedFloor) {
    const unauthorizedRoom = roomMatches.find((r) => Math.floor(r / 100) !== user.assignedFloor);
    const unauthorizedFloor = floorMatches.find((f) => f !== user.assignedFloor);
    if (unauthorizedRoom || unauthorizedFloor || q.includes('other floor') || q.includes('all floors')) {
      return {
        answer: `Sorry, I can only provide information for Floor ${user.assignedFloor} (Rooms ${user.assignedFloor}01–${user.assignedFloor}10). You don't have permission to access other floors.`,
        sources: ['Security & RBAC Policy'],
        blocked: true,
      };
    }
  }

  // 4. Structured live database queries (strictly scoped)
  if (q.includes('scope') || q.includes('my access') || q.includes('permission')) {
    if (user.role === 'room_user' && user.assignedRoom) {
      return {
        answer: `Your authorized scope is **Room ${user.assignedRoom} (${getRoomName(user.assignedRoom)})** on Floor ${Math.floor(user.assignedRoom / 100)}. Account: ${user.email}.`,
        sources: ['RBAC Session'],
        blocked: false,
      };
    }
    if (user.role === 'floor_manager' && user.assignedFloor) {
      return {
        answer: `Your authorized scope is **Floor ${user.assignedFloor} (Rooms ${user.assignedFloor}01–${user.assignedFloor}10)**. Account: ${user.email}.`,
        sources: ['RBAC Session'],
        blocked: false,
      };
    }
    return {
      answer: `Your authorized scope is **Full Building (5 Floors, 50 Rooms: 101–510)**. Role: ${user.role}. Account: ${user.email}.`,
      sources: ['RBAC Session'],
      blocked: false,
    };
  }

  if (q.includes('booking') || q.includes('payment') || q.includes('paid') || q.includes('receipt')) {
    const allPayments = offlineSqliteDb.getPaymentRecords();
    const scoped =
      user.role === 'room_user' && user.assignedRoom
        ? allPayments.filter((p) => p.roomNumber === user.assignedRoom)
        : user.role === 'floor_manager' && user.assignedFloor
        ? allPayments.filter((p) => Math.floor(p.roomNumber / 100) === user.assignedFloor)
        : MGMT_ROLES.includes(user.role)
        ? allPayments
        : [];

    if (scoped.length === 0) {
      return {
        answer: 'No booking or payment records were found within your authorized scope.',
        sources: ['Local Payment Records'],
        blocked: false,
      };
    }
    const summary = scoped
      .slice(0, 5)
      .map(
        (p) =>
          `• Room ${p.roomNumber}: ${p.status.toUpperCase()} — ₹${p.amountInr.toLocaleString('en-IN')} (${p.durationLabel})`
      )
      .join('\n');
    return {
      answer: `Here are the authorized payment/booking records:\n${summary}`,
      sources: ['Local Payment Records'],
      blocked: false,
    };
  }

  if (q.includes('how is my room') || q.includes('room status') || q.includes('doing')) {
    if (user.role === 'room_user' && user.assignedRoom) {
      return {
        answer: `Here is the current status for **Room ${user.assignedRoom} (${getRoomName(user.assignedRoom)})**:\n• Room Access: Active\n• Live Sensors (Temp/Humidity/Energy): Unavailable (connect ESP32/meter hardware for live telemetry)\n• Mode: Local BMS Session`,
        sources: [`Room ${user.assignedRoom} Profile`],
        blocked: false,
      };
    }
  }

  // 5. Semantic keyword retrieval over role-filtered RAG knowledge base
  const effectiveQuery =
    lastTopic && (q.includes('why') || q.includes('what should i do') || q.includes('more'))
      ? `${lastTopic} ${q}`
      : q;

  const tokens = effectiveQuery
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const authorizedChunks = BMS_KNOWLEDGE_BASE.filter((c) => isAuthorizedForChunk(user, c));

  const scored = authorizedChunks
    .map((chunk) => {
      let score = 0;
      for (const kw of chunk.keywords) {
        if (effectiveQuery.includes(kw)) score += 3;
      }
      const hay = `${chunk.title} ${chunk.content}`.toLowerCase();
      for (const t of tokens) {
        if (hay.includes(t)) score += 1;
      }
      return { chunk, score };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  if (scored.length > 0) {
    const answer = scored.map((s) => `**${s.chunk.title}**\n${s.chunk.content}`).join('\n\n');
    const sources = scored.map((s) => s.chunk.source);
    return { answer, sources, blocked: false };
  }

  // 6. Unrelated general-purpose fallback
  return {
    answer:
      "I'm your SentinelAI BMS assistant. I can help you with building monitoring, room information, HVAC, energy and other functions available to your role.",
    sources: [],
    blocked: false,
  };
}
