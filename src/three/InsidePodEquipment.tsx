import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EquipmentPartDef } from './types';
import { getPartsForPod } from './partsData';
import { EngineSimulationState } from '../engine/simulator';

interface InsidePodEquipmentProps {
  podId: string;
  simulationState: EngineSimulationState | null;
  selectedPartId: string | null;
  onSelectPart: (part: EquipmentPartDef) => void;
  onHoverPart: (part: EquipmentPartDef | null) => void;
}

export const InsidePodEquipment: React.FC<InsidePodEquipmentProps> = ({
  podId,
  simulationState,
  selectedPartId,
  onSelectPart,
  onHoverPart,
}) => {
  const parts = getPartsForPod(podId);
  const bearingMeshRef = useRef<THREE.Mesh>(null);

  const gen2Vib = simulationState?.gen2.vibrationMmS.value ?? 1.8;
  const isTripped = simulationState?.gen2.tripped;
  const isFaultActive = (simulationState?.gen2FaultActive || gen2Vib >= 2.5) && !simulationState?.gen2.isIsolated;

  // Pulse degraded bearing part
  useFrame((state) => {
    if (bearingMeshRef.current && isFaultActive) {
      const scale = 1.0 + Math.sin(state.clock.elapsedTime * 6) * 0.08;
      bearingMeshRef.current.scale.set(scale, scale, scale);
    }
  });

  // Base pod position offset so equipment appears inside the selected pod
  const getPodWorldOffset = (pId: string): [number, number, number] => {
    switch (pId) {
      case 'pod-pwr':
      case 'pod-m-pwr':
        return [-8.8, 3.0, 0];
      case 'pod-h-pwr':
        return [-7.5, 2.0, 0];
      case 'pod-s-pwr':
        return [-5.8, 9.2, 0];

      case 'pod-hab':
      case 'pod-m-main':
        return [0, 3.4, 0];
      case 'pod-h-crew':
        return [7.2, 2.0, 0];
      case 'pod-s-hab':
        return [5.5, 9.5, -1.5];

      case 'pod-lif':
      case 'pod-m-water':
        return [0, 3.2, -7.0];

      case 'fuel-tank':
        return [-14.5, 1.8, 0];

      case 'pod-com':
        return [0, 6.2, 2.8];

      case 'pod-lab':
        return [8.8, 3.0, 0];
      case 'pod-h-dome':
        return [0, 4.2, 0];
      case 'pod-s-deck':
        return [0, 7.8, 0];

      default:
        return [0, 3.0, 0];
    }
  };

  const podOffset = getPodWorldOffset(podId);

  return (
    <group position={podOffset}>
      {/* Interior Floor Grid Plating */}
      <mesh position={[0, -1.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.2, 3.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>

      {/* Internal Equipment Meshes */}
      {parts.map((part) => {
        const isSelected = selectedPartId === part.id;
        const isDegradedBearing = part.id === 'part-gen2-bearing' && isFaultActive;

        const partColor = isTripped && part.id === 'part-gen2-bearing'
          ? '#ef4444'
          : isDegradedBearing
          ? '#f43f5e'
          : isSelected
          ? '#38bdf8'
          : '#94a3b8';

        const emissiveColor = isDegradedBearing || (isTripped && part.id === 'part-gen2-bearing')
          ? '#dc2626'
          : isSelected
          ? '#0284c7'
          : '#1e293b';

        return (
          <group
            key={part.id}
            position={part.localPos}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart(part);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHoverPart(part);
            }}
            onPointerOut={() => onHoverPart(null)}
          >
            {/* 3D Geometry per shape definition */}
            {part.shape === 'torus' ? (
              <mesh ref={part.id === 'part-gen2-bearing' ? bearingMeshRef : undefined}>
                <torusGeometry args={[part.size[0], part.size[1], 16, 32]} />
                <meshStandardMaterial
                  color={partColor}
                  emissive={emissiveColor}
                  emissiveIntensity={isDegradedBearing ? 0.7 : 0.2}
                  metalness={0.8}
                  roughness={0.2}
                />
              </mesh>
            ) : part.shape === 'cylinder' ? (
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[part.size[0] / 2, part.size[0] / 2, part.size[1], 24]} />
                <meshStandardMaterial
                  color={partColor}
                  emissive={emissiveColor}
                  emissiveIntensity={isSelected ? 0.4 : 0.15}
                  metalness={0.6}
                  roughness={0.3}
                />
              </mesh>
            ) : part.shape === 'sphere' ? (
              <mesh>
                <sphereGeometry args={[part.size[0] / 2, 24, 24]} />
                <meshStandardMaterial
                  color={partColor}
                  emissive={emissiveColor}
                  emissiveIntensity={0.25}
                  metalness={0.5}
                />
              </mesh>
            ) : part.shape === 'pipes' ? (
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.08, 0.08, part.size[0], 12]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.2} />
              </mesh>
            ) : (
              <mesh>
                <boxGeometry args={part.size} />
                <meshStandardMaterial
                  color={partColor}
                  emissive={emissiveColor}
                  emissiveIntensity={isSelected ? 0.4 : 0.1}
                  metalness={0.5}
                  roughness={0.4}
                />
              </mesh>
            )}

            {/* Selection Highlight Ring */}
            {isSelected && (
              <mesh position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.6, 0.7, 32]} />
                <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* Warning Beacon if degraded */}
            {isDegradedBearing && (
              <mesh position={[0, 0.6, 0]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshBasicMaterial color="#ef4444" />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};
