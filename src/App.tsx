import React, { useEffect, useState } from 'react';
import { useTelemetryStore } from './engine/store';
import { Header } from './ui/Header';
import { ControlBar } from './ui/ControlBar';
import { LeftConsolePanel } from './ui/LeftConsolePanel';
import { RightConsolePanel } from './ui/RightConsolePanel';
import { ConsoleBottomBar } from './ui/ConsoleBottomBar';
import { Station3DView } from './three/Station3DView';
import { ModelInfoModal } from './ui/ModelInfoModal';
import { ExplainabilityDrawer } from './ui/ExplainabilityDrawer';
import { TimelineModal } from './ui/TimelineModal';
import { MaintenanceModal } from './ui/MaintenanceModal';
import { DataAdaptersModal } from './ui/DataAdaptersModal';
import { PrivacyNetworkModal } from './ui/PrivacyNetworkModal';
import { SyncReportModal } from './ui/SyncReportModal';
import { generateRootCauseExplanation } from './engine/reasoning';
import { AlertTriangle, ShieldAlert, Cpu, Wrench } from 'lucide-react';
import { StationViewMode, EquipmentPartDef } from './three/types';
import { getPartById, getPartsForPod } from './three/partsData';
import { PartDetailPanel } from './ui/PartDetailPanel';

