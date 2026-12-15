import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { LightingAmbiance } from '../data/bmsData';

interface BuildingLightingProps {
  lightingMode: LightingAmbiance;
}

const AMBIANCE_CONFIG: Record<
  LightingAmbiance,
  {
    topColor: string;
    midColor: string;
    horizonColor: string;
    sunsetStrength: number;
    fogColor: string;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunIntensity: number;
    sunColor: string;
    sunPos: [number, number, number];
    bounceIntensity: number;
    goldIntensity: number;
    lobbyIntensity: number;
    fountainIntensity: number;
  }
> = {
  twilight: {
    topColor: '#071a47',
    midColor: '#154692',
    horizonColor: '#2e66ad',
    sunsetStrength: 1.0,
    fogColor: '#173666',
    hemiSky: '#60a5fa',
    hemiGround: '#1e293b',
    hemiIntensity: 0.88,
    sunIntensity: 1.65,
    sunColor: '#ffd7a3',
    sunPos: [34, 24, 34],
    bounceIntensity: 0.85,
    goldIntensity: 62,
    lobbyIntensity: 48,
    fountainIntensity: 28,
  },
  daylight: {
    topColor: '#1a6bd4',
    midColor: '#5caef5',
    horizonColor: '#cfe8ff',
    sunsetStrength: 0.0,
    fogColor: '#c8e3fa',
    hemiSky: '#a5d8ff',
    hemiGround: '#475569',
    hemiIntensity: 1.05,
    sunIntensity: 2.45,
    sunColor: '#fffbf0',
    sunPos: [28, 38, 36],
    bounceIntensity: 0.9,
    goldIntensity: 36,
    lobbyIntensity: 28,
    fountainIntensity: 14,
  },
  golden: {
    topColor: '#1e3a6e',
    midColor: '#5b78a8',
    horizonColor: '#f7b97e',
    sunsetStrength: 0.85,
    fogColor: '#d9b89e',
    hemiSky: '#fed7aa',
    hemiGround: '#334155',
    hemiIntensity: 0.85,
    sunIntensity: 2.25,
    sunColor: '#ffd28e',
    sunPos: [38, 18, 32],
    bounceIntensity: 0.68,
    goldIntensity: 56,
    lobbyIntensity: 42,
    fountainIntensity: 24,
  },
  night: {
    topColor: '#030816',
    midColor: '#0c1d3d',
    horizonColor: '#1b355e',
    sunsetStrength: 0.1,
    fogColor: '#08142a',
    hemiSky: '#3b82f6',
    hemiGround: '#0f172a',
    hemiIntensity: 0.55,
    sunIntensity: 0.72,
    sunColor: '#93c5fd',
    sunPos: [-22, 36, 30],
    bounceIntensity: 0.45,
    goldIntensity: 78,
    lobbyIntensity: 58,
    fountainIntensity: 36,
  },
};

