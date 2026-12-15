import * as THREE from 'three';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

// Building vertical metrics (meters) — exact architectural proportions matching IMAGE 1
export const GROUND_HEIGHT = 4.6;
export const FLOOR_HEIGHT = 3.2;
export const SLAB_THICKNESS = 0.34;
export const NUM_FLOORS = 5;
export const ROOF_Y = GROUND_HEIGHT + NUM_FLOORS * FLOOR_HEIGHT; // 20.6m

// Unified Wide Twin-Lobe Wing Plan Parameters (~48m total width)
export const WING_CX = 13.5;
export const WING_CZ = -4.8;
export const WING_RX = 10.6;
export const WING_RZ = 7.4;

export const WING_INNER_FRONT_ANGLE = 2.50; // meets central column bridge cleanly
export const WING_INNER_REAR_ANGLE = -2.50;

export function getWingPoint(
  side: -1 | 1,
  angle: number,
  offset = 0
): { x: number; z: number; nx: number; nz: number; tangentAngle: number } {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const rx = WING_RX + offset;
  const rz = WING_RZ + offset;

  const localX = rx * cosA;
  const localZ = rz * sinA;

  const gX = cosA / rx;
  const gZ = sinA / rz;
  const gLen = Math.hypot(gX, gZ) || 1;
  const rNx = gX / gLen;
  const rNz = gZ / gLen;

  const x = side * (WING_CX + localX);
  const z = WING_CZ + localZ;
  const nx = side * rNx;
  const nz = rNz;

  const tangentAngle = Math.atan2(nx, nz);

  return { x, z, nx, nz, tangentAngle };
}

/**
 * Generates a closed THREE.Shape representing the unified building floor plate.
 * rotateX(-PI/2) maps shape (sx, sy) -> world (sx, -sy), so sy = -wz.
 */
export function createFloorPlateShape(offset = 0, includeCentralCrown = false): THREE.Shape {
  const shape = new THREE.Shape();
  const steps = 56;
  const toShape = (wx: number, wz: number): [number, number] => [wx, -wz];

  const leftFront = getWingPoint(-1, WING_INNER_FRONT_ANGLE, offset);
  const rightFront = getWingPoint(1, WING_INNER_FRONT_ANGLE, offset);

  const [sx, sy] = toShape(leftFront.x, leftFront.z);
  shape.moveTo(sx, sy);

  if (includeCentralCrown) {
    // Wide semi-circular central dome overhang connecting seamlessly to both wings
    const archSteps = 28;
    for (let i = 0; i <= archSteps; i++) {
      const t = i / archSteps;
      const a = Math.PI - t * Math.PI;
      const ax = Math.cos(a) * (5.8 + offset * 0.5);
      const az = 0.2 + Math.sin(a) * (4.9 + offset * 0.8);
      const [px, py] = toShape(ax, az);
      shape.lineTo(px, py);
    }
  } else {
    // Open central atrium throat behind the escalator & glass elevator shafts
    const [cx1, cy1] = toShape(-3.6, -4.4 + offset * 0.2);
    const [cx2, cy2] = toShape(3.6, -4.4 + offset * 0.2);
    shape.lineTo(cx1, cy1);
    shape.lineTo(cx2, cy2);
  }

  const [rfx, rfy] = toShape(rightFront.x, rightFront.z);
  shape.lineTo(rfx, rfy);

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const angle = WING_INNER_FRONT_ANGLE + t * (WING_INNER_REAR_ANGLE - WING_INNER_FRONT_ANGLE);
    const pt = getWingPoint(1, angle, offset);
    const [px, py] = toShape(pt.x, pt.z);
    shape.lineTo(px, py);
  }

  // Unified rear curtain wall connecting left & right wings cleanly
  const rearZ = -11.4 - offset;
  const [rrx, rry] = toShape(4.8, rearZ);
  const [lrx, lry] = toShape(-4.8, rearZ);
  shape.lineTo(rrx, rry);
  shape.lineTo(lrx, lry);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = WING_INNER_REAR_ANGLE + t * (WING_INNER_FRONT_ANGLE - WING_INNER_REAR_ANGLE);
    const pt = getWingPoint(-1, angle, offset);
    const [px, py] = toShape(pt.x, pt.z);
    shape.lineTo(px, py);
  }

  shape.closePath();
  return shape;
}

