import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { CameraPreset, INITIAL_ENTRANCE_POSITION } from '../scene/constants';

interface CameraControlsProps {
  preset: CameraPreset;
  transitionNonce: number;
  zoomNudge: { delta: number; nonce: number };
  isInteriorView: boolean;
  autoDrift: boolean;
  onUserInteract?: () => void;
}

export const CameraControls: React.FC<CameraControlsProps> = ({
  preset,
  transitionNonce,
  zoomNudge,
  isInteriorView,
  autoDrift,
  onUserInteract,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const desiredPos = useRef(new THREE.Vector3(...preset.position));
  const desiredTarget = useRef(new THREE.Vector3(...preset.target));
  const isTransitioning = useRef(false);
  const isInitialized = useRef(false);
  const userInteracting = useRef(false);
  const lastIdleTime = useRef(0);
  const tmpDir = useRef(new THREE.Vector3());

  // Cinematic building entrance presentation on initial load, then smooth transitions on preset change
  useEffect(() => {
    if (!isInitialized.current) {
      camera.position.set(...INITIAL_ENTRANCE_POSITION);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 9.2, 0);
        controlsRef.current.update();
      }
      desiredPos.current.set(...preset.position);
      desiredTarget.current.set(...preset.target);
      isTransitioning.current = true;
      isInitialized.current = true;
      return;
    }

    desiredPos.current.set(...preset.position);
    desiredTarget.current.set(...preset.target);
    isTransitioning.current = true;
  }, [preset, transitionNonce, camera]);

  // Smooth zoom button nudges (+ / - on HUD)
  useEffect(() => {
    if (zoomNudge.nonce === 0 || !controlsRef.current) return;
    tmpDir.current.subVectors(camera.position, controlsRef.current.target);
    const currentDist = tmpDir.current.length();
    const minDist = isInteriorView ? 2.5 : 8.5;
    const nextDist = THREE.MathUtils.clamp(currentDist + zoomNudge.delta, minDist, 92);
    tmpDir.current.normalize().multiplyScalar(nextDist);
    desiredPos.current.copy(controlsRef.current.target).add(tmpDir.current);
    desiredTarget.current.copy(controlsRef.current.target);
    isTransitioning.current = true;
  }, [zoomNudge, camera, isInteriorView]);

  useFrame(({ clock }, delta) => {
    if (!controlsRef.current) return;

    if (isTransitioning.current) {
      const speed = isInteriorView ? 4.4 : 4.8;
      const alpha = 1 - Math.exp(-speed * Math.min(delta, 0.05));
      camera.position.lerp(desiredPos.current, alpha);
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(desiredPos.current) < 0.04 &&
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
      ) {
        camera.position.copy(desiredPos.current);
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
        isTransitioning.current = false;
        lastIdleTime.current = clock.getElapsedTime();
      }
      return;
    }

    // Subtle cinematic ambient camera float when idle in exterior overview
    if (autoDrift && !userInteracting.current && !isInteriorView && preset.id === 'front') {
      const t = clock.getElapsedTime() - lastIdleTime.current;
      if (t > 1.2) {
        const swayX = Math.sin(t * 0.24) * 0.85;
        const swayY = Math.cos(t * 0.18) * 0.22;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, preset.position[0] + swayX, 0.02);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, preset.position[1] + swayY, 0.02);
        controlsRef.current.update();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enableRotate
      enableZoom
      enablePan
      screenSpacePanning
      rotateSpeed={0.75}
      zoomSpeed={0.9}
      panSpeed={0.85}
      minDistance={isInteriorView ? 2.2 : 8.5}
      maxDistance={95}
      minPolarAngle={0.08}
      maxPolarAngle={isInteriorView ? Math.PI * 0.62 : Math.PI * 0.492}
      onStart={() => {
        isTransitioning.current = false;
        userInteracting.current = true;
        onUserInteract?.();
      }}
      onEnd={() => {
        userInteracting.current = false;
      }}
    />
  );
};
