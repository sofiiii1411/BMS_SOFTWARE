import React, { useMemo } from 'react';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import {
  MATERIALS,
  getBarkTexture,
  getHazardCurbTexture,
  getHedgeTexture,
  getLeafClusterTexture,
  getPlazaTileTexture,
  getRoadTexture,
  getSkylineFacadeTexture,
} from '../scene/materials';

/** Organic multi-card botanical leaf cluster (no primitive spheres) */
const FoliageCluster: React.FC<{
  position: [number, number, number];
  size: number;
  texture: THREE.CanvasTexture;
  seedOffset?: number;
}> = ({ position, size, texture, seedOffset = 0 }) => {
  const angles = [0, 0.78, 1.57, 2.35];
  return (
    <group position={position}>
      {angles.map((rot, i) => (
        <mesh
          key={i}
          rotation={[(i % 2 === 0 ? 0.18 : -0.16), rot + seedOffset, (i % 3) * 0.12]}
          castShadow
        >
          <planeGeometry args={[size, size]} />
          <meshStandardMaterial
            map={texture}
            alphaTest={0.42}
            side={THREE.DoubleSide}
            roughness={0.78}
          />
        </mesh>
      ))}
      {/* Horizontal canopy leaf layer for overhead/aerial views */}
      <mesh rotation={[-Math.PI / 2 + 0.15, seedOffset, 0]} castShadow>
        <planeGeometry args={[size * 0.95, size * 0.95]} />
        <meshStandardMaterial
          map={texture}
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.78}
        />
      </mesh>
    </group>
  );
};

/** Realistic architectural deciduous tree with branched trunk & layered leaf cards */
const RealisticTree: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => {
  const barkTex = useMemo(() => getBarkTexture(), []);
  const brightLeaves = useMemo(() => getLeafClusterTexture('bright'), []);
  const deepLeaves = useMemo(() => getLeafClusterTexture('deep'), []);

  return (
    <group position={position} scale={scale}>
      {/* Main Tapered Bark Trunk */}
      <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.36, 5.2, 10]} />
        <meshStandardMaterial map={barkTex} roughness={0.9} />
      </mesh>
      {/* Secondary Branches */}
      <mesh position={[-0.75, 4.4, 0.35]} rotation={[0.2, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.08, 0.15, 2.2, 8]} />
        <meshStandardMaterial map={barkTex} roughness={0.9} />
      </mesh>
      <mesh position={[0.78, 4.5, -0.3]} rotation={[-0.18, 0, -0.52]} castShadow>
        <cylinderGeometry args={[0.08, 0.15, 2.2, 8]} />
        <meshStandardMaterial map={barkTex} roughness={0.9} />
      </mesh>

      {/* Rich Layered Botanical Leaf Clusters */}
      <FoliageCluster position={[0, 6.2, 0]} size={4.8} texture={brightLeaves} seedOffset={0.2} />
      <FoliageCluster position={[-1.4, 5.1, 0.8]} size={3.8} texture={deepLeaves} seedOffset={1.1} />
      <FoliageCluster position={[1.45, 5.3, -0.5]} size={3.9} texture={brightLeaves} seedOffset={2.0} />
      <FoliageCluster position={[0.2, 5.4, 1.3]} size={3.6} texture={brightLeaves} seedOffset={0.7} />
      <FoliageCluster position={[-0.6, 5.6, -1.2]} size={3.7} texture={deepLeaves} seedOffset={2.8} />
      <FoliageCluster position={[0.5, 7.1, 0.2]} size={3.4} texture={brightLeaves} seedOffset={1.6} />
    </group>
  );
};

/** Manicured botanical topiary tree (dense textured foliage, non-cartoon) */
const BotanicalTopiary: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => {
  const barkTex = useMemo(() => getBarkTexture(), []);
  const brightLeaves = useMemo(() => getLeafClusterTexture('bright'), []);
  const deepLeaves = useMemo(() => getLeafClusterTexture('deep'), []);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.11, 1.44, 10]} />
        <meshStandardMaterial map={barkTex} roughness={0.88} />
      </mesh>
      <FoliageCluster position={[0, 1.72, 0]} size={1.95} texture={deepLeaves} seedOffset={0.4} />
      <FoliageCluster position={[0, 1.95, 0]} size={1.7} texture={brightLeaves} seedOffset={1.3} />
    </group>
  );
};