export default function App() {
  const {
    currentProfile,
    simulationState,
    timeAcceleration,
    daysToResupply,
    setDaysToResupply,
    isModelInfoOpen,
    setModelInfoOpen,
    isTimelineOpen,
    setTimelineOpen,
    isMaintenanceOpen,
    setMaintenanceOpen,
    isExplainOpen,
    setExplainOpen,
    isAdaptersModalOpen,
    setAdaptersModalOpen,
    isPrivacyOpen,
    setPrivacyOpen,
    isSyncReportOpen,
    setSyncReportOpen,
    selectedExplainAsset,
    setSelectedExplainAsset,
    initEngine,
    injectGen2Fault,
    isolateGen2,
    resetSimulation,
    toastMessage,
    dismissToast,
    isWeatherLoading,
  } = useTelemetryStore();

  const [isLightMode, setIsLightMode] = useState(true); // Default to light UI as requested
  const [viewMode, setViewMode] = useState<StationViewMode>('overview');
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [isCascadeActive, setIsCascadeActive] = useState<boolean>(false);

  // Initialize edge engine on component mount
  useEffect(() => {
    initEngine();
  }, [initEngine]);

  // Synchronize document dark class
  useEffect(() => {
    if (isLightMode) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, [isLightMode]);

  const windSpeed = simulationState?.weather.windSpeed.value ?? 34;
  const ambTemp = simulationState?.weather.ambientTemp.value ?? -22;
  const gen2Status = simulationState?.gen2.status ?? 'nominal';
  const isBlizzard = windSpeed >= 85;

  const currentExplanation = simulationState
    ? generateRootCauseExplanation(simulationState, selectedExplainAsset || 'gen-02')
    : null;

  const selectedPart = selectedPartId ? getPartById(selectedPartId) : null;
  const podParts = selectedPodId ? getPartsForPod(selectedPodId) : [];

  return (
    <div
      className={`flex flex-col h-screen w-screen overflow-hidden select-none transition-colors duration-300 font-sans ${
        isLightMode ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100 dark'
      }`}
    >
      {/* 1. TOP COMMAND HEADER */}
      <Header
        profile={currentProfile}
        isLightMode={isLightMode}
        onToggleTheme={() => setIsLightMode(!isLightMode)}
        onReset={() => {
          resetSimulation();
          setViewMode('overview');
          setSelectedPodId(null);
          setSelectedPartId(null);
          setIsCascadeActive(false);
        }}
        isWeatherStale={simulationState?.weather.isStale}
      />

      {/* 2. VISIBLE CONTROL BAR (TIME ACCEL, FAULT INJECTION, PROFILE SWITCHER) */}
      <ControlBar />

      {/* 3. MAIN WORKSPACE: 3D VIEW CENTERED WITH FLOATING CONSOLE PANELS */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Central 3D Visualizer Canvas (React Three Fiber) */}
        <div className="absolute inset-0 z-0">
          <Station3DView
            profile={currentProfile}
            simulationState={simulationState}
            isLightMode={isLightMode}
            viewMode={viewMode}
            selectedPodId={selectedPodId}
            selectedPartId={selectedPartId}
            isCascadeActive={isCascadeActive}
            onSelectPod={(podId) => {
              setSelectedPodId(podId);
              setViewMode('pod-inside');
              setSelectedPartId(null);
            }}
            onSelectPart={(part) => {
              setSelectedPartId(part.id);
              setViewMode('part-detail');
            }}
            onBackToOverview={() => {
              setViewMode('overview');
              setSelectedPodId(null);
              setSelectedPartId(null);
            }}
            onBackToPod={() => {
              setViewMode('pod-inside');
              setSelectedPartId(null);
            }}
            onToggleCascade={() => setIsCascadeActive((prev) => !prev)}
          />
        </div>

        {/* Left Console Panel (Live Weather + Predictive AI Suite) */}
        <div className="absolute top-3 left-3 bottom-3 w-84 xl:w-92 z-20 pointer-events-auto overflow-y-auto flex flex-col pr-1">
          <LeftConsolePanel
            state={simulationState}
            onInjectGen2Fault={injectGen2Fault}
            onIsolateGen2={isolateGen2}
            onOpenModelInfo={() => setModelInfoOpen(true)}
            onExplainRootCause={(id) => {
              setSelectedExplainAsset(id);
              setExplainOpen(true);
            }}
          />
        </div>

        {/* Right Console Panel OR Part Detail Panel */}
        <div className="absolute top-3 right-3 bottom-3 w-84 xl:w-96 z-20 pointer-events-auto overflow-y-auto flex flex-col pl-1">
          {viewMode === 'part-detail' && selectedPart ? (
            <PartDetailPanel
              part={selectedPart}
              state={simulationState}
              onClose={() => {
                setSelectedPartId(null);
                setViewMode('overview');
                setSelectedPodId(null);
              }}
              onBackToPod={() => {
                setSelectedPartId(null);
                setViewMode('pod-inside');
              }}
              onOpenExplain={(assetId) => {
                setSelectedExplainAsset(assetId);
                setExplainOpen(true);
              }}
              onIsolateGen2={isolateGen2}
            />
          ) : viewMode === 'pod-inside' && selectedPodId ? (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <div>
                  <span className="text-[10px] uppercase font-mono tracking-wider text-sky-600 dark:text-sky-400 font-bold">
                    Pod Interior View
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white capitalize">
                    {selectedPodId.replace('pod-', '').replace('-', ' ')} Module
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setViewMode('overview');
                    setSelectedPodId(null);
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  Overview
                </button>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Click any 3D equipment item in the scene or select below to view detailed health telemetry:
              </div>

              <div className="space-y-1.5 mt-1">
                {podParts.map((part) => (
                  <button
                    key={part.id}
                    onClick={() => {
                      setSelectedPartId(part.id);
                      setViewMode('part-detail');
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                      part.id === 'part-gen2-bearing' && (simulationState?.gen2FaultActive || simulationState?.gen2.tripped)
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{part.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        {part.nominalMetric} • {part.nominalValue} {part.unit}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 font-bold">
                      Inspect
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <RightConsolePanel
              state={simulationState}
              daysToResupply={daysToResupply}
              onSetDaysToResupply={setDaysToResupply}
              onOpenModelInfo={() => setModelInfoOpen(true)}
            />
          )}
        </div>
      </div>

      {/* 4. CONSOLE BOTTOM STATUS BAR */}
      <ConsoleBottomBar
        profile={currentProfile}
        simTimestamp={simulationState?.simTimestamp ?? Date.now()}
        timeAcceleration={timeAcceleration}
      />

      {/* 5. MODEL CARDS & EMPIRICAL BENCHMARKS MODAL */}
      <ModelInfoModal
        isOpen={isModelInfoOpen}
        onClose={() => setModelInfoOpen(false)}
        evaluationResults={simulationState?.ml?.evaluation}
      />

      {/* 6. ROOT-CAUSE EXPLAINABILITY DRAWER */}
      <ExplainabilityDrawer
        isOpen={isExplainOpen}
        onClose={() => setExplainOpen(false)}
        explanation={currentExplanation}
        onIsolateAsset={() => isolateGen2()}
      />

      {/* 7. MISSION TIMELINE & REPLAY SCRUBBER MODAL */}
      <TimelineModal
        isOpen={isTimelineOpen}
        onClose={() => setTimelineOpen(false)}
        state={simulationState}
      />

      {/* 8. WEATHER-OPTIMIZED MAINTENANCE PLANNER MODAL */}
      <MaintenanceModal
        isOpen={isMaintenanceOpen}
        onClose={() => setMaintenanceOpen(false)}
        state={simulationState}
      />

      {/* 9. DATA ADAPTERS & INGESTION MODAL */}
      <DataAdaptersModal
        isOpen={isAdaptersModalOpen}
        onClose={() => setAdaptersModalOpen(false)}
      />

      {/* 10. LOCAL PRIVACY & NETWORK MONITOR MODAL */}
      <PrivacyNetworkModal
        isOpen={isPrivacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />

      {/* 11. SATELLITE RECONNECT & BANDWIDTH SYNC REPORT MODAL */}
      <SyncReportModal
        isOpen={isSyncReportOpen}
        onClose={() => setSyncReportOpen(false)}
      />

      {/* 5. TOAST EVENT NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-auto">
          <div
            className={`text-white font-medium text-xs px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2.5 border backdrop-blur-md ${
              toastMessage.level === 'critical'
                ? 'bg-rose-600 border-rose-400/50'
                : toastMessage.level === 'warning'
                ? 'bg-amber-600 border-amber-400/50'
                : 'bg-emerald-600 border-emerald-400/50'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping shrink-0" />
            <span className="leading-tight">{toastMessage.text}</span>
            <button
              onClick={dismissToast}
              className="text-white/80 hover:text-white text-xs ml-1.5 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