export const BuildingLighting: React.FC<BuildingLightingProps> = ({ lightingMode }) => {
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const bounceRef = useRef<THREE.DirectionalLight>(null);
  const goldLightRef = useRef<THREE.PointLight>(null);
  const lobbyLightRef = useRef<THREE.PointLight>(null);
  const fountainLightRef = useRef<THREE.PointLight>(null);

  const initialCfg = AMBIANCE_CONFIG.twilight;
  const uniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color(initialCfg.topColor) },
      midColor: { value: new THREE.Color(initialCfg.midColor) },
      horizonColor: { value: new THREE.Color(initialCfg.horizonColor) },
      sunsetStrength: { value: initialCfg.sunsetStrength },
    }),
    []
  );

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const cfg = AMBIANCE_CONFIG[lightingMode];
    const alpha = 1 - Math.exp(-3.4 * Math.min(delta, 0.05));

    if (skyMatRef.current) {
      skyMatRef.current.uniforms.topColor.value.lerp(tmpColor.set(cfg.topColor), alpha);
      skyMatRef.current.uniforms.midColor.value.lerp(tmpColor.set(cfg.midColor), alpha);
      skyMatRef.current.uniforms.horizonColor.value.lerp(tmpColor.set(cfg.horizonColor), alpha);
      skyMatRef.current.uniforms.sunsetStrength.value = THREE.MathUtils.lerp(
        skyMatRef.current.uniforms.sunsetStrength.value,
        cfg.sunsetStrength,
        alpha
      );
    }
    if (fogRef.current) {
      fogRef.current.color.lerp(tmpColor.set(cfg.fogColor), alpha);
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerp(tmpColor.set(cfg.hemiSky), alpha);
      hemiRef.current.groundColor.lerp(tmpColor.set(cfg.hemiGround), alpha);
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, cfg.hemiIntensity, alpha);
    }
    if (sunRef.current) {
      sunRef.current.color.lerp(tmpColor.set(cfg.sunColor), alpha);
      sunRef.current.intensity = THREE.MathUtils.lerp(sunRef.current.intensity, cfg.sunIntensity, alpha);
      sunRef.current.position.lerp(tmpVec.set(...cfg.sunPos), alpha);
    }
    if (bounceRef.current) {
      bounceRef.current.intensity = THREE.MathUtils.lerp(bounceRef.current.intensity, cfg.bounceIntensity, alpha);
    }
    if (goldLightRef.current) {
      goldLightRef.current.intensity = THREE.MathUtils.lerp(goldLightRef.current.intensity, cfg.goldIntensity, alpha);
    }
    if (lobbyLightRef.current) {
      lobbyLightRef.current.intensity = THREE.MathUtils.lerp(lobbyLightRef.current.intensity, cfg.lobbyIntensity, alpha);
    }
    if (fountainLightRef.current) {
      fountainLightRef.current.intensity = THREE.MathUtils.lerp(
        fountainLightRef.current.intensity,
        cfg.fountainIntensity,
        alpha
      );
    }
  });

  return (
    <group name="building-lighting">
      {/* Photorealistic Twilight / Daylight Sky Dome with Sunset Clouds */}
      <mesh scale={190}>
        <sphereGeometry args={[1, 40, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`
            varying vec3 vWorldPosition;
            void main() {
              vec4 worldPosition = modelMatrix * vec4(position, 1.0);
              vWorldPosition = worldPosition.xyz;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform vec3 topColor;
            uniform vec3 midColor;
            uniform vec3 horizonColor;
            uniform float sunsetStrength;
            varying vec3 vWorldPosition;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              float a = hash(i);
              float b = hash(i + vec2(1.0, 0.0));
              float c = hash(i + vec2(0.0, 1.0));
              float d = hash(i + vec2(1.0, 1.0));
              return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }
            float fbm(vec2 p) {
              float v = 0.0;
              float a = 0.5;
              for (int i = 0; i < 4; i++) {
                v += a * noise(p);
                p *= 2.04;
                a *= 0.5;
              }
              return v;
            }

            void main() {
              vec3 dir = normalize(vWorldPosition);
              float h = dir.y;
              vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
              sky = mix(sky, topColor, smoothstep(0.25, 0.85, h));

              // Warm coral-gold twilight sunset horizon on right side (matches reference dusk sky)
              float rightGlow = smoothstep(-0.1, 0.72, dir.x) * smoothstep(0.45, -0.04, h) * smoothstep(-0.18, 0.05, h);
              vec3 sunsetTint = mix(vec3(0.95, 0.48, 0.34), vec3(0.99, 0.76, 0.42), smoothstep(0.15, 0.0, h));
              sky = mix(sky, sunsetTint, rightGlow * 0.62 * sunsetStrength);

              if (h > 0.02) {
                vec2 cloudUv = dir.xz / (h + 0.18) * 1.45 + vec2(1.7, -0.8);
                float c = fbm(cloudUv);
                float cloudMask = smoothstep(0.48, 0.76, c) * smoothstep(0.02, 0.2, h);
                vec3 dayCloud = mix(vec3(0.88, 0.94, 1.0), vec3(1.0, 0.99, 0.96), smoothstep(0.55, 0.8, c));
                vec3 duskCloud = mix(vec3(0.24, 0.36, 0.62), vec3(0.97, 0.62, 0.45), smoothstep(-0.05, 0.65, dir.x));
                vec3 cloudCol = mix(dayCloud, duskCloud, sunsetStrength * 0.85);
                sky = mix(sky, cloudCol, cloudMask * 0.76);
              }
              gl_FragColor = vec4(sky, 1.0);
            }
          `}
        />
      </mesh>

      <fog ref={fogRef} attach="fog" args={['#173666', 75, 175]} />

      {/* Rich Procedural Sky & Studio Reflections for Architectural Glass and Chrome */}
      <Environment frames={1} resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.8}
          color="#bae6fd"
          position={[0, 20, 24]}
          scale={[52, 18, 1]}
          rotation={[Math.PI / 5, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.3}
          color="#fed7aa"
          position={[30, 14, 18]}
          scale={[26, 20, 1]}
          rotation={[0, -Math.PI / 3, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#60a5fa"
          position={[-30, 14, 18]}
          scale={[26, 20, 1]}
          rotation={[0, Math.PI / 3, 0]}
        />
        <Lightformer
          form="ring"
          intensity={2.6}
          color="#fde68a"
          position={[0, 26, 2]}
          scale={[18, 18, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Natural Sky-to-Ground Hemisphere Fill */}
      <hemisphereLight ref={hemiRef} args={['#60a5fa', '#1e293b', 0.88]} />

      {/* Warm Architectural Sun / Dusk Key Light with Crisp Soft Shadows */}
      <directionalLight
        ref={sunRef}
        position={[34, 24, 34]}
        intensity={1.65}
        color="#ffd7a3"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={32}
        shadow-camera-bottom={-14}
        shadow-camera-near={8}
        shadow-camera-far={120}
      />

      {/* Cool Sky Bounce Light */}
      <directionalLight ref={bounceRef} position={[-28, 22, 24]} intensity={0.85} color="#93c5fd" />

      {/* Rear Fill Light for 360-Degree Inspection */}
      <directionalLight position={[0, 22, -36]} intensity={0.85} color="#bfdbfe" />

      {/* Warm Golden & Fountain Accent Lighting */}
      <pointLight ref={goldLightRef} position={[0, 19.6, 2.5]} intensity={62} distance={24} color="#fbbf24" />
      <pointLight ref={lobbyLightRef} position={[0, 3.4, 5.2]} intensity={48} distance={18} color="#fde68a" />
      <pointLight ref={fountainLightRef} position={[0, 2.4, 13.4]} intensity={28} distance={16} color="#38bdf8" />
    </group>
  );
};
