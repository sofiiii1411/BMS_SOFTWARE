import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GROUND_HEIGHT } from '../scene/constants';
import { MATERIALS, getParkingSignTexture } from '../scene/materials';

interface CarProps {
  position: [number, number, number];
  rotationY?: number;
  color: string;
}

const ParkedCar: React.FC<CarProps> = ({ position, rotationY = 0, color }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Lower Sleek Body */}
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.72, 0.54, 4.0]} />
      <meshPhysicalMaterial
        color={color}
        metalness={0.82}
        roughness={0.18}
        clearcoat={0.9}
        clearcoatRoughness={0.08}
      />
    </mesh>
    {/* Cabin / Glass Greenhouse */}
    <mesh position={[0, 0.9, -0.15]} castShadow>
      <boxGeometry args={[1.44, 0.46, 2.15]} />
      <meshPhysicalMaterial
        color="#111827"
        metalness={0.35}
        roughness={0.06}
        clearcoat={1}
        reflectivity={0.96}
      />
    </mesh>
    {/* LED Headlights */}
    <mesh position={[-0.6, 0.48, 2.01]}>
      <boxGeometry args={[0.34, 0.13, 0.04]} />
      <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.6} />
    </mesh>
    <mesh position={[0.6, 0.48, 2.01]}>
      <boxGeometry args={[0.34, 0.13, 0.04]} />
      <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.6} />
    </mesh>
    {/* Front Grille */}
    <mesh position={[0, 0.42, 2.01]}>
      <boxGeometry args={[0.68, 0.22, 0.03]} />
      <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
    </mesh>
    {/* 4 Wheels with Metallic Rims */}
    {[
      [-0.85, 0.29, 1.22],
      [0.85, 0.29, 1.22],
      [-0.85, 0.29, -1.22],
      [0.85, 0.29, -1.22],
    ].map(([wx, wy, wz], i) => (
      <group key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.29, 0.29, 0.2, 18]} />
          <meshStandardMaterial color="#111827" roughness={0.75} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.17, 0.17, 0.21, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
    ))}
  </group>
);