export interface RoomDefinition {
  id: number;
  floor: number;
  wing: 'left' | 'right';
  bayIndex: number;
  angle: number;
  label: string;
}

export const FLOOR_BADGE_ANGLE = 0.68;
export const ROOM_BAY_ANGLES = [1.02, 1.32, 1.62, 1.92, 2.22];

export const ALL_ROOMS: RoomDefinition[] = [];
for (let floor = 1; floor <= 5; floor++) {
  for (let i = 0; i < 5; i++) {
    const num = floor * 100 + (i + 1);
    ALL_ROOMS.push({
      id: num,
      floor,
      wing: 'left',
      bayIndex: i,
      angle: ROOM_BAY_ANGLES[i],
      label: String(num),
    });
  }
  for (let i = 0; i < 5; i++) {
    const num = floor * 100 + (6 + i);
    ALL_ROOMS.push({
      id: num,
      floor,
      wing: 'right',
      bayIndex: 4 - i,
      angle: ROOM_BAY_ANGLES[4 - i],
      label: String(num),
    });
  }
}

// Default camera calibrated to IMAGE 1: slightly elevated street-level architectural perspective
// so the building occupies most of the viewport, foreground road & signage frame symmetrically,
// and the golden circular roof ceiling feature shines clearly above the escalator.
export const INITIAL_ENTRANCE_POSITION: [number, number, number] = [0, 7.4, 52];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Front Elevation',
    position: [0, 4.1, 39.8],
    target: [0, 7.6, 0],
  },
  {
    id: 'aerial',
    label: 'Aerial Perspective',
    position: [28, 22, 36],
    target: [0, 7.5, -1],
  },
  {
    id: 'atrium',
    label: 'Atrium & Escalator',
    position: [0, 10.8, 17.8],
    target: [0, 10.6, -2.5],
  },
  {
    id: 'left',
    label: 'Left Wing',
    position: [-44, 10.5, 9],
    target: [-4, 9.5, -3],
  },
  {
    id: 'right',
    label: 'Right Wing',
    position: [44, 10.5, 9],
    target: [4, 9.5, -3],
  },
  {
    id: 'rear',
    label: 'Rear Elevation',
    position: [0, 12, -44],
    target: [0, 10, -4],
  },
  {
    id: 'top',
    label: 'Top Plan',
    position: [0, 56, 6],
    target: [0, 4, 1],
  },
  {
    id: 'plaza',
    label: 'Plaza & Security',
    position: [0, 3.6, 28.5],
    target: [0, 2.5, 8],
  },
];

export function getFloorCameraPreset(floor: number): CameraPreset {
  const y = GROUND_HEIGHT + (floor - 1) * FLOOR_HEIGHT + FLOOR_HEIGHT * 0.55;
  return {
    id: `floor-${floor}`,
    label: `${floor}F Elevation`,
    position: [0, y + 1.2, 33.5],
    target: [0, y, -1.5],
  };
}

export function getRoomCameraPreset(
  room: RoomDefinition,
  viewMode: 'exterior' | 'interior'
): CameraPreset {
  const side = room.wing === 'left' ? -1 : 1;
  const pt = getWingPoint(side, room.angle, -0.04);
  const slabTopY = GROUND_HEIGHT + (room.floor - 1) * FLOOR_HEIGHT + SLAB_THICKNESS;

  if (viewMode === 'interior') {
    // Inside the suite behind the executive desk, looking out through the glass curtain wall & terrace
    return {
      id: `room-${room.id}-interior`,
      label: `Suite ${room.label} Interior`,
      position: [pt.x - pt.nx * 2.25, slabTopY + 1.62, pt.z - pt.nz * 2.25],
      target: [pt.x + pt.nx * 5.2, slabTopY + 1.38, pt.z + pt.nz * 5.2],
    };
  }

  return {
    id: `room-${room.id}-exterior`,
    label: `Suite ${room.label} Exterior`,
    position: [pt.x + pt.nx * 9.8, slabTopY + 1.45, pt.z + pt.nz * 9.8],
    target: [pt.x, slabTopY + 1.32, pt.z],
  };
}
