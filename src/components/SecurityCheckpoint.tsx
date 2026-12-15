import React, { useMemo } from 'react';
import {
  MATERIALS,
  getDirectionalPylonTexture,
  getMarbleWallTexture,
  getSecuritySignTexture,
} from '../scene/materials';

const SecurityOfficer: React.FC<{ position: [number, number, number]; seated?: boolean }> = ({
  position,
  seated = false,
}) => (
  <group position={position}>
    <mesh position={[0, seated ? 1.05 : 1.18, 0]} castShadow>
      <boxGeometry args={[0.42, 0.56, 0.26]} />
      <meshStandardMaterial color="#0f172a" roughness={0.62} />
    </mesh>
    <mesh position={[0, seated ? 1.48 : 1.62, 0]} castShadow>
      <sphereGeometry args={[0.14, 14, 12]} />
      <meshStandardMaterial color="#d4a373" roughness={0.55} />
    </mesh>
    <mesh position={[0, seated ? 1.59 : 1.73, 0.02]}>
      <cylinderGeometry args={[0.15, 0.16, 0.09, 14]} />
      <meshStandardMaterial color="#0b172a" roughness={0.45} />
    </mesh>
    {!seated && (
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[0.34, 0.85, 0.22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
    )}
  </group>
);

const LouveredFence: React.FC<{
  position: [number, number, number];
  width: number;
  height: number;
  rotationY?: number;
}> = ({ position, width, height, rotationY = 0 }) => {
  const slatCount = Math.floor(height / 0.22);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[-width / 2, height / 2, 0]} material={MATERIALS.darkNavyFrame} castShadow>
        <boxGeometry args={[0.18, height, 0.22]} />
      </mesh>
      <mesh position={[width / 2, height / 2, 0]} material={MATERIALS.darkNavyFrame} castShadow>
        <boxGeometry args={[0.18, height, 0.22]} />
      </mesh>
      {/* Solid dark inner backing so slats never look like floating steps */}
      <mesh position={[0, height / 2, -0.03]}>
        <boxGeometry args={[width - 0.16, height - 0.12, 0.04]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} />
      </mesh>
      {Array.from({ length: slatCount }).map((_, i) => (
        <mesh key={i} position={[0, 0.16 + i * 0.22, 0.01]} castShadow>
          <boxGeometry args={[width - 0.12, 0.1, 0.06]} />
          <meshStandardMaterial color="#64748b" metalness={0.55} roughness={0.38} />
        </mesh>
      ))}
    </group>
  );
};