const BoomBarrier: React.FC<{
  pedestalX: number;
  armDir: 1 | -1;
  z: number;
  gateOpen: boolean;
}> = ({ pedestalX, armDir, z, gateOpen }) => {
  const segments = 8;
  const armLength = 4.3;
  const segLen = armLength / segments;
  const armRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!armRef.current) return;
    const targetRot = gateOpen ? armDir * 1.18 : 0;
    const alpha = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetRot, alpha);
  });

  return (
    <group position={[pedestalX, 0, z]}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 1.44, 0.48]} />
        <meshStandardMaterial color="#0b172a" metalness={0.72} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.72, 0.25]} material={MATERIALS.cyanAccent}>
        <boxGeometry args={[0.08, 1.2, 0.03]} />
      </mesh>
      <mesh position={[0, 1.45, 0]} material={MATERIALS.cyanAccent}>
        <boxGeometry args={[0.52, 0.04, 0.5]} />
      </mesh>

      <group ref={armRef} position={[armDir * 0.22, 1.12, 0]}>
        {Array.from({ length: segments }).map((_, i) => (
          <mesh key={i} position={[armDir * (i * segLen + segLen / 2), 0, 0]} castShadow>
            <boxGeometry args={[segLen, 0.1, 0.07]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#ef4444' : '#f8fafc'}
              roughness={0.32}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};

interface ParkingAreaProps {
  gateOpen?: boolean;
}

export const ParkingArea: React.FC<ParkingAreaProps> = ({ gateOpen = false }) => {
  const parkingSignTex = useMemo(() => getParkingSignTexture(), []);

  const leftCars = useMemo(
    () => [
      { x: -16.8, z: -1.8, color: '#cbd5e1' },
      { x: -14.1, z: -1.6, color: '#1e293b' },
      { x: -11.4, z: -1.6, color: '#f8fafc' },
      { x: -8.7, z: -1.8, color: '#334155' },
    ],
    []
  );

  const rightCars = useMemo(
    () => [
      { x: 8.7, z: -1.8, color: '#f8fafc' },
      { x: 11.4, z: -1.6, color: '#0f172a' },
      { x: 14.1, z: -1.6, color: '#cbd5e1' },
      { x: 16.8, z: -1.8, color: '#1e293b' },
    ],
    []
  );

  return (
    <group name="parking-area">
      {[-1, 1].map((side) => (
        <group key={`wing-park-${side}`}>
          {/* Clean Concrete Garage Floor */}
          <mesh position={[side * 14.0, 0.025, -4.6]} receiveShadow>
            <boxGeometry args={[17.2, 0.05, 12.6]} />
            <meshStandardMaterial color="#333e4f" roughness={0.7} />
          </mesh>

          {/* Warm-Lit Interior Garage Back Wall */}
          <mesh position={[side * 13.8, GROUND_HEIGHT / 2, -10.8]}>
            <boxGeometry args={[16.8, GROUND_HEIGHT, 0.4]} />
            <meshStandardMaterial color="#1f2a3a" roughness={0.7} />
          </mesh>

          {/* Outer Curved Side Garage Columns */}
          {[-0.4, 0.1, 0.55].map((a, idx) => (
            <mesh
              key={`pcol-${idx}`}
              position={[side * (13.5 + 10.2 * Math.cos(a)), GROUND_HEIGHT / 2, -4.8 + 7.1 * Math.sin(a)]}
              material={MATERIALS.darkNavyFrame}
              castShadow
            >
              <cylinderGeometry args={[0.34, 0.36, GROUND_HEIGHT, 16]} />
            </mesh>
          ))}

          {/* Bright Warm Overhead Parking Strip Lights (Makes Parking Wings Luminous Like IMAGE 1!) */}
          {[-7.4, -4.2, -1.0].map((lz, idx) => (
            <mesh
              key={`plight-${idx}`}
              position={[side * 13.2, GROUND_HEIGHT - 0.1, lz]}
              material={MATERIALS.warmInteriorLight}
            >
              <boxGeometry args={[11.6, 0.08, 0.34]} />
            </mesh>
          ))}
          <pointLight
            position={[side * 12.8, GROUND_HEIGHT - 0.9, -2.0]}
            intensity={18}
            distance={14}
            color="#ffe8b8"
          />

          {/* Crisp Blue PARKING Fascia Sign */}
          <group position={[side * 12.8, GROUND_HEIGHT - 0.48, 3.25]}>
            <mesh material={MATERIALS.darkNavyFrame}>
              <boxGeometry args={[4.4, 0.92, 0.22]} />
            </mesh>
            <mesh position={[0, 0, 0.12]}>
              <planeGeometry args={[4.2, 0.82]} />
              <meshStandardMaterial
                map={parkingSignTex}
                emissive="#ffffff"
                emissiveMap={parkingSignTex}
                emissiveIntensity={0.62}
                roughness={0.2}
              />
            </mesh>
          </group>

          {/* White Painted Bay Lines */}
          {[-18.1, -15.4, -12.7, -10.0, -7.3].map((bx, i) => (
            <mesh
              key={`line-${i}`}
              position={[side === -1 ? bx : -bx, 0.055, -1.8]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.1, 4.4]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Parked 3D Vehicles */}
      {leftCars.map((c, idx) => (
        <ParkedCar key={`lc-${idx}`} position={[c.x, 0, c.z]} color={c.color} />
      ))}
      {rightCars.map((c, idx) => (
        <ParkedCar key={`rc-${idx}`} position={[c.x, 0, c.z]} color={c.color} />
      ))}

      {/* Dynamic Vehicle Near Right Wing */}
      <ParkedCar position={[14.4, 0, 4.2]} rotationY={-0.38} color="#475569" />

      {/* Entry & Exit Boom Barrier Gates */}
      <BoomBarrier pedestalX={-9.2} armDir={1} z={11.8} gateOpen={gateOpen} />
      <BoomBarrier pedestalX={9.2} armDir={-1} z={11.8} gateOpen={gateOpen} />

      {/* Small Center Gate Pedestals Flanking the Fountain */}
      {[-4.8, 4.8].map((gx, i) => (
        <group key={`cgate-${i}`} position={[gx, 0, 11.8]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[0.46, 1.44, 0.46]} />
            <meshStandardMaterial color="#0b172a" metalness={0.72} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.72, 0.24]} material={MATERIALS.cyanAccent}>
            <boxGeometry args={[0.08, 1.2, 0.03]} />
          </mesh>
        </group>
      ))}

      {/* Crisp White Directional Arrows on Left & Right Driveway Lanes */}
      {[-7.2, 7.2].map((ax, i) => (
        <group key={`arrow-${i}`} position={[ax, 0.035, 15.2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.24, 1.4]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, -0.82]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <circleGeometry args={[0.46, 3]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
