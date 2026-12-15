import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_HEIGHT, GROUND_HEIGHT, ROOF_Y } from '../scene/constants';
import { MATERIALS } from '../scene/materials';

const SHAFT_Z = -6.2;
const SHAFT_HEIGHT = ROOF_Y - 0.1;

interface ElevatorStructureProps {
  onElevatorUpdate?: (leftFloor: number, rightFloor: number) => void;
}

export const ElevatorStructure: React.FC<ElevatorStructureProps> = ({ onElevatorUpdate }) => {
  const leftCabRef = useRef<THREE.Group>(null);
  const rightCabRef = useRef<THREE.Group>(null);
  const lastReportRef = useRef({ t: 0, l: 2, r: 4 });

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    let leftY = 7.5;
    let rightY = 13.5;
    if (leftCabRef.current) {
      const cycle = (Math.sin(t * 0.35) + 1) / 2;
      leftY = 1.5 + cycle * (ROOF_Y - 4.2);
      leftCabRef.current.position.y = leftY;
    }
    if (rightCabRef.current) {
      const cycle = (Math.sin(t * 0.35 + Math.PI) + 1) / 2;
      rightY = 1.5 + cycle * (ROOF_Y - 4.2);
      rightCabRef.current.position.y = rightY;
    }
    if (onElevatorUpdate && t - lastReportRef.current.t > 0.45) {
      const toFloor = (y: number) =>
        Math.min(5, Math.max(1, Math.round((y - GROUND_HEIGHT) / FLOOR_HEIGHT) + 1));
      const lf = toFloor(leftY);
      const rf = toFloor(rightY);
      lastReportRef.current.t = t;
      if (lf !== lastReportRef.current.l || rf !== lastReportRef.current.r) {
        lastReportRef.current.l = lf;
        lastReportRef.current.r = rf;
        onElevatorUpdate(lf, rf);
      }
    }
  });

  const shaftXs = [-1.5, 1.5];
  const floorLevels = [1, 2, 3, 4, 5];

  return (
    <group name="elevator-structure" position={[0, 0, SHAFT_Z]}>
      {shaftXs.map((sx, idx) => (
        <group key={`shaft-${idx}`} position={[sx, 0, 0]}>
          <mesh position={[0, SHAFT_HEIGHT / 2, 0]} material={MATERIALS.roomGlass}>
            <boxGeometry args={[2.35, SHAFT_HEIGHT, 2.35]} />
          </mesh>

          {[
            [-1.16, -1.16],
            [1.16, -1.16],
            [-1.16, 1.16],
            [1.16, 1.16],
          ].map(([cx, cz], cIdx) => (
            <mesh
              key={`col-${cIdx}`}
              position={[cx, SHAFT_HEIGHT / 2, cz]}
              material={MATERIALS.darkNavyFrame}
            >
              <boxGeometry args={[0.14, SHAFT_HEIGHT, 0.14]} />
            </mesh>
          ))}

          {floorLevels.map((f) => {
            const fy = GROUND_HEIGHT + (f - 1) * FLOOR_HEIGHT;
            return (
              <mesh key={`ring-${f}`} position={[0, fy + 0.15, 0]} material={MATERIALS.darkNavyFrame}>
                <boxGeometry args={[2.5, 0.22, 2.5]} />
              </mesh>
            );
          })}
        </group>
      ))}

      <group ref={leftCabRef} position={[-1.5, 7.5, 0]}>
        <ElevatorCab />
      </group>
      <group ref={rightCabRef} position={[1.5, 13.5, 0]}>
        <ElevatorCab />
      </group>

      <mesh position={[0, ROOF_Y + 0.5, 0]} material={MATERIALS.darkNavyFrame} castShadow>
        <boxGeometry args={[5.8, 1.0, 2.8]} />
      </mesh>
    </group>
  );
};

const ElevatorCab: React.FC = () => (
  <group>
    <mesh position={[0, -1.15, 0]} material={MATERIALS.darkNavyFrame}>
      <boxGeometry args={[2.0, 0.16, 2.0]} />
    </mesh>
    <mesh position={[0, 1.15, 0]} material={MATERIALS.darkNavyFrame}>
      <boxGeometry args={[2.0, 0.2, 2.0]} />
    </mesh>
    <mesh position={[0, 1.0, 0]} material={MATERIALS.warmInteriorLight}>
      <boxGeometry args={[1.6, 0.06, 1.6]} />
    </mesh>
    <mesh position={[0, -1.24, 0]} material={MATERIALS.goldLed}>
      <boxGeometry args={[1.9, 0.05, 1.9]} />
    </mesh>
    <mesh material={MATERIALS.balconyGlass}>
      <boxGeometry args={[1.92, 2.18, 1.92]} />
    </mesh>
  </group>
);
