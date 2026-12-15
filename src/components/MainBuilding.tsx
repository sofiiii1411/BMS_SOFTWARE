import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  GROUND_HEIGHT,
  ROOF_Y,
  SLAB_THICKNESS,
  WING_INNER_FRONT_ANGLE,
  createFloorPlateShape,
  getWingPoint,
} from '../scene/constants';
import {
  MATERIALS,
  getLeafClusterTexture,
  getSentinelBannerTexture,
} from '../scene/materials';
import { FloorStructure } from './FloorStructure';
import { RoomStructures } from './RoomStructures';
import { CentralEscalator } from './CentralEscalator';
import { ElevatorStructure } from './ElevatorStructure';
import type { EscalatorMode, SuiteBmsState } from '../data/bmsData';

const FLOORS = [1, 2, 3, 4, 5];

interface MainBuildingProps {
  suites: SuiteBmsState[];
  selectedFloor: number | null;
  hoveredFloor: number | null;
  selectedRoomId: number | null;
  hoveredRoomId: number | null;
  escalatorMode: EscalatorMode;
  onSelectFloor: (floor: number) => void;
  onHoverFloor: (floor: number | null) => void;
  onSelectRoom: (roomId: number) => void;
  onHoverRoom: (roomId: number | null) => void;
  onElevatorUpdate?: (leftFloor: number, rightFloor: number) => void;
}

function buildRoofTrimTube(y: number, radius: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];

  for (let i = 0; i <= 32; i++) {
    const a = -0.35 + (i / 32) * (WING_INNER_FRONT_ANGLE - -0.35);
    const pt = getWingPoint(-1, a, 0.85);
    pts.push(new THREE.Vector3(pt.x, y, pt.z));
  }
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(a) * 6.0, y + 0.45, 0.3 + Math.sin(a) * 5.2));
  }
  for (let i = 0; i <= 32; i++) {
    const a = WING_INNER_FRONT_ANGLE + (i / 32) * (-0.35 - WING_INNER_FRONT_ANGLE);
    const pt = getWingPoint(1, a, 0.85);
    pts.push(new THREE.Vector3(pt.x, y, pt.z));
  }

  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 104, radius, 8, false);
}

