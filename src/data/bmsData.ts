import { ALL_ROOMS, RoomDefinition } from '../scene/constants';

export type LightingAmbiance = 'twilight' | 'daylight' | 'golden' | 'night';
export type RoomLightState = 'on' | 'dimmed' | 'off';
export type HvacMode = 'Auto Eco' | 'Cooling' | 'Ventilation';
export type EscalatorMode = 'normal' | 'eco' | 'paused';

export interface SuiteBmsState extends RoomDefinition {
  suiteName: string;
  department: string;
  areaSqFt: number;
  occupancy: 'Occupied' | 'Active' | 'Standby';
  occupants: number;
  temperatureC: number;
  setpointC: number;
  co2Ppm: number;
  powerKw: number;
  lightState: RoomLightState;
  hvacMode: HvacMode;
  doorLocked: boolean;
}

export interface FloorSummary {
  floor: number;
  code: string;
  title: string;
  zone: string;
  elevationM: number;
}

export const FLOOR_SUMMARIES: FloorSummary[] = [
  { floor: 5, code: '5F', title: 'Executive & AI Governance', zone: '501 – 510', elevationM: 17.4 },
  { floor: 4, code: '4F', title: 'Neural Research & Simulation', zone: '401 – 410', elevationM: 14.2 },
  { floor: 3, code: '3F', title: 'Autonomous Systems & BIM Lab', zone: '301 – 310', elevationM: 11.0 },
  { floor: 2, code: '2F', title: 'Enterprise Cloud & Telemetry', zone: '201 – 210', elevationM: 7.8 },
  { floor: 1, code: '1F', title: 'Client Concierge & Operations', zone: '101 – 110', elevationM: 4.6 },
];

const SUITE_TITLES: Record<number, string[]> = {
  5: [
    'Chairman Observatory',
    'AI Governance Boardroom',
    'Global Strategy Suite',
    'Executive Atrium Lounge',
    'Chief Architect Studio',
    'Sentinel Command Wing',
    'Venture & Capital Suite',
    'Quantum Advisory Room',
    'Digital Twin Summit',
    'Penthouse Briefing Hall',
  ],
  4: [
    'Foundation Model Lab',
    'Vision Synthesis Studio',
    'Edge Inference Pod',
    'Spatial Computing Core',
    'Simulation Theater',
    'Robotics Control Bay',
    'Synthetic Data Vault',
    'Algorithmic Ethics Hub',
    'Compute Cluster Ops',
    'Neural Architecture Lab',
  ],
  3: [
    'Smart Grid Telemetry',
    'HVAC Predictive Core',
    'BIM Visualization Studio',
    'Structural Twin Office',
    'Energy Analytics Suite',
    'IoT Sensor Mesh Lab',
    'Autonomous Facility Ops',
    'Acoustic & Lighting Lab',
    'Microgrid Dispatch Hub',
    'Thermal Dynamics Suite',
  ],
  2: [
    'Cloud Fabric Operations',
    'Zero-Trust SOC',
    'Enterprise API Gateway',
    'Data Pipeline Studio',
    'Partner Collaboration',
    'Site Reliability Suite',
    'Identity & Access Hub',
    'Real-Time Streaming Bay',
    'Compliance & Audit Lab',
    'Platform Engineering',
  ],
  1: [
    'VIP Reception Lounge',
    'Partner Briefing Suite',
    'Smart Mobility Desk',
    'Architectural Gallery',
    'Atrium Concierge Office',
    'Facility Command Desk',
    'Visitor Credentials Hub',
    'Building Press Suite',
    'Campus Security Liaison',
    'West Plaza Operations',
  ],
};

const DEPARTMENTS: Record<number, string> = {
  5: 'Executive Leadership',
  4: 'AI Research & R&D',
  3: 'BMS & Spatial Engineering',
  2: 'Cloud & Cyber Security',
  1: 'Concierge & Campus Ops',
};

export function createInitialSuites(): SuiteBmsState[] {
  return ALL_ROOMS.map((room, idx) => {
    const floorIdx = (room.id % 100) - 1;
    const titles = SUITE_TITLES[room.floor] || SUITE_TITLES[1];
    const seed = (room.id * 17 + idx * 7) % 10;
    const occupancy: SuiteBmsState['occupancy'] =
      seed < 5 ? 'Occupied' : seed < 8 ? 'Active' : 'Standby';
    const occupants = occupancy === 'Occupied' ? 4 + (seed % 6) : occupancy === 'Active' ? 2 + (seed % 3) : 0;
    const temperatureC = Number((21.4 + (seed % 5) * 0.4).toFixed(1));
    const setpointC = 22.0;
    const co2Ppm = occupancy === 'Standby' ? 415 + seed * 4 : 465 + occupants * 22;
    const powerKw = Number((occupancy === 'Standby' ? 1.2 + seed * 0.15 : 3.4 + occupants * 0.45).toFixed(1));

    return {
      ...room,
      suiteName: titles[floorIdx % titles.length],
      department: DEPARTMENTS[room.floor] || 'Enterprise Operations',
      areaSqFt: 840 + (floorIdx % 3) * 140,
      occupancy,
      occupants,
      temperatureC,
      setpointC,
      co2Ppm,
      powerKw,
      lightState: occupancy === 'Standby' ? 'dimmed' : 'on',
      hvacMode: occupancy === 'Standby' ? 'Auto Eco' : 'Cooling',
      doorLocked: room.floor >= 4 && seed % 2 === 0,
    };
  });
}

export interface FacilityControlsState {
  lightingMode: LightingAmbiance;
  escalatorMode: EscalatorMode;
  gateOpen: boolean;
  fountainActive: boolean;
  autoDrift: boolean;
}

export interface OperatorSession {
  authenticated: boolean;
  name: string;
  role: 'Architectural Guest' | 'Facility Director' | 'Security Lead';
  badgeId: string;
}

