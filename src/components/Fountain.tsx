import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MATERIALS,
  getHedgeTexture,
  getLeafClusterTexture,
  getMarbleWallTexture,
  getSentinelBannerTexture,
} from '../scene/materials';

const JET_XS = [-2.85, -1.9, -0.95, 0, 0.95, 1.9, 2.85];

interface FountainProps {
  active?: boolean;
}

export const Fountain: React.FC<FountainProps> = ({ active = true }) => {
  const jetsRef = useRef<THREE.Group>(null);
  const spraysRef = useRef<THREE.Group>(null);
  const waterRef = useRef<THREE.Mesh>(null);
  const jetStrengthRef = useRef(active ? 1 : 0.06);

  const marbleTex = useMemo(() => getMarbleWallTexture(), []);
  const bannerTex = useMemo(() => getSentinelBannerTexture('fountain'), []);
  const hedgeTex = useMemo(() => getHedgeTexture(), []);
  const leafTex = useMemo(() => getLeafClusterTexture('bright'), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const alpha = 1 - Math.exp(-4.0 * Math.min(delta, 0.05));
    jetStrengthRef.current = THREE.MathUtils.lerp(jetStrengthRef.current, active ? 1 : 0.04, alpha);
    const s = jetStrengthRef.current;

    if (jetsRef.current) {
      jetsRef.current.children.forEach((child, idx) => {
        const wave = 0.88 + 0.14 * Math.sin(t * 4.5 + idx * 0.9);
        const baseScale = idx === 3 ? 1.12 : 1.0;
        child.scale.set(1, Math.max(0.03, wave * baseScale * s), 1);
        child.visible = s > 0.06;
      });
    }
    if (spraysRef.current) {
      spraysRef.current.children.forEach((child, idx) => {
        const wave = 0.86 + 0.16 * Math.cos(t * 5.2 + idx * 1.1);
        child.scale.set(
          1 + 0.08 * Math.sin(t * 6 + idx),
          Math.max(0.03, wave * s),
          1 + 0.08 * Math.cos(t * 6 + idx)
        );
        child.visible = s > 0.08;
      });
    }
    if (waterRef.current) {
      const mat = waterRef.current.material as THREE.MeshPhysicalMaterial;
      mat.emissiveIntensity = (active ? 0.55 + 0.1 * Math.sin(t * 2.5) : 0.15);
    }
  });

  const frontTufts = useMemo(() => Array.from({ length: 8 }, (_, i) => -3.85 + i * 1.1), []);

  return (
    <group name="central-fountain" position={[0, 0, 13.4]}>
      {/* Raised Clean Architectural Stone Curb Planter Island */}
      <mesh position={[0, 0.11, 0]} receiveShadow castShadow>
        <boxGeometry args={[10.4, 0.22, 4.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.42} />
      </mesh>
      {/* Subtle Warm Uplight Rim Under Curb */}
      <mesh position={[0, 0.22, 0]} material={MATERIALS.goldLed}>
        <boxGeometry args={[9.9, 0.03, 3.9]} />
      </mesh>

      {/* Realistic Dense Textured Boxwood Hedge Surround (Front, Back, Sides) */}
      <mesh position={[0, 0.48, 1.85]} castShadow receiveShadow>
        <boxGeometry args={[9.8, 0.54, 0.68]} />
        <meshStandardMaterial map={hedgeTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.48, -1.85]} castShadow receiveShadow>
        <boxGeometry args={[9.8, 0.54, 0.68]} />
        <meshStandardMaterial map={hedgeTex} roughness={0.86} />
      </mesh>
      <mesh position={[-4.56, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.54, 3.05]} />
        <meshStandardMaterial map={hedgeTex} roughness={0.86} />
      </mesh>
      <mesh position={[4.56, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.54, 3.05]} />
        <meshStandardMaterial map={hedgeTex} roughness={0.86} />
      </mesh>

      {/* Organic Leaf-Cluster Fringe Along Top of Fountain Hedge */}
      {frontTufts.map((tx, i) => (
        <mesh key={`ft-${i}`} position={[tx, 0.78, 1.86]} rotation={[0, i * 0.65, 0]}>
          <planeGeometry args={[1.15, 0.58]} />
          <meshStandardMaterial
            map={leafTex}
            alphaTest={0.42}
            side={THREE.DoubleSide}
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* Main Dark Veined Marble Fountain Monument */}
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 1.44, 2.9]} />
        <meshStandardMaterial map={marbleTex} roughness={0.2} metalness={0.22} />
      </mesh>

      {/* Warm Gold Base Trim */}
      <mesh position={[0, 0.2, 0]} material={MATERIALS.goldLed}>
        <boxGeometry args={[8.28, 0.05, 2.98]} />
      </mesh>

      {/* Polished Brushed Metal Top Basin Coping */}
      <mesh position={[0, 1.62, 0]} material={MATERIALS.brushedMetal} castShadow>
        <boxGeometry args={[8.4, 0.1, 3.1]} />
      </mesh>

      {/* Front Illuminated SENTINEL AI-X Signage */}
      <mesh position={[0, 0.9, 1.47]}>
        <planeGeometry args={[7.2, 1.18]} />
        <meshStandardMaterial
          map={bannerTex}
          emissive="#ffffff"
          emissiveMap={bannerTex}
          emissiveIntensity={0.88}
          roughness={0.2}
        />
      </mesh>

      {/* Glossy Reflective Cyan-Blue Water Surface */}
      <mesh ref={waterRef} position={[0, 1.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.8, 2.55]} />
        <meshPhysicalMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.55}
          roughness={0.05}
          metalness={0.25}
          clearcoat={1}
          reflectivity={0.96}
        />
      </mesh>

      {/* 7 Illuminated Nozzle Bases */}
      {JET_XS.map((jx, idx) => (
        <mesh key={`noz-${idx}`} position={[jx, 1.68, 0]} material={MATERIALS.cyanAccent}>
          <cylinderGeometry args={[0.12, 0.16, 0.1, 14]} />
        </mesh>
      ))}

      {/* 7 Animated Vertical Water Jet Cores */}
      <group ref={jetsRef} position={[0, 1.72, 0]}>
        {JET_XS.map((jx, idx) => (
          <mesh key={`jet-${idx}`} position={[jx, 0.9, 0]}>
            <cylinderGeometry args={[0.035, 0.1, 1.8, 12]} />
            <meshStandardMaterial
              color="#f0f9ff"
              emissive="#7dd3fc"
              emissiveIntensity={0.95}
              transparent
              opacity={0.86}
            />
          </mesh>
        ))}
      </group>

      {/* 7 Animated Translucent Mist Plumes */}
      <group ref={spraysRef} position={[0, 1.72, 0]}>
        {JET_XS.map((jx, idx) => (
          <mesh key={`spray-${idx}`} position={[jx, 1.0, 0]}>
            <coneGeometry args={[0.3, 2.0, 14, 1, true]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#38bdf8"
              emissiveIntensity={0.5}
              transparent
              opacity={0.34}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};
