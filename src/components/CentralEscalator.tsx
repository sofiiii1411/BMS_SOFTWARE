import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_HEIGHT, GROUND_HEIGHT } from '../scene/constants';
import { MATERIALS, getSentinelMedallionTexture } from '../scene/materials';
import type { EscalatorMode } from '../data/bmsData';

const START_Y = GROUND_HEIGHT + 0.15; // 4.75m
const START_Z = 4.3;
const END_Y = GROUND_HEIGHT + 4 * FLOOR_HEIGHT + 0.35; // 17.75m (5F landing)
const END_Z = -3.6;

const STEP_COUNT = 26;

interface CentralEscalatorProps {
  mode?: EscalatorMode;
}

export const CentralEscalator: React.FC<CentralEscalatorProps> = ({ mode = 'normal' }) => {
  const leftStepsRef = useRef<THREE.Group>(null);
  const rightStepsRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);
  const medallionTex = useMemo(() => getSentinelMedallionTexture(), []);

  const { length, pitchAngle, midY, midZ } = useMemo(() => {
    const dy = END_Y - START_Y;
    const dz = START_Z - END_Z;
    const len = Math.hypot(dy, dz);
    const angle = Math.atan2(dy, dz);
    return {
      length: len,
      pitchAngle: angle,
      midY: (START_Y + END_Y) / 2,
      midZ: (START_Z + END_Z) / 2,
    };
  }, []);

  useFrame((_, delta) => {
    const speed = mode === 'paused' ? 0 : mode === 'eco' ? 0.11 : 0.22;
    phaseRef.current += Math.min(delta, 0.05) * speed;
    const t = phaseRef.current;

    const updateLane = (group: THREE.Group | null, dir: 1 | -1) => {
      if (!group) return;
      const children = group.children;
      for (let i = 0; i < children.length; i++) {
        const raw = i / children.length + dir * t;
        const frac = ((raw % 1) + 1) % 1;
        children[i].position.set(
          0,
          THREE.MathUtils.lerp(START_Y, END_Y, frac),
          THREE.MathUtils.lerp(START_Z, END_Z, frac)
        );
      }
    };

    updateLane(leftStepsRef.current, 1);
    updateLane(rightStepsRef.current, -1);
  });

  const stepIndices = useMemo(() => Array.from({ length: STEP_COUNT }, (_, i) => i), []);

  return (
    <group name="central-escalator">
      {/* Main Wide Inclined Escalator Truss */}
      <group position={[0, midY, midZ]} rotation={[pitchAngle, 0, 0]}>
        {/* Structural Underbelly Truss */}
        <mesh position={[0, -0.34, 0]} material={MATERIALS.darkNavyFrame} castShadow>
          <boxGeometry args={[4.45, 0.48, length + 0.6]} />
        </mesh>

        {/* Central Brushed Steel Spine Divider */}
        <mesh position={[0, 0.22, 0]} material={MATERIALS.brushedMetal}>
          <boxGeometry args={[0.32, 0.72, length + 0.4]} />
        </mesh>

        {/* Outer Stainless Steel Skirtings */}
        <mesh position={[-2.14, 0.14, 0]} material={MATERIALS.brushedMetal}>
          <boxGeometry args={[0.16, 0.66, length + 0.4]} />
        </mesh>
        <mesh position={[2.14, 0.14, 0]} material={MATERIALS.brushedMetal}>
          <boxGeometry args={[0.16, 0.66, length + 0.4]} />
        </mesh>

        {/* Warm Gold Step-Edge Architectural Strip Lights */}
        {[-1.98, -0.24, 0.24, 1.98].map((lx, i) => (
          <mesh key={`led-${i}`} position={[lx, 0.1, 0]} material={MATERIALS.goldLed}>
            <boxGeometry args={[0.06, 0.06, length + 0.2]} />
          </mesh>
        ))}

        {/* Clear Glass Balustrades */}
        {[-2.12, -0.14, 0.14, 2.12].map((gx, i) => (
          <mesh key={`bal-${i}`} position={[gx, 0.76, 0]} material={MATERIALS.balconyGlass}>
            <boxGeometry args={[0.04, 0.9, length + 0.2]} />
          </mesh>
        ))}

        {/* Sleek Black Handrails with Warm Gold Underside Glow */}
        {[-2.12, -0.14, 0.14, 2.12].map((hx, i) => (
          <group key={`hr-${i}`} position={[hx, 1.24, 0]}>
            <mesh>
              <boxGeometry args={[0.12, 0.09, length + 0.35]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.45} />
            </mesh>
            <mesh position={[0, -0.05, 0]} material={MATERIALS.goldLed}>
              <boxGeometry args={[0.06, 0.025, length + 0.25]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Left Escalator Moving Steps (Upward) */}
      <group ref={leftStepsRef} position={[-1.1, 0, 0]}>
        {stepIndices.map((idx) => (
          <group key={`ls-${idx}`}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.56, 0.2, 0.44]} />
              <meshStandardMaterial color="#273244" metalness={0.68} roughness={0.32} />
            </mesh>
            {/* Warm illuminated step riser edge */}
            <mesh position={[0, 0.08, 0.21]} material={MATERIALS.goldLed}>
              <boxGeometry args={[1.48, 0.035, 0.03]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Right Escalator Moving Steps (Downward) */}
      <group ref={rightStepsRef} position={[1.1, 0, 0]}>
        {stepIndices.map((idx) => (
          <group key={`rs-${idx}`}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.56, 0.2, 0.44]} />
              <meshStandardMaterial color="#273244" metalness={0.68} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.08, 0.21]} material={MATERIALS.goldLed}>
              <boxGeometry args={[1.48, 0.035, 0.03]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Top 5F Escalator Landing Platform */}
      <mesh position={[0, END_Y - 0.16, END_Z - 1.1]} material={MATERIALS.whiteSlabEdge} receiveShadow>
        <boxGeometry args={[4.8, 0.32, 2.2]} />
      </mesh>

      {/* Bottom 1F Escalator Landing Platform */}
      <mesh position={[0, START_Y - 0.18, START_Z + 0.6]} material={MATERIALS.darkNavyFrame} receiveShadow>
        <boxGeometry args={[4.8, 0.34, 1.6]} />
      </mesh>

      {/* Golden SENTINEL AI-X Medallion Mounted on Central Escalator Spine */}
      <group position={[0, 10.6, 1.32]}>
        <mesh position={[0, 0, -0.08]} material={MATERIALS.darkNavyFrame}>
          <boxGeometry args={[0.25, 0.4, 0.2]} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <circleGeometry args={[1.22, 40]} />
          <meshStandardMaterial
            map={medallionTex}
            transparent
            alphaTest={0.08}
            emissive="#fbbf24"
            emissiveMap={medallionTex}
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
};
