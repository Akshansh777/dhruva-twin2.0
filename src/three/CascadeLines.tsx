import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface CascadeLinesProps {
  isActive: boolean;
}

export const CascadeLines: React.FC<CascadeLinesProps> = ({ isActive }) => {
  if (!isActive) return null;

  // Key nodes along the physical causal chain:
  // Node 1: Gen-02 Bearing #B-42 [-10.0, 3.4, 0.6]
  // Node 2: Alternator & Breaker [-8.0, 3.6, 0]
  // Node 3: Microgrid Tie-Line [-4.4, 3.3, 0]
  // Node 4: Habitat Central HVAC Boiler [-1.4, 3.9, 0]
  // Node 5: Living Quarters Enclosure [1.0, 4.0, 0]
  const curvePoints = useMemo(() => {
    return [
      new THREE.Vector3(-10.0, 3.4, 0.6),
      new THREE.Vector3(-8.0, 3.6, 0.0),
      new THREE.Vector3(-4.4, 3.3, 0.0),
      new THREE.Vector3(-1.4, 3.9, 0.0),
      new THREE.Vector3(1.0, 4.0, 0.0),
    ];
  }, []);

  const tubeGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    return new THREE.TubeGeometry(curve, 64, 0.09, 8, false);
  }, [curvePoints]);

  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    if (matRef.current) {
      const time = state.clock.elapsedTime;
      matRef.current.emissiveIntensity = 0.6 + Math.sin(time * 6) * 0.4;
    }
  });

  return (
    <group>
      {/* 3D Glowing Energy / Causal Conduit */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          ref={matRef}
          color="#f43f5e"
          emissive="#ef4444"
          emissiveIntensity={0.8}
          transparent
          opacity={0.85}
          roughness={0.2}
        />
      </mesh>

      {/* Causal Node Beacons */}
      {curvePoints.map((pt, i) => (
        <group key={i} position={pt.toArray()}>
          <mesh>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.9} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </group>
  );
};
