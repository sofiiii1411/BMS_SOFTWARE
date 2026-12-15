import React, { useMemo } from 'react';
import {
  FLOOR_HEIGHT,
  GROUND_HEIGHT,
  SLAB_THICKNESS,
  getWingPoint,
} from '../scene/constants';
import { MATERIALS, getRoomPlaqueTexture } from '../scene/materials';
import type { SuiteBmsState } from '../data/bmsData';

const BAY_WIDTH = 2.98;
const ROOM_DEPTH = 3.2;

interface RoomUnitProps {
  room: SuiteBmsState;
  isSelected: boolean;
  isHovered: boolean;
  isFloorHighlighted: boolean;
  dimmedByFloor: boolean;
  onSelectRoom: (roomId: number) => void;
  onHoverRoom: (roomId: number | null) => void;
}

const RoomUnit: React.FC<RoomUnitProps> = ({
  room,
  isSelected,
  isHovered,
  isFloorHighlighted,
  dimmedByFloor,
  onSelectRoom,
  onHoverRoom,
}) => {
  const side = room.wing === 'left' ? -1 : 1;
  const pt = useMemo(() => getWingPoint(side, room.angle, -0.04), [side, room.angle]);
  const plaqueTex = useMemo(() => getRoomPlaqueTexture(room.label), [room.label]);

  const slabTopY = GROUND_HEIGHT + (room.floor - 1) * FLOOR_HEIGHT + SLAB_THICKNESS;
  const roomHeight = FLOOR_HEIGHT - SLAB_THICKNESS; // 2.86m
  const spandrelHeight = 0.64;
  const windowHeight = roomHeight - spandrelHeight; // 2.22m

  // Ceiling light intensity reflects live BMS room lighting state
  const ceilingEmissiveIntensity =
    room.lightState === 'on'
      ? isSelected
        ? 2.25
        : dimmedByFloor
          ? 0.9
          : 1.75
      : room.lightState === 'dimmed'
        ? 0.72
        : 0.04;

  const plaqueEmissive = isSelected
    ? '#fde68a'
    : isHovered
      ? '#7dd3fc'
      : isFloorHighlighted
        ? '#e0f2fe'
        : '#ffffff';

  const plaqueEmissiveIntensity = isSelected
    ? 1.25
    : isHovered
      ? 1.0
      : dimmedByFloor
        ? 0.38
        : 0.72;

  return (
    <group
      position={[pt.x, slabTopY, pt.z]}
      rotation={[0, pt.tangentAngle, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelectRoom(room.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverRoom(room.id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHoverRoom(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Warm Cream Interior Back Wall */}
      <mesh position={[0, roomHeight / 2, -ROOM_DEPTH]} material={MATERIALS.warmRoomWall}>
        <boxGeometry args={[BAY_WIDTH - 0.08, roomHeight - 0.04, 0.12]} />
      </mesh>

      {/* Interior Side Partition Walls */}
      <mesh
        position={[-BAY_WIDTH / 2 + 0.05, roomHeight / 2, -ROOM_DEPTH / 2]}
        material={MATERIALS.warmRoomWall}
      >
        <boxGeometry args={[0.08, roomHeight - 0.04, ROOM_DEPTH]} />
      </mesh>
      <mesh
        position={[BAY_WIDTH / 2 - 0.05, roomHeight / 2, -ROOM_DEPTH / 2]}
        material={MATERIALS.warmRoomWall}
      >
        <boxGeometry args={[0.08, roomHeight - 0.04, ROOM_DEPTH]} />
      </mesh>

      {/* Bright Warm-White Architectural Ceiling Light Panel (BMS Controlled) */}
      <mesh position={[0, roomHeight - 0.06, -ROOM_DEPTH * 0.45]}>
        <boxGeometry args={[BAY_WIDTH * 0.72, 0.06, ROOM_DEPTH * 0.62]} />
        <meshStandardMaterial
          color={room.lightState === 'off' ? '#475569' : '#fff9ea'}
          emissive={room.lightState === 'off' ? '#0f172a' : '#ffd27d'}
          emissiveIntensity={ceilingEmissiveIntensity}
        />
      </mesh>

      {/* Interior Office Furniture Depth (Modern Desk + Chair + Monitor) */}
      <mesh position={[0, 0.72, -ROOM_DEPTH * 0.52]}>
        <boxGeometry args={[1.45, 0.06, 0.68]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh position={[-0.62, 0.36, -ROOM_DEPTH * 0.52]} material={MATERIALS.darkNavyFrame}>
        <boxGeometry args={[0.06, 0.72, 0.56]} />
      </mesh>
      <mesh position={[0.62, 0.36, -ROOM_DEPTH * 0.52]} material={MATERIALS.darkNavyFrame}>
        <boxGeometry args={[0.06, 0.72, 0.56]} />
      </mesh>
      <mesh position={[0, 0.85, -ROOM_DEPTH * 0.76]} material={MATERIALS.darkNavyFrame}>
        <boxGeometry args={[0.46, 0.56, 0.08]} />
      </mesh>
      {/* Subtle workstation display glow inside suite */}
      <mesh position={[0, 0.96, -ROOM_DEPTH * 0.48]}>
        <boxGeometry args={[0.52, 0.3, 0.03]} />
        <meshStandardMaterial
          color="#0ea5e9"
          emissive={room.occupancy === 'Standby' ? '#1e293b' : '#38bdf8'}
          emissiveIntensity={room.occupancy === 'Standby' ? 0.15 : 0.95}
        />
      </mesh>

      {/* High-Clarity Reflective Sky-Blue Front Glass Curtain Wall */}
      <mesh
        position={[0, spandrelHeight + windowHeight / 2, 0.04]}
        material={MATERIALS.roomGlass}
      >
        <boxGeometry args={[BAY_WIDTH - 0.12, windowHeight - 0.06, 0.04]} />
      </mesh>

      {/* Interactive Selection / Hover Architectural Perimeter Glow */}
      {(isSelected || isHovered) && (
        <group position={[0, spandrelHeight + windowHeight / 2, 0.09]}>
          <mesh position={[0, windowHeight / 2 - 0.025, 0]}>
            <boxGeometry args={[BAY_WIDTH - 0.06, 0.055, 0.05]} />
            <meshStandardMaterial
              color={isSelected ? '#fde68a' : '#7dd3fc'}
              emissive={isSelected ? '#f59e0b' : '#38bdf8'}
              emissiveIntensity={isSelected ? 2.4 : 1.6}
            />
          </mesh>
          <mesh position={[0, -windowHeight / 2 + 0.025, 0]}>
            <boxGeometry args={[BAY_WIDTH - 0.06, 0.055, 0.05]} />
            <meshStandardMaterial
              color={isSelected ? '#fde68a' : '#7dd3fc'}
              emissive={isSelected ? '#f59e0b' : '#38bdf8'}
              emissiveIntensity={isSelected ? 2.4 : 1.6}
            />
          </mesh>
          <mesh position={[-BAY_WIDTH / 2 + 0.04, 0, 0]}>
            <boxGeometry args={[0.055, windowHeight, 0.05]} />
            <meshStandardMaterial
              color={isSelected ? '#fde68a' : '#7dd3fc'}
              emissive={isSelected ? '#f59e0b' : '#38bdf8'}
              emissiveIntensity={isSelected ? 2.4 : 1.6}
            />
          </mesh>
          <mesh position={[BAY_WIDTH / 2 - 0.04, 0, 0]}>
            <boxGeometry args={[0.055, windowHeight, 0.05]} />
            <meshStandardMaterial
              color={isSelected ? '#fde68a' : '#7dd3fc'}
              emissive={isSelected ? '#f59e0b' : '#38bdf8'}
              emissiveIntensity={isSelected ? 2.4 : 1.6}
            />
          </mesh>
        </group>
      )}

      {/* Slim Dark Metallic Window Mullions (Frame + Central Divider) */}
      <mesh
        position={[-BAY_WIDTH / 2 + 0.035, spandrelHeight + windowHeight / 2, 0.055]}
        material={MATERIALS.darkNavyFrame}
      >
        <boxGeometry args={[0.07, windowHeight, 0.1]} />
      </mesh>
      <mesh
        position={[0, spandrelHeight + windowHeight / 2, 0.055]}
        material={MATERIALS.darkNavyFrame}
      >
        <boxGeometry args={[0.045, windowHeight, 0.08]} />
      </mesh>
      <mesh
        position={[BAY_WIDTH / 2 - 0.035, spandrelHeight + windowHeight / 2, 0.055]}
        material={MATERIALS.darkNavyFrame}
      >
        <boxGeometry args={[0.07, windowHeight, 0.1]} />
      </mesh>
      <mesh position={[0, roomHeight - 0.035, 0.055]} material={MATERIALS.darkNavyFrame}>
        <boxGeometry args={[BAY_WIDTH, 0.07, 0.1]} />
      </mesh>

      {/* Crisp Large White Room Number Plaque on Dark Spandrel Band */}
      <mesh position={[0, 0.28, 0.085]}>
        <planeGeometry args={[1.65, 0.44]} />
        <meshStandardMaterial
          map={plaqueTex}
          emissive={plaqueEmissive}
          emissiveMap={plaqueTex}
          emissiveIntensity={plaqueEmissiveIntensity}
          roughness={0.25}
        />
      </mesh>

      {/* Subtle Room Status Indicator LED dot next to plaque */}
      <mesh position={[0.98, 0.28, 0.088]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial
          color={room.occupancy === 'Occupied' ? '#38bdf8' : room.occupancy === 'Active' ? '#fbbf24' : '#64748b'}
          emissive={room.occupancy === 'Occupied' ? '#0ea5e9' : room.occupancy === 'Active' ? '#f59e0b' : '#334155'}
          emissiveIntensity={1.5}
        />
      </mesh>
    </group>
  );
};

interface RoomStructuresProps {
  suites: SuiteBmsState[];
  selectedRoomId: number | null;
  hoveredRoomId: number | null;
  selectedFloor: number | null;
  onSelectRoom: (roomId: number) => void;
  onHoverRoom: (roomId: number | null) => void;
}

export const RoomStructures: React.FC<RoomStructuresProps> = ({
  suites,
  selectedRoomId,
  hoveredRoomId,
  selectedFloor,
  onSelectRoom,
  onHoverRoom,
}) => {
  return (
    <group name="room-structures">
      {suites.map((room) => (
        <RoomUnit
          key={room.id}
          room={room}
          isSelected={selectedRoomId === room.id}
          isHovered={hoveredRoomId === room.id}
          isFloorHighlighted={selectedFloor === room.floor}
          dimmedByFloor={selectedFloor !== null && selectedFloor !== room.floor}
          onSelectRoom={onSelectRoom}
          onHoverRoom={onHoverRoom}
        />
      ))}
    </group>
  );
};