/** Dense textured boxwood shrub border with warm landscape uplights */
const BotanicalHedgeStrip: React.FC<{
  position: [number, number, number];
  length: number;
  depth?: number;
  height?: number;
}> = ({ position, length, depth = 0.9, height = 0.65 }) => {
  const hedgeTex = useMemo(() => getHedgeTexture(), []);
  const leafTex = useMemo(() => getLeafClusterTexture('bright'), []);
  const tuftCount = Math.max(3, Math.floor(length / 1.3));

  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, height, depth]} />
        <meshStandardMaterial map={hedgeTex} roughness={0.88} />
      </mesh>
      {/* Organic Leafy Top Edge Cards */}
      {Array.from({ length: tuftCount }).map((_, i) => {
        const x = -length / 2 + ((i + 0.5) / tuftCount) * length;
        return (
          <mesh key={i} position={[x, height + 0.08, 0]} rotation={[0, i * 0.7, 0]}>
            <planeGeometry args={[1.15, 0.68]} />
            <meshStandardMaterial
              map={leafTex}
              alphaTest={0.42}
              side={THREE.DoubleSide}
              roughness={0.8}
            />
          </mesh>
        );
      })}
    </group>
  );
};

const StreetLightPole: React.FC<{
  position: [number, number, number];
  dir: 1 | -1;
}> = ({ position, dir }) => (
  <group position={position}>
    <mesh position={[0, 4.9, 0]} castShadow>
      <boxGeometry args={[0.24, 9.8, 0.24]} />
      <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.28} />
    </mesh>
    <mesh position={[dir * 1.15, 9.68, 0]} castShadow>
      <boxGeometry args={[2.3, 0.2, 0.24]} />
      <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.28} />
    </mesh>
    <mesh position={[dir * 1.9, 9.55, 0]}>
      <boxGeometry args={[1.05, 0.14, 0.46]} />
      <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.25} />
    </mesh>
    <mesh position={[dir * 1.9, 9.46, 0]} material={MATERIALS.warmInteriorLight}>
      <boxGeometry args={[0.88, 0.05, 0.34]} />
    </mesh>
  </group>
);

