import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { StationProfile } from '../config';
import { EngineSimulationState } from '../engine/simulator';

interface StationPodsProps {
  profile: StationProfile;
  simulationState: EngineSimulationState | null;
  selectedPodId: string | null;
  onSelectPod: (podId: string) => void;
  onHoverPod: (pod: { id: string; name: string; status: string; powerKW?: number } | null) => void;
  isCascadeActive: boolean;
}

export const StationPods: React.FC<StationPodsProps> = ({
  profile,
  simulationState,
  selectedPodId,
  onSelectPod,
  onHoverPod,
  isCascadeActive,
}) => {
  const isBharati = profile.id === 'bharati';
  const isMaitri = profile.id === 'maitri';
  const isHanle = profile.id === 'hanle_observatory';
  const isOffshore = profile.id === 'offshore_rig';

  const gen2 = simulationState?.gen2;
  const hvacDemand = simulationState?.hvacDemandKW.value ?? 85;
  const isGen2Warning = gen2?.status === 'warning';
  const isGen2Critical = gen2?.status === 'critical' || gen2?.status === 'tripped';
  const isGen2Isolated = gen2?.status === 'isolated';

  // Severity color calculation
  const getPowerPodColor = () => {
    if (isGen2Critical) return '#ef4444';
    if (isGen2Warning) return '#f59e0b';
    if (isGen2Isolated) return '#64748b';
    return isOffshore ? '#eab308' : '#10b981';
  };

  const getPowerPodEmissive = () => {
    if (isGen2Critical) return '#dc2626';
    if (isGen2Warning) return '#d97706';
    if (isGen2Isolated) return '#334155';
    return '#059669';
  };

  // Pulsing animation for warning and critical states
  const pwrMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const cascadeGlowRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    if (pwrMatRef.current) {
      if (isGen2Critical) {
        pwrMatRef.current.emissiveIntensity = 0.45 + Math.sin(time * 8) * 0.4;
      } else if (isGen2Warning) {
        pwrMatRef.current.emissiveIntensity = 0.3 + Math.sin(time * 3.5) * 0.3;
      } else {
        pwrMatRef.current.emissiveIntensity = 0.15;
      }
    }
    if (cascadeGlowRef.current && isCascadeActive) {
      cascadeGlowRef.current.emissiveIntensity = 0.45 + Math.sin(time * 5) * 0.35;
    }
  });

  // =========================================================================
  // MODEL 1: BHARATI ANTARCTIC RESEARCH STATION (MODERN AERODYNAMIC PODS)
  // =========================================================================
  if (isBharati) {
    return (
      <group>
        {/* Elevated Structural Stilts with Cross-Braces */}
        <group>
          {[
            [-3, 1.6, -1.8], [3, 1.6, -1.8],
            [-3, 1.6, 1.8], [3, 1.6, 1.8],
            [-8.5, 1.4, -1.5], [-8.5, 1.4, 1.5],
            [-6.5, 1.4, 0], [-10.5, 1.4, 0],
            [8.5, 1.4, -1.5], [8.5, 1.4, 1.5],
            [0, 1.5, -6.5], [-2, 1.5, -6.5], [2, 1.5, -6.5],
          ].map(([x, y, z], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <cylinderGeometry args={[0.28, 0.32, y * 2, 16]} />
              <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
          {/* Diagonal Seismic Trusses */}
          {[[-3, 1.6, 0], [3, 1.6, 0], [-8.5, 1.4, 0], [8.5, 1.4, 0]].map(([x, y, z], idx) => (
            <mesh key={`b-brace-${idx}`} position={[x, y, z]} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.15, 2.8, 0.15]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Enclosed Gangways */}
        <group>
          <mesh position={[-4.8, 3.2, 0]}>
            <boxGeometry args={[3.2, 1.8, 1.6]} />
            <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[4.8, 3.2, 0]}>
            <boxGeometry args={[3.2, 1.8, 1.6]} />
            <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, 3.2, -3.8]}>
            <boxGeometry args={[1.6, 1.8, 3.2]} />
            <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.5} />
          </mesh>
        </group>

        {/* 1. Habitation & Crew Core (pod-hab) */}
        <group
          position={[0, 3.4, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-hab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-hab', name: 'Habitation Core', status: 'Nominal (21.2°C)', powerKW: hvacDemand });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[7.2, 2.6, 4.4]} />
            <meshStandardMaterial
              ref={cascadeGlowRef}
              color={isCascadeActive ? '#f97316' : '#38bdf8'}
              emissive={isCascadeActive ? '#ea580c' : '#0284c7'}
              emissiveIntensity={0.2}
              metalness={0.35}
              roughness={0.3}
              transparent={selectedPodId === 'pod-hab'}
              opacity={selectedPodId === 'pod-hab' ? 0.3 : 1.0}
            />
          </mesh>
          {/* Double-Glazed Observation Strip */}
          <mesh position={[0, 0.4, 2.22]}>
            <boxGeometry args={[5.8, 0.7, 0.05]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.5} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.4, -2.22]}>
            <boxGeometry args={[5.8, 0.7, 0.05]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.5} roughness={0.1} />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <cylinderGeometry args={[1.8, 2.2, 0.6, 24]} />
            <meshStandardMaterial color="#0284c7" metalness={0.5} roughness={0.2} />
          </mesh>
        </group>

        {/* 2. Cogeneration Power Complex (pod-pwr) */}
        <group
          position={[-8.8, 3.0, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-pwr'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({
              id: 'pod-pwr',
              name: 'Cogeneration Power Complex',
              status: isGen2Critical ? 'CRITICAL (Trip)' : isGen2Warning ? 'WARNING' : 'Nominal',
              powerKW: simulationState?.totalDemandKW.value,
            });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[4.8, 2.8, 4.2]} />
            <meshStandardMaterial
              ref={pwrMatRef}
              color={getPowerPodColor()}
              emissive={getPowerPodEmissive()}
              emissiveIntensity={0.25}
              metalness={0.4}
              roughness={0.35}
              transparent={selectedPodId === 'pod-pwr'}
              opacity={selectedPodId === 'pod-pwr' ? 0.25 : 1.0}
            />
          </mesh>
          {/* Structural Heavy Ribs */}
          {[-1.8, 0, 1.8].map((x, i) => (
            <mesh key={i} position={[x, 0, 0]}>
              <boxGeometry args={[0.2, 2.9, 4.3]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
          ))}
          {/* Triple Diesel Exhaust Stacks with Heat Rings */}
          {[-1.2, 0, 1.2].map((x, i) => (
            <group key={`exhaust-${i}`} position={[x, 2.2, -1.2]}>
              <mesh>
                <cylinderGeometry args={[0.2, 0.2, 1.6, 16]} />
                <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.7, 0]}>
                <torusGeometry args={[0.24, 0.05, 8, 16]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 3. Earth Science Laboratories (pod-lab) */}
        <group
          position={[8.8, 3.0, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-lab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-lab', name: 'Earth Science Laboratories', status: 'Nominal', powerKW: 42 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[4.8, 2.8, 4.2]} />
            <meshStandardMaterial
              color="#6366f1"
              emissive="#4338ca"
              emissiveIntensity={0.15}
              metalness={0.3}
              roughness={0.4}
              transparent={selectedPodId === 'pod-lab'}
              opacity={selectedPodId === 'pod-lab' ? 0.3 : 1.0}
            />
          </mesh>
          <mesh position={[1.4, 2.4, 1.2]}>
            <cylinderGeometry args={[0.08, 0.08, 2.0, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} />
          </mesh>
        </group>

        {/* 4. Life Support & Utility Pod (pod-lif) */}
        <group
          position={[0, 3.2, -7.0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-lif'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-lif', name: 'Life Support & Potable Utilities', status: 'Nominal', powerKW: 26 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[5.2, 2.6, 3.8]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#059669"
              emissiveIntensity={0.15}
              metalness={0.3}
              roughness={0.4}
              transparent={selectedPodId === 'pod-lif'}
              opacity={selectedPodId === 'pod-lif' ? 0.3 : 1.0}
            />
          </mesh>
          {[-1.6, 1.6].map((x, i) => (
            <mesh key={i} position={[x, 0.2, 2.0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.7, 0.7, 1.8, 16]} />
              <meshStandardMaterial color="#38bdf8" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* 5. ISRO Satcom Radome (pod-com) */}
        <group
          position={[0, 6.2, 2.8]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-com'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-com', name: 'ISRO Satellite Telemetry Radome', status: 'Active Tracking', powerKW: 18 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.6, 0.8, 0.8, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.6} />
          </mesh>
          <mesh>
            <sphereGeometry args={[1.7, 32, 24]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.1} />
          </mesh>
        </group>

        {/* 6. Polar Fuel Bladders & Containment (fuel-tank) */}
        <group
          position={[-14.5, 1.8, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('fuel-tank'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'fuel-tank', name: 'Polar Fuel Reserves', status: 'Nominal (24,000L)' });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {[-1.2, 1.2].map((z, i) => (
            <mesh key={i} position={[0, 0.2, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.9, 0.9, 3.6, 20]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, -0.9, 0]}>
            <boxGeometry args={[4.2, 0.4, 3.8]} />
            <meshStandardMaterial color="#475569" roughness={0.9} />
          </mesh>
          <mesh position={[2.8, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.12, 0.12, 2.8, 12]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} />
          </mesh>
        </group>
      </group>
    );
  }

  // =========================================================================
  // MODEL 2: MAITRI RESEARCH STATION (ICONIC CONTAINERIZED MODULAR COMPOUND)
  // =========================================================================
  if (isMaitri) {
    return (
      <group>
        {/* Rocky Oasis Moraine Footings */}
        <group>
          {[
            [-5, 0.8, -3], [0, 0.8, -3], [5, 0.8, -3],
            [-5, 0.8, 3], [0, 0.8, 3], [5, 0.8, 3],
            [-9, 0.8, 0], [9, 0.8, 0],
          ].map(([x, y, z], idx) => (
            <mesh key={`m-foot-${idx}`} position={[x, y, z]}>
              <boxGeometry args={[1.2, 1.6, 1.2]} />
              <meshStandardMaterial color="#475569" roughness={0.9} />
            </mesh>
          ))}
        </group>

        {/* 1. Maitri Main Habitation Block (pod-hab / pod-m-main) */}
        {/* Classic interlocking orange/amber and white insulated ISO container blocks */}
        <group
          position={[0, 2.6, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-hab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-hab', name: 'Maitri Main Habitation Block', status: 'Nominal (22 Crew)', powerKW: 55 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Main Two-Story Interlocking Container Complex */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[8.8, 2.6, 4.8]} />
            <meshStandardMaterial
              ref={cascadeGlowRef}
              color={isCascadeActive ? '#f97316' : '#ea580c'} // Iconic Indian Antarctic Orange
              emissive={isCascadeActive ? '#c2410c' : '#9a3412'}
              emissiveIntensity={0.2}
              roughness={0.4}
              metalness={0.3}
              transparent={selectedPodId === 'pod-hab'}
              opacity={selectedPodId === 'pod-hab' ? 0.3 : 1.0}
            />
          </mesh>

          {/* White Insulated Upper Quarters Layer */}
          <mesh position={[0, 1.7, 0]}>
            <boxGeometry args={[7.2, 1.2, 3.8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
          </mesh>

          {/* Exterior Steel Walkway & Entrance Airlock Porch */}
          <mesh position={[0, -0.6, 2.8]}>
            <boxGeometry args={[9.2, 0.2, 1.4]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.6, 2.8]}>
            <boxGeometry args={[2.0, 2.2, 1.2]} />
            <meshStandardMaterial color="#ea580c" metalness={0.3} />
          </mesh>
          {/* Container Corrugation Visual Ribs */}
          {[-3.5, -2, -0.5, 1, 2.5, 4].map((x, i) => (
            <mesh key={`m-rib-${i}`} position={[x, 0, 2.42]}>
              <boxGeometry args={[0.08, 2.4, 0.05]} />
              <meshStandardMaterial color="#9a3412" />
            </mesh>
          ))}
        </group>

        {/* 2. Maitri Generator Room #1 & #2 (pod-pwr / pod-m-pwr) */}
        <group
          position={[-7.8, 2.3, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-pwr'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({
              id: 'pod-pwr',
              name: 'Maitri Generator Room #1 & #2',
              status: isGen2Critical ? 'CRITICAL (Trip)' : isGen2Warning ? 'WARNING' : 'Nominal',
              powerKW: simulationState?.totalDemandKW.value,
            });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Heavy Corrugated Generator Shed */}
          <mesh>
            <boxGeometry args={[4.6, 2.6, 4.0]} />
            <meshStandardMaterial
              ref={pwrMatRef}
              color={getPowerPodColor()}
              emissive={getPowerPodEmissive()}
              emissiveIntensity={0.25}
              metalness={0.5}
              roughness={0.35}
              transparent={selectedPodId === 'pod-pwr'}
              opacity={selectedPodId === 'pod-pwr' ? 0.3 : 1.0}
            />
          </mesh>
          {/* Dual Tall Industrial Chimneys */}
          {[-0.8, 0.8].map((x, i) => (
            <mesh key={`m-chim-${i}`} position={[x, 2.4, -0.8]}>
              <cylinderGeometry args={[0.22, 0.22, 2.8, 16]} />
              <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>

        {/* 3. Lake Priyadarshini Pump Station (pod-lif / pod-m-water) */}
        <group
          position={[7.8, 2.0, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-lif'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-lif', name: 'Lake Priyadarshini Water Station', status: 'Pumping Fresh Water', powerKW: 30 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <cylinderGeometry args={[1.8, 1.8, 2.4, 20]} />
            <meshStandardMaterial color="#0284c7" metalness={0.5} roughness={0.3} />
          </mesh>
          {/* Overland Heated Pipeline Running to Lake */}
          <mesh position={[2.8, -0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 4.2, 12]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.8} />
          </mesh>
        </group>

        {/* 4. Radio Communications Tower (pod-com) */}
        <group
          position={[0, 6.0, -4.5]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-com'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-com', name: 'HF/VHF Radio Communications Mast', status: 'Online (GSAT/HF)' });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Tall Lattice Mast */}
          <mesh position={[0, 2.0, 0]}>
            <cylinderGeometry args={[0.1, 0.35, 7.5, 6]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} wireframe />
          </mesh>
          {/* Dipole Cross-Arms */}
          {[-1.2, 0, 1.2].map((y, i) => (
            <mesh key={`m-dipole-${i}`} position={[0, 3.5 + y, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 2.6, 6]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} />
            </mesh>
          ))}
        </group>

        {/* 5. Fuel Storage Tank Skids (fuel-tank) */}
        <group
          position={[-12.5, 1.5, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('fuel-tank'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'fuel-tank', name: 'Polar Fuel Skids', status: 'Diesel Tanks (28,000L)' });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.0, 1.0, 4.2, 16]} />
            <meshStandardMaterial color="#ca8a04" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.6, 0]}>
            <boxGeometry args={[4.6, 0.3, 2.8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} />
          </mesh>
        </group>
      </group>
    );
  }

  // =========================================================================
  // MODEL 3: HANLE OBSERVATORY (MOUNTAINTOP TELESCOPE DOME & SOLAR HYBRID)
  // =========================================================================
  if (isHanle) {
    return (
      <group>
        {/* Anti-vibration Concrete Telescope Pier Plinth */}
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[5.6, 6.2, 2.4, 32]} />
          <meshStandardMaterial color="#64748b" roughness={0.9} metalness={0.1} />
        </mesh>

        {/* 1. 2-Meter Optical Telescope Dome (pod-lab / pod-h-dome) */}
        <group
          position={[0, 4.2, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-lab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-lab', name: 'Himalayan Chandra Telescope Dome', status: 'Operational Seeing (0.8")', powerKW: 45 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Insulated White Cylindrical Lower Base */}
          <mesh position={[0, -0.8, 0]}>
            <cylinderGeometry args={[4.6, 4.6, 2.8, 32]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
          </mesh>

          {/* Rotating Astronomical Hemispherical Dome */}
          <mesh position={[0, 0.6, 0]}>
            <sphereGeometry args={[4.6, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#e0f2fe" roughness={0.25} metalness={0.35} />
          </mesh>

          {/* Iconic Optical Slit Aperture */}
          <mesh position={[0, 1.2, 2.6]}>
            <boxGeometry args={[1.5, 3.8, 4.4]} />
            <meshStandardMaterial color="#0284c7" metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Secondary Mirror Central Housing inside Slit */}
          <mesh position={[0, 1.8, 1.2]}>
            <cylinderGeometry args={[0.5, 0.5, 1.0, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} />
          </mesh>
        </group>

        {/* 2. Astronomical Control & Cryogenic Operations Annex (pod-hab / pod-h-crew) */}
        <group
          position={[7.2, 1.8, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-hab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-hab', name: 'Control & Cryogenic Operations Annex', status: 'Pressurized (8 Crew)', powerKW: 35 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[4.8, 2.4, 4.2]} />
            <meshStandardMaterial
              ref={cascadeGlowRef}
              color={isCascadeActive ? '#f97316' : '#38bdf8'}
              emissive={isCascadeActive ? '#ea580c' : '#0284c7'}
              emissiveIntensity={0.2}
              roughness={0.4}
              metalness={0.3}
              transparent={selectedPodId === 'pod-hab'}
              opacity={selectedPodId === 'pod-hab' ? 0.3 : 1.0}
            />
          </mesh>
          {/* Cryogenic Dewar Tank */}
          <mesh position={[2.0, 0.4, 2.0]}>
            <cylinderGeometry args={[0.5, 0.5, 1.2, 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} />
          </mesh>
        </group>

        {/* 3. Solar & High-Altitude Diesel Hybrid Center (pod-pwr / pod-h-pwr) */}
        <group
          position={[-7.5, 1.8, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-pwr'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({
              id: 'pod-pwr',
              name: 'Solar-Diesel Hybrid Power Center',
              status: isGen2Critical ? 'CRITICAL (Trip)' : isGen2Warning ? 'WARNING' : 'Nominal',
              powerKW: simulationState?.totalDemandKW.value,
            });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Diesel Generator Enclosure */}
          <mesh position={[-1.2, 0, 0]}>
            <boxGeometry args={[3.2, 2.2, 3.2]} />
            <meshStandardMaterial
              ref={pwrMatRef}
              color={getPowerPodColor()}
              emissive={getPowerPodEmissive()}
              emissiveIntensity={0.25}
              metalness={0.5}
              roughness={0.4}
              transparent={selectedPodId === 'pod-pwr'}
              opacity={selectedPodId === 'pod-pwr' ? 0.3 : 1.0}
            />
          </mesh>

          {/* 2 Angled Solar PV Panel Banks (tilted at 35° facing South) */}
          {[1.4, 2.6].map((x, i) => (
            <mesh key={`h-solar-${i}`} position={[x, 0.2, 0]} rotation={[Math.PI / 6, 0, 0]}>
              <boxGeometry args={[0.9, 0.1, 2.8]} />
              <meshStandardMaterial color="#1e3a8a" metalness={0.8} roughness={0.15} />
            </mesh>
          ))}
        </group>

        {/* 4. Seeing & Meteorological Mast (pod-com) */}
        <group
          position={[0, 7.5, -4.5]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-com'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-com', name: 'DIMM Seeing & Meteorological Mast', status: 'Online (Wind 12 m/s)' });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <cylinderGeometry args={[0.08, 0.12, 5.5, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} />
          </mesh>
          <mesh position={[0, 2.8, 0]}>
            <sphereGeometry args={[0.3, 12, 12]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.5} />
          </mesh>
        </group>
      </group>
    );
  }

  // =========================================================================
  // MODEL 4: SAGAR DEEP OFFSHORE PLATFORM (MARINE SEMI-SUBMERSIBLE RIG)
  // =========================================================================
  if (isOffshore) {
    return (
      <group>
        {/* 4 Massive Tension-Leg / Semi-Submersible Marine Columns emerging from water */}
        <group>
          {[
            [-6.5, 3.5, -6.5],
            [6.5, 3.5, -6.5],
            [-6.5, 3.5, 6.5],
            [6.5, 3.5, 6.5],
          ].map(([x, y, z], idx) => (
            <group key={`s-col-${idx}`} position={[x, y, z]}>
              {/* Caisson Column */}
              <mesh>
                <cylinderGeometry args={[1.6, 1.8, 9.5, 24]} />
                <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.4} />
              </mesh>
              {/* Splash-Zone Marine Markings */}
              <mesh position={[0, -1.8, 0]}>
                <cylinderGeometry args={[1.62, 1.62, 1.2, 24]} />
                <meshStandardMaterial color="#eab308" metalness={0.4} />
              </mesh>
            </group>
          ))}

          {/* Heavy Underwater Tubular Cross-Braces */}
          <mesh position={[0, 1.5, -6.5]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.4, 0.4, 13.0, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} />
          </mesh>
          <mesh position={[0, 1.5, 6.5]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.4, 0.4, 13.0, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} />
          </mesh>
          <mesh position={[-6.5, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 13.0, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} />
          </mesh>
          <mesh position={[6.5, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 13.0, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} />
          </mesh>
        </group>

        {/* 1. Main Production & Drilling Deck (pod-lab / pod-s-deck) */}
        <group
          position={[0, 7.8, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-lab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-lab', name: 'Main Production & Drilling Deck', status: 'Extracting (Manifold Active)', powerKW: 180 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Lower Cellar Deck */}
          <mesh position={[0, -0.9, 0]}>
            <boxGeometry args={[17.0, 0.6, 17.0]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.6} />
          </mesh>

          {/* Upper Deck Plating with Safety Yellow Border */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[16.6, 0.8, 16.6]} />
            <meshStandardMaterial color="#ca8a04" roughness={0.5} metalness={0.3} />
          </mesh>

          {/* Towering Steel Lattice Drilling Derrick Mast (15m height) */}
          <mesh position={[0, 7.5, 0]}>
            <cylinderGeometry args={[1.2, 3.2, 14.5, 4]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} wireframe />
          </mesh>
          <mesh position={[0, 14.8, 0]}>
            <boxGeometry args={[1.8, 0.8, 1.8]} />
            <meshStandardMaterial color="#ef4444" metalness={0.6} />
          </mesh>

          {/* Deck Pedestal Crane with Lattice Boom */}
          <group position={[6.5, 1.5, 4.5]}>
            <mesh>
              <cylinderGeometry args={[0.6, 0.6, 2.2, 16]} />
              <meshStandardMaterial color="#eab308" metalness={0.6} />
            </mesh>
            <mesh position={[-2.2, 2.2, 0]} rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[4.8, 0.25, 0.35]} />
              <meshStandardMaterial color="#ca8a04" metalness={0.8} />
            </mesh>
          </group>
        </group>

        {/* 2. Dual-Fuel Marine Gas Turbine Module (pod-pwr / pod-s-pwr) */}
        <group
          position={[-5.8, 9.2, 0]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-pwr'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({
              id: 'pod-pwr',
              name: 'Marine Gas Turbine Generator Module',
              status: isGen2Critical ? 'CRITICAL (Trip)' : isGen2Warning ? 'WARNING' : 'Nominal',
              powerKW: simulationState?.totalDemandKW.value,
            });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[4.5, 2.8, 4.8]} />
            <meshStandardMaterial
              ref={pwrMatRef}
              color={getPowerPodColor()}
              emissive={getPowerPodEmissive()}
              emissiveIntensity={0.25}
              metalness={0.55}
              roughness={0.35}
              transparent={selectedPodId === 'pod-pwr'}
              opacity={selectedPodId === 'pod-pwr' ? 0.3 : 1.0}
            />
          </mesh>
          {/* Twin Rectangular Marine Turbine Exhaust Uptakes */}
          {[-1.0, 1.0].map((z, i) => (
            <mesh key={`s-turb-${i}`} position={[0, 2.2, z]}>
              <boxGeometry args={[1.2, 1.8, 1.2]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} />
            </mesh>
          ))}
        </group>

        {/* 3. Offshore Living Quarters & Central Control Room (pod-hab / pod-s-hab) */}
        <group
          position={[5.5, 9.5, -1.5]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-hab'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-hab', name: 'Offshore Accommodation Block', status: 'Pressurized (45 Personnel)', powerKW: 80 });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          <mesh>
            <boxGeometry args={[4.8, 3.6, 5.5]} />
            <meshStandardMaterial
              ref={cascadeGlowRef}
              color={isCascadeActive ? '#f97316' : '#f8fafc'}
              emissive={isCascadeActive ? '#ea580c' : '#0284c7'}
              emissiveIntensity={0.2}
              roughness={0.3}
              metalness={0.3}
              transparent={selectedPodId === 'pod-hab'}
              opacity={selectedPodId === 'pod-hab' ? 0.3 : 1.0}
            />
          </mesh>
          {/* TEMPSC Lifeboats on Davits */}
          {[-1.5, 1.5].map((z, i) => (
            <mesh key={`s-boat-${i}`} position={[2.8, -0.6, z]}>
              <capsuleGeometry args={[0.5, 1.4, 8, 16]} />
              <meshStandardMaterial color="#f97316" roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* 4. Cantilevered Offshore Helideck (pod-com) */}
        <group
          position={[5.5, 12.0, 3.8]}
          onClick={(e) => { e.stopPropagation(); onSelectPod('pod-com'); }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverPod({ id: 'pod-com', name: 'Offshore Cantilevered Helideck', status: 'Clear for Sikorsky S-92' });
          }}
          onPointerOut={() => onHoverPod(null)}
        >
          {/* Octagonal Helipad Surface */}
          <mesh>
            <cylinderGeometry args={[3.2, 3.2, 0.4, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Yellow Safety Perimeter Circle */}
          <mesh position={[0, 0.22, 0]}>
            <ringGeometry args={[2.0, 2.3, 32]} />
            <meshStandardMaterial color="#eab308" />
          </mesh>
          {/* Helipad 'H' Marking */}
          <mesh position={[-0.6, 0.23, 0]}>
            <planeGeometry args={[0.25, 1.6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.6, 0.23, 0]}>
            <planeGeometry args={[0.25, 1.6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0.23, 0]}>
            <planeGeometry args={[1.2, 0.25]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>

        {/* 5. Diagonal Flare Boom extending out over ocean */}
        <group position={[-6.5, 8.5, -6.5]} rotation={[0, Math.PI / 4, Math.PI / 4]}>
          <mesh position={[0, 4.5, 0]}>
            <cylinderGeometry args={[0.15, 0.45, 9.0, 4]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} wireframe />
          </mesh>
          <mesh position={[0, 9.2, 0]}>
            <sphereGeometry args={[0.4, 12, 12]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.8} />
          </mesh>
        </group>
      </group>
    );
  }

  return null;
};