export const SecurityCheckpoint: React.FC = () => {
  const securitySignTex = useMemo(() => getSecuritySignTexture(), []);
  const pylonTex = useMemo(() => getDirectionalPylonTexture(), []);
  const marbleTex = useMemo(() => getMarbleWallTexture(), []);

  return (
    <group name="security-checkpoint">
      {/* ==================== RIGHT SIDE SECURITY CABIN ==================== */}
      <group position={[15.1, 0, 13.6]} rotation={[0, -0.24, 0]}>
        {/* Dark Marble Lower Wall Base */}
        <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.7, 1.08, 2.9]} />
          <meshStandardMaterial map={marbleTex} roughness={0.22} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.05, 0]} material={MATERIALS.goldLed}>
          <boxGeometry args={[3.75, 0.05, 2.95]} />
        </mesh>

        {/* Clear Glass Guard Booth Enclosure */}
        <mesh position={[0, 2.02, 0]} material={MATERIALS.balconyGlass}>
          <boxGeometry args={[3.58, 1.88, 2.78]} />
        </mesh>
        {[
          [-1.78, 1.38],
          [0, 1.38],
          [1.78, 1.38],
          [-1.78, -1.38],
          [1.78, -1.38],
        ].map(([mx, mz], idx) => (
          <mesh key={`rm-${idx}`} position={[mx, 2.02, mz]} material={MATERIALS.darkNavyFrame}>
            <boxGeometry args={[0.09, 1.92, 0.09]} />
          </mesh>
        ))}

        {/* Interior Desk + Monitor + Guard */}
        <mesh position={[0, 0.92, 0.65]}>
          <boxGeometry args={[2.5, 0.08, 0.72]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
        </mesh>
        <mesh position={[-0.45, 1.24, 0.78]}>
          <boxGeometry args={[0.56, 0.34, 0.05]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.0} />
        </mesh>
        <SecurityOfficer position={[0.15, 0, -0.15]} seated />

        {/* Bright Warm Interior Ceiling */}
        <mesh position={[0, 2.92, 0]} material={MATERIALS.warmInteriorLight}>
          <boxGeometry args={[2.9, 0.08, 2.1]} />
        </mesh>

        {/* Sleek Dark Roof Fascia with SECURITY Header & Subtle Blue Rim */}
        <mesh position={[0, 3.38, 0]} material={MATERIALS.darkNavyFrame} castShadow>
          <boxGeometry args={[4.0, 0.78, 3.2]} />
        </mesh>
        <mesh position={[0, 3.79, 0]}>
          <boxGeometry args={[4.02, 0.05, 3.22]} />
          <meshStandardMaterial color="#0f1e36" metalness={0.7} roughness={0.28} />
        </mesh>
        <mesh position={[0, 2.98, 1.61]} material={MATERIALS.cyanAccent}>
          <boxGeometry args={[4.02, 0.04, 0.04]} />
        </mesh>
        <mesh position={[0, 3.76, 1.61]} material={MATERIALS.cyanAccent}>
          <boxGeometry args={[4.02, 0.04, 0.04]} />
        </mesh>
        <mesh position={[0, 3.38, 1.62]}>
          <planeGeometry args={[3.78, 0.68]} />
          <meshStandardMaterial
            map={securitySignTex}
            emissive="#ffffff"
            emissiveMap={securitySignTex}
            emissiveIntensity={0.65}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Right Side Louvered Perimeter Fence */}
      <LouveredFence position={[11.7, 0, 11.4]} width={3.6} height={3.0} rotationY={-0.12} />

      {/* ==================== LEFT SIDE GUARD BOOTH & DIRECTIONAL PYLON ==================== */}
      <group position={[-10.8, 0, 11.4]}>
        <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.75, 1.08, 2.35]} />
          <meshStandardMaterial map={marbleTex} roughness={0.22} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.05, 0]} material={MATERIALS.goldLed}>
          <boxGeometry args={[2.8, 0.05, 2.4]} />
        </mesh>
        <mesh position={[0, 1.98, 0]} material={MATERIALS.balconyGlass}>
          <boxGeometry args={[2.65, 1.8, 2.25]} />
        </mesh>
        {[
          [-1.32, 1.12],
          [1.32, 1.12],
          [-1.32, -1.12],
          [1.32, -1.12],
        ].map(([mx, mz], idx) => (
          <mesh key={`lm-${idx}`} position={[mx, 1.98, mz]} material={MATERIALS.darkNavyFrame}>
            <boxGeometry args={[0.09, 1.84, 0.09]} />
          </mesh>
        ))}
        <SecurityOfficer position={[0, 0, 0]} />
        <mesh position={[0, 2.84, 0]} material={MATERIALS.warmInteriorLight}>
          <boxGeometry args={[2.0, 0.08, 1.7]} />
        </mesh>
        <mesh position={[0, 3.12, 0]} material={MATERIALS.darkNavyFrame} castShadow>
          <boxGeometry args={[3.05, 0.44, 2.65]} />
        </mesh>
        <mesh position={[0, 3.34, 0]} material={MATERIALS.brushedMetal}>
          <boxGeometry args={[3.08, 0.05, 2.68]} />
        </mesh>
        <mesh position={[0, 2.91, 1.33]} material={MATERIALS.goldLed}>
          <boxGeometry args={[3.08, 0.04, 0.04]} />
        </mesh>
      </group>

      {/* Left Side Louvered Perimeter Fence */}
      <LouveredFence position={[-13.4, 0, 12.2]} width={2.8} height={3.2} rotationY={0.14} />

      {/* Left Front Tall SENTINEL AI-X Directional Signage Pylon */}
      <group position={[-15.5, 0, 14.8]} rotation={[0, 0.26, 0]}>
        <mesh position={[0, 0.24, 0]} material={MATERIALS.darkNavyFrame} castShadow>
          <boxGeometry args={[3.05, 0.48, 0.82]} />
        </mesh>
        <mesh position={[0, 2.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 5.2, 0.58]} />
          <meshStandardMaterial color="#0f172a" metalness={0.68} roughness={0.28} />
        </mesh>
        {/* Subtle Architectural Blue Side Edge Strips */}
        <mesh position={[-1.41, 2.95, 0]} material={MATERIALS.cyanAccent}>
          <boxGeometry args={[0.04, 5.22, 0.6]} />
        </mesh>
        <mesh position={[1.41, 2.95, 0]} material={MATERIALS.cyanAccent}>
          <boxGeometry args={[0.04, 5.22, 0.6]} />
        </mesh>
        <mesh position={[0, 5.56, 0]} material={MATERIALS.cyanAccent}>
          <boxGeometry args={[2.86, 0.05, 0.62]} />
        </mesh>

        <mesh position={[0, 2.95, 0.3]}>
          <planeGeometry args={[2.68, 5.05]} />
          <meshStandardMaterial
            map={pylonTex}
            emissive="#ffffff"
            emissiveMap={pylonTex}
            emissiveIntensity={0.45}
            roughness={0.22}
          />
        </mesh>
      </group>
    </group>
  );
};