export const Landscaping: React.FC = () => {
  const roadTex = useMemo(() => getRoadTexture(), []);
  const curbTex = useMemo(() => getHazardCurbTexture(), []);
  const plazaTex = useMemo(() => getPlazaTileTexture(), []);
  const hedgeTex = useMemo(() => getHedgeTexture(), []);
  const skylineTex = useMemo(() => getSkylineFacadeTexture(), []);

  const trees = useMemo(
    () => [
      { pos: [-23.5, 0, 12.0] as [number, number, number], s: 1.6 },
      { pos: [-26.5, 0, 4.0] as [number, number, number], s: 1.85 },
      { pos: [-29.5, 0, -2.5] as [number, number, number], s: 1.9 },
      { pos: [-25.5, 0, -6.5] as [number, number, number], s: 1.75 },
      { pos: [-32.0, 0, -12.0] as [number, number, number], s: 2.05 },
      { pos: [-20.5, 0, -16.5] as [number, number, number], s: 1.75 },
      { pos: [-14.0, 0, -18.5] as [number, number, number], s: 1.6 },
      { pos: [23.5, 0, 12.0] as [number, number, number], s: 1.6 },
      { pos: [26.5, 0, 4.0] as [number, number, number], s: 1.85 },
      { pos: [29.5, 0, -2.5] as [number, number, number], s: 1.9 },
      { pos: [25.5, 0, -6.5] as [number, number, number], s: 1.75 },
      { pos: [32.0, 0, -12.0] as [number, number, number], s: 2.05 },
      { pos: [20.5, 0, -16.5] as [number, number, number], s: 1.75 },
      { pos: [14.0, 0, -18.5] as [number, number, number], s: 1.6 },
    ],
    []
  );

  // Stepped architectural glass skyline towers in the background (matches IMAGE 1)
  const skylineTowers = useMemo(
    () => [
      { pos: [-26.5, 13.5, -28] as [number, number, number], size: [5.4, 27, 5.4] as [number, number, number] },
      { pos: [-21.5, 9.5, -34] as [number, number, number], size: [4.6, 19, 4.6] as [number, number, number] },
      { pos: [26.5, 13.0, -29] as [number, number, number], size: [5.4, 26, 5.4] as [number, number, number] },
      { pos: [21.5, 9.0, -35] as [number, number, number], size: [4.5, 18, 4.5] as [number, number, number] },
    ],
    []
  );

  return (
    <group name="landscaping">
      {/* Surrounding Deep Garden Ground */}
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color="#233d27" roughness={0.95} />
      </mesh>

      {/* Main Reflective Polished Granite Courtyard Plaza */}
      <mesh position={[0, 0.005, 3.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 31]} />
        <MeshReflectorMaterial
          map={plazaTex}
          blur={[220, 70]}
          resolution={512}
          mixBlur={0.78}
          mixStrength={0.62}
          roughness={0.22}
          depthScale={0.5}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#64748b"
          metalness={0.24}
          mirror={0.54}
        />
      </mesh>

      {/* Foreground Asphalt Road with Subtle Specular Wet-Look Sheen */}
      <mesh position={[0, 0.015, 23.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[104, 10.6]} />
        <meshStandardMaterial map={roadTex} roughness={0.38} metalness={0.18} />
      </mesh>

      {/* Black-and-Yellow Striped Safety Curbs */}
      <mesh position={[-15.2, 0.12, 18.0]} receiveShadow castShadow>
        <boxGeometry args={[10.8, 0.24, 0.42]} />
        <meshStandardMaterial map={curbTex} roughness={0.48} />
      </mesh>
      <mesh position={[15.2, 0.12, 18.0]} receiveShadow castShadow>
        <boxGeometry args={[10.8, 0.24, 0.42]} />
        <meshStandardMaterial map={curbTex} roughness={0.48} />
      </mesh>

      {/* Symmetric Curved Stone Planters Flanking Main Entrance */}
      {[-1, 1].map((side) => (
        <group key={`planter-${side}`} position={[side * 7.2, 0, 6.9]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.05, 2.2, 0.56, 24]} />
            <meshStandardMaterial color="#374151" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[1.9, 1.9, 0.06, 24]} />
            <meshStandardMaterial color="#2a2016" roughness={0.92} />
          </mesh>
          <BotanicalTopiary position={[0, 0.54, 0]} scale={1.12} />
          {/* Low Boxwood Border Shrub Ring */}
          <mesh position={[0, 0.68, 0]} castShadow>
            <cylinderGeometry args={[1.65, 1.75, 0.34, 18]} />
            <meshStandardMaterial map={hedgeTex} roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Lobby Front Potted Topiaries */}
      {[-3.6, -1.8, 1.8, 3.6].map((px, idx) => (
        <group key={`lpot-${idx}`} position={[px, 0, 4.9]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.28, 0.52, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} />
          </mesh>
          <BotanicalTopiary position={[0, 0.44, 0]} scale={0.55} />
        </group>
      ))}

      {/* Front-Left & Front-Right Landscaped Hedge Planter Strips with Warm Uplights */}
      {[-15.2, 15.2].map((px, i) => (
        <group key={`fstrip-${i}`} position={[px, 0, 16.9]}>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[8.8, 0.28, 1.45]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <BotanicalHedgeStrip position={[0, 0.28, 0]} length={8.4} depth={1.15} height={0.58} />
        </group>
      ))}

      {/* Small Botanical Potted Topiaries Next to Left Pylon & Right Security Cabin */}
      <group position={[-12.6, 0, 15.0]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.32, 0.5, 14]} />
          <meshStandardMaterial color="#1f2937" roughness={0.5} />
        </mesh>
        <BotanicalTopiary position={[0, 0.45, 0]} scale={0.68} />
      </group>
      <group position={[12.6, 0, 15.0]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.32, 0.5, 14]} />
          <meshStandardMaterial color="#1f2937" roughness={0.5} />
        </mesh>
        <BotanicalTopiary position={[0, 0.45, 0]} scale={0.68} />
      </group>

      {/* Left & Right Tall Sleek Architectural Street Light Poles */}
      <StreetLightPole position={[-18.8, 0, 14.5]} dir={1} />
      <StreetLightPole position={[18.8, 0, 14.5]} dir={-1} />

      {/* Framing Realistic Botanical Trees */}
      {trees.map((t, idx) => (
        <RealisticTree key={`tree-${idx}`} position={t.pos} scale={t.s} />
      ))}

      {/* Distant Architectural Glass Skyline Towers */}
      {skylineTowers.map((tw, idx) => (
        <group key={`sky-${idx}`} position={tw.pos}>
          <mesh>
            <boxGeometry args={tw.size} />
            <meshStandardMaterial
              map={skylineTex}
              emissive="#ffffff"
              emissiveMap={skylineTex}
              emissiveIntensity={0.75}
              roughness={0.25}
              metalness={0.55}
            />
          </mesh>
          <mesh position={[0, tw.size[1] / 2 + 0.7, 0]}>
            <boxGeometry args={[tw.size[0] * 0.74, 1.4, tw.size[2] * 0.74]} />
            <meshStandardMaterial color="#1e3a5f" metalness={0.6} roughness={0.28} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