export const MainBuilding: React.FC<MainBuildingProps> = ({
  suites,
  selectedFloor,
  hoveredFloor,
  selectedRoomId,
  hoveredRoomId,
  escalatorMode,
  onSelectFloor,
  onHoverFloor,
  onSelectRoom,
  onHoverRoom,
  onElevatorUpdate,
}) => {
  const canopyBannerTex = useMemo(() => getSentinelBannerTexture('canopy'), []);
  const leafTex = useMemo(() => getLeafClusterTexture('deep'), []);

  const { roofGeo, roofBlueRimGeo, roofWhiteTrimGeo } = useMemo(() => {
    const shape = createFloorPlateShape(0.84, true);
    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.52,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 40,
    });
    return {
      roofGeo: extrude,
      roofBlueRimGeo: buildRoofTrimTube(ROOF_Y + 0.56, 0.095),
      roofWhiteTrimGeo: buildRoofTrimTube(ROOF_Y + 0.14, 0.06),
    };
  }, []);

  const centralColumns = useMemo(
    () => [
      { x: -4.85, z: 1.65, r: 0.58 },
      { x: -3.15, z: 2.35, r: 0.56 },
      { x: 3.15, z: 2.35, r: 0.56 },
      { x: 4.85, z: 1.65, r: 0.58 },
    ],
    []
  );

  const columnTerracePlants = useMemo(() => {
    const items: { x: number; y: number; z: number }[] = [];
    for (const f of [2, 3, 4, 5]) {
      const y = GROUND_HEIGHT + (f - 1) * FLOOR_HEIGHT + SLAB_THICKNESS;
      items.push({ x: -4.02, y, z: 2.0 });
      items.push({ x: 4.02, y, z: 2.0 });
    }
    return items;
  }, []);

  return (
    <group name="main-building">
      {/* 5 Upper Floors + Curved Balconies + 1F..5F Badges */}
      {FLOORS.map((floor) => (
        <FloorStructure
          key={floor}
          floor={floor}
          isSelected={selectedFloor === floor}
          isHovered={hoveredFloor === floor}
          hasFloorFilter={selectedFloor !== null}
          onSelectFloor={onSelectFloor}
          onHoverFloor={onHoverFloor}
        />
      ))}

      {/* All 50 Numbered 3D Room Bays (101-510) */}
      <RoomStructures
        suites={suites}
        selectedRoomId={selectedRoomId}
        hoveredRoomId={hoveredRoomId}
        selectedFloor={selectedFloor}
        onSelectRoom={onSelectRoom}
        onHoverRoom={onHoverRoom}
      />

      {/* Central Inclined Escalator */}
      <CentralEscalator mode={escalatorMode} />

      {/* Central Panoramic Glass Elevators */}
      <ElevatorStructure onElevatorUpdate={onElevatorUpdate} />

      {/* 4 Tall Polished Metallic Cobalt-Blue Cylindrical Columns */}
      {centralColumns.map((col, idx) => (
        <group key={`ccol-${idx}`} position={[col.x, 0, col.z]}>
          <mesh position={[0, ROOF_Y / 2, 0]} material={MATERIALS.blueColumn} castShadow receiveShadow>
            <cylinderGeometry args={[col.r, col.r * 1.03, ROOF_Y + 0.2, 32]} />
          </mesh>
          <mesh position={[0, ROOF_Y / 2, col.r + 0.015]} material={MATERIALS.blueSlabEdgeLed}>
            <boxGeometry args={[0.08, ROOF_Y - 0.8, 0.04]} />
          </mesh>
          {[1, 2, 3, 4, 5].map((f) => {
            const fy = GROUND_HEIGHT + (f - 1) * FLOOR_HEIGHT + 0.18;
            return (
              <mesh key={`ring-${f}`} position={[0, fy, 0]} material={MATERIALS.darkNavyFrame}>
                <cylinderGeometry args={[col.r + 0.05, col.r + 0.05, 0.2, 28]} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* Lush Potted Cypress Plants Between Column Pairs (2F..5F) */}
      {columnTerracePlants.map((p, idx) => (
        <group key={`cplant-${idx}`} position={[p.x, p.y, p.z]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.22, 0.48, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
          </mesh>
          {[0, Math.PI / 3, (2 * Math.PI) / 3].map((rot, ci) => (
            <mesh key={ci} position={[0, 0.92, 0]} rotation={[0, rot, 0]}>
              <planeGeometry args={[0.92, 1.35]} />
              <meshStandardMaterial
                map={leafTex}
                alphaTest={0.42}
                side={THREE.DoubleSide}
                roughness={0.75}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Unified Curved Roof Slab & Crisp Architectural Royal-Blue / White Rim */}
      <mesh
        geometry={roofGeo}
        position={[0, ROOF_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
        material={MATERIALS.whiteSlabEdge}
      />
      <mesh geometry={roofWhiteTrimGeo} material={MATERIALS.whiteSlabEdge} />
      <mesh geometry={roofBlueRimGeo} material={MATERIALS.royalBlueTrim} />

      {/* Iconic Golden Illuminated Circular Ceiling Dome Feature Above Central Atrium */}
      <group position={[0, ROOF_Y + 0.35, 1.45]} rotation={[0.15, 0, 0]}>
        {/* Outer Arched Roof Cap */}
        <mesh position={[0, 0.48, 0]} castShadow>
          <cylinderGeometry args={[5.5, 5.85, 0.6, 56]} />
          <meshStandardMaterial color="#e8eff7" metalness={0.28} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} material={MATERIALS.royalBlueTrim}>
          <torusGeometry args={[5.55, 0.09, 12, 64]} />
        </mesh>

        {/* Warm Creamy-Gold Recessed Ceiling Dome Surface */}
        <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.95, 56]} />
          <meshStandardMaterial
            color="#f5dfad"
            emissive="#eab308"
            emissiveIntensity={0.42}
            roughness={0.28}
          />
        </mesh>

        {/* Crisp Luminous White-Gold Circular Halo Ring */}
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.25, 0.14, 16, 64]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#fef08a"
            emissiveIntensity={1.75}
          />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={MATERIALS.goldLed}>
          <torusGeometry args={[2.55, 0.055, 12, 56]} />
        </mesh>
      </group>

      {/* ==================== GROUND FLOOR GRAND ENTRANCE & LUMINOUS RECEPTION LOBBY ==================== */}
      <group name="main-entrance-and-lobby">
        {/* Polished Travertine Marble Lobby Floor */}
        <mesh position={[0, 0.06, -0.8]} receiveShadow>
          <boxGeometry args={[12.8, 0.12, 10.6]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.14} metalness={0.12} />
        </mesh>

        {/* Lobby Interior Side Walls */}
        <mesh position={[-6.2, GROUND_HEIGHT / 2, -1.2]} material={MATERIALS.darkNavyFrame}>
          <boxGeometry args={[0.25, GROUND_HEIGHT, 9.6]} />
        </mesh>
        <mesh position={[6.2, GROUND_HEIGHT / 2, -1.2]} material={MATERIALS.darkNavyFrame}>
          <boxGeometry args={[0.25, GROUND_HEIGHT, 9.6]} />
        </mesh>

        {/* Bright Warm-White Coffered Lobby Ceiling */}
        <mesh position={[0, GROUND_HEIGHT - 0.1, -0.8]} material={MATERIALS.warmInteriorLight}>
          <boxGeometry args={[12.0, 0.14, 9.4]} />
        </mesh>

        {/* Front Glass Curtain Wall & Wide Double Entrance Doors */}
        <mesh position={[0, 2.2, 2.0]} material={MATERIALS.roomGlass}>
          <boxGeometry args={[12.0, 4.3, 0.08]} />
        </mesh>
        {[-4.2, -2.0, 0, 2.0, 4.2].map((dx, i) => (
          <mesh key={`dm-${i}`} position={[dx, 2.2, 2.04]} material={MATERIALS.darkNavyFrame}>
            <boxGeometry args={[0.09, 4.35, 0.14]} />
          </mesh>
        ))}
        <mesh position={[0, 3.15, 2.04]} material={MATERIALS.darkNavyFrame}>
          <boxGeometry args={[12.1, 0.1, 0.14]} />
        </mesh>

        {/* Sleek Curved Reception Counter & Bright Lit Atrium Back Wall */}
        <mesh position={[0, 0.56, -1.4]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 1.08, 0.92]} />
          <meshStandardMaterial color="#1e293b" roughness={0.28} metalness={0.45} />
        </mesh>
        <mesh position={[0, 1.12, -1.4]} material={MATERIALS.goldLed}>
          <boxGeometry args={[4.85, 0.04, 0.96]} />
        </mesh>
        {/* Bright Backlit Glass Lobby Partition */}
        <mesh position={[0, 2.25, -4.4]} material={MATERIALS.warmInteriorLight}>
          <boxGeometry args={[8.5, 4.2, 0.16]} />
        </mesh>

        {/* Grand Wide Curved Black & Gold Entrance Canopy (Porte-Cochère) */}
        <group position={[0, 4.08, 0.8]}>
          {/* Main Glossy Charcoal-Navy Canopy Body */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry
              args={[7.55, 7.55, 1.14, 56, 1, false, -Math.PI * 0.44, Math.PI * 0.88]}
            />
            <meshStandardMaterial color="#0b1320" metalness={0.78} roughness={0.22} />
          </mesh>

          {/* Bright Warm-Golden Illuminated Underside Soffit Ceiling */}
          <mesh position={[0, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[7.35, 48, -Math.PI * 0.06, Math.PI * 1.12]} />
            <meshStandardMaterial
              color="#fff4d4"
              emissive="#fbbf24"
              emissiveIntensity={0.82}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Crisp Large SENTINEL AI-X Front Fascia Signage */}
          <mesh position={[0, 0.02, 0.03]}>
            <cylinderGeometry
              args={[7.58, 7.58, 0.98, 56, 1, true, -Math.PI * 0.34, Math.PI * 0.68]}
            />
            <meshStandardMaterial
              map={canopyBannerTex}
              emissive="#ffffff"
              emissiveMap={canopyBannerTex}
              emissiveIntensity={0.95}
              roughness={0.22}
              metalness={0.25}
            />
          </mesh>

          {/* Champagne-Gold Top & Bottom Architectural Canopy Trim Rings */}
          <mesh position={[0, 0.58, 0]} material={MATERIALS.goldLed}>
            <cylinderGeometry
              args={[7.62, 7.62, 0.065, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]}
            />
          </mesh>
          <mesh position={[0, -0.54, 0]} material={MATERIALS.goldLed}>
            <cylinderGeometry
              args={[7.6, 7.6, 0.065, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]}
            />
          </mesh>
        </group>

        {/* Prominent Blue Metallic Entrance Columns Supporting the Canopy */}
        {[
          { x: -5.4, z: 4.85, r: 0.42 },
          { x: -2.85, z: 6.95, r: 0.42 },
          { x: 2.85, z: 6.95, r: 0.42 },
          { x: 5.4, z: 4.85, r: 0.42 },
        ].map((c, idx) => (
          <group key={`pcol-${idx}`} position={[c.x, 0, c.z]}>
            <mesh position={[0, 1.85, 0]} material={MATERIALS.blueColumn} castShadow receiveShadow>
              <cylinderGeometry args={[c.r, c.r * 1.05, 3.7, 28]} />
            </mesh>
            <mesh position={[0, 3.62, 0]} material={MATERIALS.goldLed}>
              <cylinderGeometry args={[c.r + 0.05, c.r + 0.05, 0.12, 28]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={MATERIALS.darkNavyFrame}>
              <cylinderGeometry args={[c.r + 0.12, c.r + 0.16, 0.4, 28]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
