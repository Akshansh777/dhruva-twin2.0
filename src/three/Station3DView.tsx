import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { StationProfile } from '../config';
import { EngineSimulationState } from '../engine/simulator';
import { StationViewMode, EquipmentPartDef } from './types';
import { getPartById } from './partsData';
import { EnvironmentScene } from './EnvironmentScene';
import { StationPods } from './StationPods';
import { InsidePodEquipment } from './InsidePodEquipment';
import { CascadeLines } from './CascadeLines';
import { CameraRig } from './CameraRig';
import {
  ChevronRight,
  ArrowLeft,
  Zap,
  Eye,
  RotateCcw,
  Layers,
  AlertTriangle,
  Flame,
  Info,
} from 'lucide-react';

interface Station3DViewProps {
  profile: StationProfile;
  simulationState: EngineSimulationState | null;
  isLightMode: boolean;
  viewMode: StationViewMode;
  selectedPodId: string | null;
  selectedPartId: string | null;
  isCascadeActive: boolean;
  onSelectPod: (podId: string) => void;
  onSelectPart: (part: EquipmentPartDef) => void;
  onBackToOverview: () => void;
  onBackToPod: () => void;
  onToggleCascade: () => void;
}

export const Station3DView: React.FC<Station3DViewProps> = ({
  profile,
  simulationState,
  isLightMode,
  viewMode,
  selectedPodId,
  selectedPartId,
  isCascadeActive,
  onSelectPod,
  onSelectPart,
  onBackToOverview,
  onBackToPod,
  onToggleCascade,
}) => {
  const [hoveredPod, setHoveredPod] = useState<{
    id: string;
    name: string;
    status: string;
    powerKW?: number;
  } | null>(null);

  const [hoveredPart, setHoveredPart] = useState<EquipmentPartDef | null>(null);

  const windSpeed = simulationState?.weather.windSpeed.value ?? 34;
  const ambTemp = simulationState?.weather.ambientTemp.value ?? -22;
  const isBlizzard = windSpeed >= 85;

  const selectedPart = selectedPartId ? getPartById(selectedPartId) ?? null : null;

  // Pod labels map for clean breadcrumb
  const podNameMap: Record<string, string> = {
    'pod-hab': 'Habitation Core',
    'pod-pwr': 'Cogeneration Power Complex',
    'pod-lab': 'Science Laboratories',
    'pod-lif': 'Life Support & Potable Utilities',
    'fuel-tank': 'Polar Fuel Reserves',
    'pod-com': 'Satcom Ground Station',
    'pod-m-main': 'Main Habitation Block',
    'pod-m-pwr': 'Maitri Generator Room',
    'pod-m-water': 'Lake Pump Station',
    'pod-h-dome': 'Optical Telescope Dome',
    'pod-h-pwr': 'Solar-Diesel Hybrid Center',
    'pod-h-crew': 'Living Quarters Annex',
    'pod-s-deck': 'Production & Drill Deck',
    'pod-s-pwr': 'Marine Turbine Module',
    'pod-s-hab': 'Offshore Accommodation',
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* ============================================================== */}
      {/* 1. REACT THREE FIBER CANVAS */}
      {/* ============================================================== */}
      <Canvas
        shadows
        camera={{ position: [0, 16, 32], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        {/* Environment, Sky, Fog, Terrain & Blizzard Snow Particles */}
        <EnvironmentScene
          profile={profile}
          windSpeedKmh={windSpeed}
          ambientTempC={ambTemp}
          isLightMode={isLightMode}
        />

        {/* Dynamic Multi-Pod Modular Structural Architecture */}
        <StationPods
          profile={profile}
          simulationState={simulationState}
          selectedPodId={selectedPodId}
          onSelectPod={onSelectPod}
          onHoverPod={setHoveredPod}
          isCascadeActive={isCascadeActive}
        />

        {/* Internal Equipment Visualizer (Visible when zoomed into a pod or inspecting a part) */}
        {selectedPodId && (
          <InsidePodEquipment
            podId={selectedPodId}
            simulationState={simulationState}
            selectedPartId={selectedPartId}
            onSelectPart={onSelectPart}
            onHoverPart={setHoveredPart}
          />
        )}

        {/* 3D Glowing Causal Cascade Pathway (Gen-02 -> Bus -> HVAC -> Habitat) */}
        <CascadeLines isActive={isCascadeActive} />

        {/* Smooth Camera Interpolation Rig */}
        <CameraRig
          profile={profile}
          viewMode={viewMode}
          selectedPodId={selectedPodId}
          selectedPart={selectedPart}
        />
      </Canvas>

      {/* ============================================================== */}
      {/* 2. 3D HUD NAVIGATION & BREADCRUMB BAR (Top Center) */}
      {/* ============================================================== */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-auto flex items-center gap-2">
        {/* Breadcrumb Container */}
        <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 px-3.5 py-1.5 rounded-full text-xs font-medium shadow-md">
          {/* Station Root */}
          <button
            onClick={onBackToOverview}
            className={`flex items-center gap-1.5 transition-colors ${
              viewMode === 'overview'
                ? 'font-bold text-sky-600 dark:text-sky-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-sky-500'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{profile.name.split(' ')[0]} Station</span>
          </button>

          {/* Pod Segment */}
          {selectedPodId && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <button
                onClick={onBackToPod}
                className={`transition-colors ${
                  viewMode === 'pod-inside'
                    ? 'font-bold text-sky-600 dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-sky-500'
                }`}
              >
                {podNameMap[selectedPodId] || selectedPodId}
              </button>
            </>
          )}

          {/* Part Segment */}
          {selectedPart && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-slate-900 dark:text-white">
                {selectedPart.name}
              </span>
            </>
          )}
        </div>

        {/* Back Button if zoomed into pod or part */}
        {viewMode !== 'overview' && (
          <button
            onClick={viewMode === 'part-detail' ? onBackToPod : onBackToOverview}
            className="flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-md transition-all"
            title="Return to previous view level"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{viewMode === 'part-detail' ? 'Back to Pod' : 'Overview'}</span>
          </button>
        )}

        {/* Cascade View Toggle Button */}
        <button
          onClick={onToggleCascade}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-md transition-all ${
            isCascadeActive
              ? 'bg-rose-600 text-white shadow-rose-600/30 animate-pulse'
              : 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Highlight dependent physical subsystems along the failure chain"
        >
          <Zap className={`w-3.5 h-3.5 ${isCascadeActive ? 'text-amber-200' : 'text-amber-500'}`} />
          <span>Cascade View {isCascadeActive ? 'Active' : ''}</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* 3. HOVER TOOLTIP HUD */}
      {/* ============================================================== */}
      {hoveredPart && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-slate-900/95 text-white backdrop-blur-md border border-sky-500/40 px-4 py-2 rounded-xl text-xs shadow-2xl flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-ping" />
            <div>
              <div className="font-bold text-sky-300">{hoveredPart.name}</div>
              <div className="text-[11px] text-slate-300 font-mono">
                {hoveredPart.nominalMetric} • Nominal: {hoveredPart.nominalValue} {hoveredPart.unit}
              </div>
            </div>
            <span className="text-[10px] text-sky-400 uppercase tracking-widest font-mono border-l border-slate-700 pl-3">
              Click to Inspect
            </span>
          </div>
        </div>
      )}

      {hoveredPod && !hoveredPart && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-slate-900/90 text-white backdrop-blur-md border border-slate-700 px-4 py-2 rounded-xl text-xs shadow-2xl flex items-center gap-3">
            <span
              className={`w-2 h-2 rounded-full ${
                hoveredPod.status.includes('CRITICAL')
                  ? 'bg-rose-500 animate-ping'
                  : hoveredPod.status.includes('WARNING')
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-emerald-400'
              }`}
            />
            <div>
              <div className="font-bold">{hoveredPod.name}</div>
              <div className="text-[11px] text-slate-300 font-mono">
                Status: {hoveredPod.status}
                {hoveredPod.powerKW !== undefined && ` • Load: ${hoveredPod.powerKW.toFixed(0)} kW`}
              </div>
            </div>
            <span className="text-[10px] text-sky-400 uppercase tracking-widest font-mono border-l border-slate-700 pl-3">
              Click to Enter Pod
            </span>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. SEVERE STORM / ALARM BANNERS */}
      {/* ============================================================== */}
      <div className="absolute top-14 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center space-y-2">
        {isBlizzard && (
          <div className="bg-rose-500/90 text-white backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-semibold shadow-lg flex items-center justify-center gap-2 pointer-events-auto animate-pulse">
            <AlertTriangle className="w-4 h-4 text-amber-200" />
            <span>Severe Polar Storm Active (Wind {windSpeed.toFixed(0)} km/h • Snow Drift Dispersion Active)</span>
          </div>
        )}

        {simulationState?.gen2Tripped && (
          <div className="bg-rose-600 text-white backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold shadow-xl flex items-center justify-center gap-2 pointer-events-auto animate-bounce">
            <Flame className="w-4 h-4 text-yellow-300" />
            <span>CRITICAL ALARM: Gen-02 Bearing Tripped at 5.5 mm/s! Standby Unit Bearing Full Station Load.</span>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 5. 3D INTERACTION GUIDE HINT (Bottom Center) */}
      {/* ============================================================== */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden md:block">
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 px-4 py-1.5 rounded-full font-mono shadow-sm flex items-center gap-3">
          <span>Click pod to fly in</span>
          <span>•</span>
          <span>Click internal part for telemetry inspection</span>
          <span>•</span>
          <span>Drag mouse to orbit camera</span>
        </div>
      </div>
    </div>
  );
};
