import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  FLOOR_BADGE_ANGLE,
  FLOOR_HEIGHT,
  GROUND_HEIGHT,
  SLAB_THICKNESS,
  WING_INNER_FRONT_ANGLE,
  WING_INNER_REAR_ANGLE,
  createFloorPlateShape,
  getWingPoint,
} from '../scene/constants';
import { MATERIALS, getFloorBadgeTexture } from '../scene/materials';

interface FloorStructureProps {
  floor: number; // 1..5
  isSelected?: boolean;
  isHovered?: boolean;
  hasFloorFilter?: boolean;
  onSelectFloor?: (floor: number) => void;
  onHoverFloor?: (floor: number | null) => void;
}

function buildWingTube(
  side: -1 | 1,
  startAngle: number,
  endAngle: number,
  y: number,
  offset: number,
  radius: number,
  segments = 42
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startAngle + t * (endAngle - startAngle);
    const pt = getWingPoint(side, a, offset);
    pts.push(new THREE.Vector3(pt.x, y, pt.z));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segments, radius, 6, false);
}

function buildWingRibbon(
  side: -1 | 1,
  startAngle: number,
  endAngle: number,
  yBottom: number,
  height: number,
  offset: number,
  segments = 42
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startAngle + t * (endAngle - startAngle);
    const pt = getWingPoint(side, a, offset);
    positions.push(pt.x, yBottom, pt.z);
    positions.push(pt.x, yBottom + height, pt.z);
    uvs.push(t, 0, t, 1);
  }

  for (let i = 0; i < segments; i++) {
    const v0 = i * 2;
    const v1 = v0 + 1;
    const v2 = v0 + 2;
    const v3 = v0 + 3;
    indices.push(v0, v2, v1, v1, v2, v3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const FloorStructure: React.FC<FloorStructureProps> = ({
  floor,
  isSelected = false,
  isHovered = false,
  hasFloorFilter = false,
  onSelectFloor,
  onHoverFloor,
}) => {
  const baseY = GROUND_HEIGHT + (floor - 1) * FLOOR_HEIGHT;
  const slabTopY = baseY + SLAB_THICKNESS;
  const badgeTex = useMemo(() => getFloorBadgeTexture(floor), [floor]);

  const geometries = useMemo(() => {
    const plateShape = createFloorPlateShape(0.58, false);
    const slabGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: SLAB_THICKNESS,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 36,
    });

    const balStart = WING_INNER_FRONT_ANGLE;
    const balEnd = -0.35;

    const leftGoldTrim = buildWingTube(-1, balStart, balEnd, baseY + 0.04, 0.52, 0.028, 42);
    const rightGoldTrim = buildWingTube(1, balStart, balEnd, baseY + 0.04, 0.52, 0.028, 42);

    const leftBlueEdge = buildWingTube(-1, balStart, balEnd, baseY + SLAB_THICKNESS * 0.55, 0.63, 0.045, 42);
    const rightBlueEdge = buildWingTube(1, balStart, balEnd, baseY + SLAB_THICKNESS * 0.55, 0.63, 0.045, 42);

    // Slim architectural glass-balustrade cap positioned cleanly above room number sightline
    const leftRailTop = buildWingTube(-1, balStart, balEnd, slabTopY + 0.5, 0.54, 0.016, 42);
    const rightRailTop = buildWingTube(1, balStart, balEnd, slabTopY + 0.5, 0.54, 0.016, 42);

    const leftBalconyGlass = buildWingRibbon(-1, balStart, balEnd, slabTopY + 0.02, 0.48, 0.54, 42);
    const rightBalconyGlass = buildWingRibbon(1, balStart, balEnd, slabTopY + 0.02, 0.48, 0.54, 42);

    // Dark navy spandrel band carrying the room numbers
    const leftSpandrel = buildWingRibbon(-1, balStart, WING_INNER_REAR_ANGLE, slabTopY, 0.64, 0.02, 44);
    const rightSpandrel = buildWingRibbon(1, balStart, WING_INNER_REAR_ANGLE, slabTopY, 0.64, 0.02, 44);

    // Side & rear curved reflective blue curtain wall glass
    const leftSideGlass = buildWingRibbon(
      -1,
      0.52,
      WING_INNER_REAR_ANGLE,
      slabTopY + 0.64,
      FLOOR_HEIGHT - SLAB_THICKNESS - 0.64,
      -0.02,
      30
    );
    const rightSideGlass = buildWingRibbon(
      1,
      0.86,
      WING_INNER_REAR_ANGLE,
      slabTopY + 0.64,
      FLOOR_HEIGHT - SLAB_THICKNESS - 0.64,
      -0.02,
      34
    );

    return {
      slabGeo,
      leftGoldTrim,
      rightGoldTrim,
      leftBlueEdge,
      rightBlueEdge,
      leftRailTop,
      rightRailTop,
      leftBalconyGlass,
      rightBalconyGlass,
      leftSpandrel,
      rightSpandrel,
      leftSideGlass,
      rightSideGlass,
    };
  }, [baseY, slabTopY]);

  // Balcony stanchions placed STRICTLY at room-bay borders (never crossing room numbers!)
  const stanchions = useMemo(() => {
    const borderAngles = [2.37, 2.07, 1.77, 1.47, 1.17, 0.87, 0.52, 0.15, -0.25];
    const items: { x: number; z: number; rot: number }[] = [];
    for (const side of [-1, 1] as const) {
      for (const a of borderAngles) {
        const pt = getWingPoint(side, a, 0.53);
        items.push({ x: pt.x, z: pt.z, rot: pt.tangentAngle });
      }
    }
    return items;
  }, []);

  const sideMullions = useMemo(() => {
    const items: { x: number; z: number; rot: number }[] = [];
    for (const side of [-1, 1] as const) {
      for (let i = 0; i <= 10; i++) {
        const a = 0.82 + (i / 10) * (WING_INNER_REAR_ANGLE - 0.82);
        const pt = getWingPoint(side, a, 0.02);
        items.push({ x: pt.x, z: pt.z, rot: pt.tangentAngle });
      }
    }
    return items;
  }, []);

  const badgePt = useMemo(() => getWingPoint(-1, FLOOR_BADGE_ANGLE, 0.04), []);
  const glassHeight = FLOOR_HEIGHT - SLAB_THICKNESS;

  const highlightActive = isSelected || isHovered;
  const trimMaterial = useMemo(() => {
    if (!highlightActive) return MATERIALS.goldLed;
    return new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: isSelected ? '#38bdf8' : '#fbbf24',
      emissiveIntensity: isSelected ? 2.4 : 1.9,
    });
  }, [highlightActive, isSelected]);

  const railHighlightMaterial = useMemo(() => {
    if (!isSelected) return MATERIALS.brushedMetal;
    return new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#38bdf8',
      emissiveIntensity: 1.15,
      metalness: 0.75,
      roughness: 0.18,
    });
  }, [isSelected]);

  return (
    <group>
      {/* Pearl-White / Silver Architectural Floor Slab */}
      <mesh
        geometry={geometries.slabGeo}
        position={[0, baseY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        castShadow
        material={MATERIALS.whiteSlabEdge}
      />

      {/* Warm Gold / Selected Architectural Underside Accent Trim */}
      <mesh geometry={geometries.leftGoldTrim} material={trimMaterial} />
      <mesh geometry={geometries.rightGoldTrim} material={trimMaterial} />

      {/* Crisp Electric-Blue Slab Perimeter LED Ribbon (Matches Reference Architecture) */}
      <mesh geometry={geometries.leftBlueEdge} material={MATERIALS.blueSlabEdgeLed} />
      <mesh geometry={geometries.rightBlueEdge} material={MATERIALS.blueSlabEdgeLed} />

      {/* Continuous Clear Glass Balcony Railings */}
      <mesh geometry={geometries.leftBalconyGlass} material={MATERIALS.balconyGlass} />
      <mesh geometry={geometries.rightBalconyGlass} material={MATERIALS.balconyGlass} />
      <mesh geometry={geometries.leftRailTop} material={railHighlightMaterial} />
      <mesh geometry={geometries.rightRailTop} material={railHighlightMaterial} />

      {stanchions.map((s, idx) => (
        <mesh
          key={`st-${idx}`}
          position={[s.x, slabTopY + 0.25, s.z]}
          rotation={[0, s.rot, 0]}
          material={MATERIALS.darkNavyFrame}
        >
          <boxGeometry args={[0.04, 0.5, 0.04]} />
        </mesh>
      ))}

      {/* Dark Navy Spandrel Band */}
      <mesh geometry={geometries.leftSpandrel} material={MATERIALS.darkNavyFrame} />
      <mesh geometry={geometries.rightSpandrel} material={MATERIALS.darkNavyFrame} />

      {/* Side & Rear Curved Glass Curtain Walls */}
      <mesh geometry={geometries.leftSideGlass} material={MATERIALS.blueGlass} />
      <mesh geometry={geometries.rightSideGlass} material={MATERIALS.blueGlass} />

      {sideMullions.map((m, idx) => (
        <mesh
          key={`sm-${idx}`}
          position={[m.x, slabTopY + glassHeight / 2, m.z]}
          rotation={[0, m.rot, 0]}
          material={MATERIALS.darkNavyFrame}
        >
          <boxGeometry args={[0.08, glassHeight, 0.12]} />
        </mesh>
      ))}

      {/* Rear Central Curtain Wall */}
      <mesh position={[0, slabTopY + glassHeight / 2, -11.35]} material={MATERIALS.blueGlass}>
        <boxGeometry args={[9.6, glassHeight, 0.14]} />
      </mesh>
      {[-3.2, 0, 3.2].map((rx, idx) => (
        <mesh
          key={`rm-${idx}`}
          position={[rx, slabTopY + glassHeight / 2, -11.38]}
          material={MATERIALS.darkNavyFrame}
        >
          <boxGeometry args={[0.14, glassHeight, 0.22]} />
        </mesh>
      ))}

      {/* Left Wing Prominent Floor Indicator (1F - 5F) — Interactive */}
      <group
        position={[badgePt.x, slabTopY + glassHeight * 0.52, badgePt.z]}
        rotation={[0, badgePt.tangentAngle, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectFloor?.(floor);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverFloor?.(floor);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHoverFloor?.(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0, -0.04]}>
          <boxGeometry args={[3.1, glassHeight - 0.04, 0.08]} />
          <meshStandardMaterial
            color={isSelected ? '#2563eb' : '#165299'}
            emissive={isSelected ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected ? 0.55 : 0}
            metalness={0.35}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[3.0, glassHeight * 0.92]} />
          <meshStandardMaterial
            map={badgeTex}
            emissive="#ffffff"
            emissiveMap={badgeTex}
            emissiveIntensity={isSelected ? 0.95 : isHovered ? 0.72 : hasFloorFilter ? 0.25 : 0.42}
            roughness={0.18}
          />
        </mesh>
      </group>
    </group>
  );
};
