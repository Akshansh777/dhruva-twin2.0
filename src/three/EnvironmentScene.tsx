import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { StationProfile } from '../config';

interface EnvironmentSceneProps {
  profile: StationProfile;
  windSpeedKmh: number;
  ambientTempC: number;
  isLightMode: boolean;
}

export const EnvironmentScene: React.FC<EnvironmentSceneProps> = ({
  profile,
  windSpeedKmh,
  ambientTempC,
  isLightMode,
}) => {
  const isPolar = profile.terrain === 'POLAR_ICE';
  const isHanle = profile.id === 'hanle_observatory';
  const isOffshore = profile.id === 'offshore_rig';
  const isBlizzard = windSpeedKmh >= 85;

  // Ocean wave mesh ref for Sagar Deep
  const oceanRef = useRef<THREE.Mesh>(null);
  // Snow particles ref for Antarctica
  const particlesRef = useRef<THREE.Points>(null);

  // Background Fog & Light Colors
  const fogColor = useMemo(() => {
    if (isLightMode) {
      if (isBlizzard) return '#cfd8dc';
      if (isOffshore) return '#bae6fd';
      if (isHanle) return '#cbd5e1';
      return '#e0f2fe';
    }
    if (isBlizzard) return '#0f172a';
    if (isOffshore) return '#082f49';
    if (isHanle) return '#0f172a';
    return '#020617';
  }, [isLightMode, isBlizzard, isOffshore, isHanle]);

  // Snow Particles Setup (Scaled dynamically by live wind speed)
  const particleCount = useMemo(() => {
    if (!isPolar) return 0;
    return windSpeedKmh > 80 ? 2400 : windSpeedKmh > 40 ? 1200 : 500;
  }, [isPolar, windSpeedKmh]);

  const [particlePositions, particleVelocities] = useMemo(() => {
    if (particleCount === 0) return [new Float32Array(0), new Float32Array(0)];
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3;
      pos[idx] = (Math.random() - 0.5) * 120;
      pos[idx + 1] = Math.random() * 30 + 0.5;
      pos[idx + 2] = (Math.random() - 0.5) * 120;

      vel[idx] = -(Math.random() * 0.4 + 0.8); // blowing left
      vel[idx + 1] = -(Math.random() * 0.3 + 0.2); // falling down
      vel[idx + 2] = (Math.random() - 0.5) * 0.3;
    }
    return [pos, vel];
  }, [particleCount]);

  // Procedural Mountain Peaks for Hanle
  const mountainGeo = useMemo(() => {
    if (!isHanle) return null;
    const geo = new THREE.PlaneGeometry(160, 160, 48, 48);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Keep central outpost pad relatively flat
      const distFromCenter = Math.sqrt(x * x + y * y);
      if (distFromCenter > 18) {
        const height =
          Math.sin(x * 0.08) * Math.cos(y * 0.08) * 9.0 +
          Math.sin(x * 0.04) * 5.0 +
          Math.cos(y * 0.03) * 6.0;
        pos.setZ(i, Math.max(0, height));
      } else {
        pos.setZ(i, (Math.random() - 0.5) * 0.4);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }, [isHanle]);

  // Ocean Geometry with subdivisions for animated vertex wave displacement
  const oceanGeo = useMemo(() => {
    if (!isOffshore) return null;
    return new THREE.PlaneGeometry(160, 160, 40, 40);
  }, [isOffshore]);

  // Animation Frame Loop
  useFrame((state, delta) => {
    // 1. Animate Drifting Snow Particles (velocity tied to wind speed)
    if (particlesRef.current && isPolar) {
      const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
      const speedMultiplier = (windSpeedKmh / 25) * delta * 12;

      for (let i = 0; i < positions.length; i += 3) {
        positions[i] -= speedMultiplier * 1.6; // Wind velocity along X
        positions[i + 1] -= speedMultiplier * 0.7; // Gravity descent
        positions[i + 2] += Math.sin(state.clock.elapsedTime + i) * 0.02;

        // Wrap around boundaries
        if (positions[i + 1] < 0) positions[i + 1] = 28;
        if (positions[i] < -60) positions[i] = 60;
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // 2. Animate Ocean Waves for Sagar Deep Platform
    if (oceanRef.current && isOffshore && oceanGeo) {
      const pos = oceanGeo.attributes.position;
      const time = state.clock.elapsedTime * 1.5;
      const waveAmplitude = Math.max(0.4, (windSpeedKmh / 40) * 0.9);

      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i);
        const v = pos.getY(i);
        const z =
          Math.sin(u * 0.15 + time) * Math.cos(v * 0.12 + time * 0.8) * waveAmplitude +
          Math.sin(u * 0.25 - time * 0.6) * 0.3;
        pos.setZ(i, z);
      }
      pos.needsUpdate = true;
      oceanGeo.computeVertexNormals();
    }
  });

  return (
    <>
      {/* Dynamic Atmospheric Fog & Background Color */}
      <color attach="background" args={[fogColor]} />
      <fogExp2 attach="fog" args={[fogColor, isBlizzard ? 0.038 : 0.012]} />

      {/* Dynamic Sun & Ambient Lights */}
      <ambientLight intensity={isLightMode ? (isBlizzard ? 0.6 : 0.9) : 0.5} />
      <directionalLight
        position={[25, 45, 20]}
        intensity={isBlizzard ? 0.5 : isLightMode ? 1.4 : 0.8}
        color={isPolar ? '#bfdbfe' : isHanle ? '#fef08a' : '#bae6fd'}
        castShadow
      />
      <pointLight position={[-20, 20, -20]} intensity={0.4} color="#38bdf8" />

      {/* ============================================================== */}
      {/* 1. TERRAIN TYPE: POLAR SNOW PLANE (ANTARCTICA) */}
      {/* ============================================================== */}
      {isPolar && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[180, 180, 32, 32]} />
            <meshStandardMaterial
              color={isLightMode ? '#f1f5f9' : '#0f172a'}
              roughness={0.85}
              metalness={0.15}
            />
          </mesh>

          {/* Drifting Polar Snow Particles */}
          {particleCount > 0 && (
            <points ref={particlesRef}>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  args={[particlePositions, 3]}
                />
              </bufferGeometry>
              <pointsMaterial
                color="#ffffff"
                size={isBlizzard ? 0.38 : 0.22}
                transparent
                opacity={isBlizzard ? 0.85 : 0.6}
              />
            </points>
          )}
        </>
      )}

      {/* ============================================================== */}
      {/* 2. TERRAIN TYPE: RUGGED MOUNTAIN PEAKS (HANLE IAO) */}
      {/* ============================================================== */}
      {isHanle && mountainGeo && (
        <mesh
          geometry={mountainGeo}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            color={isLightMode ? '#94a3b8' : '#334155'}
            roughness={0.92}
            metalness={0.08}
            flatShading
          />
        </mesh>
      )}

      {/* ============================================================== */}
      {/* 3. TERRAIN TYPE: ANIMATED DEEPWATER OCEAN (SAGAR DEEP RIG) */}
      {/* ============================================================== */}
      {isOffshore && oceanGeo && (
        <mesh
          ref={oceanRef}
          geometry={oceanGeo}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            color={isLightMode ? '#0284c7' : '#0c4a6e'}
            roughness={0.12}
            metalness={0.8}
            wireframe={false}
          />
        </mesh>
      )}
    </>
  );
};
