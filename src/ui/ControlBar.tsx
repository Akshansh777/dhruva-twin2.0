import React from 'react';
import { useTelemetryStore } from '../engine/store';
import { STATION_PROFILE_LIST } from '../config';
import {
  FastForward,
  Play,
  AlertOctagon,
  RotateCcw,
  Cpu,
  ShieldCheck,
  Flame,
  ShieldAlert,
  Clock,
  Wrench,
  FileText,
  Layers,
  Radio,
  Wifi,
  WifiOff,
  Lock,
  Zap,
} from 'lucide-react';

export const ControlBar: React.FC = () => {
  const {
    currentProfile,
    simulationState,
    timeAcceleration,
    setTimeAcceleration,
    injectGen2Fault,
    isolateGen2,
    resetSimulation,
    switchProfile,
    isWeatherLoading,
    setModelInfoOpen,
    setTimelineOpen,
    setMaintenanceOpen,
    setExplainOpen,
    setAdaptersModalOpen,
    setPrivacyOpen,
    isSatelliteOffline,
    toggleSatelliteLink,
    edgeQueuedReadings,
    calibration,
    activeAdapterType,
  } = useTelemetryStore();

  const gen2 = simulationState?.gen2;
  const isFaultActive = simulationState?.gen2FaultActive;
  const isTripped = simulationState?.gen2Tripped;
  const faultProgress = simulationState?.faultProgressPct ?? 0;

  return (
    <div className="flex flex-col w-full z-30 shadow-sm border-b border-slate-200 dark:border-slate-800">
      {/* 1. MAIN CONTROL BAR */}
      <div className="w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Station Profile Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Target Outpost:
          </span>
          <select
            value={currentProfile.id}
            onChange={(e) => switchProfile(e.target.value)}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 outline-none cursor-pointer text-xs"
          >
            {STATION_PROFILE_LIST.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.name} ({prof.lat.toFixed(3)}°, {prof.lon.toFixed(3)}°)
              </option>
            ))}
          </select>
          {isWeatherLoading && (
            <span className="text-[10px] text-cyan-500 animate-pulse font-mono">Syncing Open-Meteo...</span>
          )}
        </div>

        {/* Time Acceleration Multiplier */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-2 flex items-center gap-1">
            <FastForward className="w-3.5 h-3.5 text-blue-500" />
            <span>TIME ACCEL:</span>
          </span>
          <button
            onClick={() => setTimeAcceleration(1)}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition ${
              timeAcceleration === 1
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title="Real-Time Mode (1s = 1s)"
          >
            1x (Realtime)
          </button>
          <button
            onClick={() => setTimeAcceleration(60)}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition ${
              timeAcceleration === 60
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title="Minute Rate (1 real sec = 1 simulated min)"
          >
            60x (1s = 1m)
          </button>
          <button
            onClick={() => setTimeAcceleration(3600)}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition ${
              timeAcceleration === 3600
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title="Hour Rate (Default: 1 real sec = 1 simulated hour)"
          >
            3600x (1s = 1h)
          </button>
        </div>

        {/* Fault Injection & Recovery Controls */}
        <div className="flex items-center gap-2">
          {isTripped ? (
            <div className="flex items-center gap-2">
              <span className="bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-400 px-3 py-1.5 rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 animate-pulse">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <span>GEN-02 TRIPPED (5.5 mm/s)</span>
              </span>
              <button
                onClick={isolateGen2}
                className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg font-semibold text-xs transition"
              >
                Isolate Gen-02
              </button>
            </div>
          ) : isFaultActive ? (
            <div className="flex items-center gap-2">
              <button
                disabled
                className="bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/40 px-3 py-1.5 rounded-lg font-bold font-mono text-xs flex items-center gap-1.5 animate-pulse cursor-not-allowed"
              >
                <Flame className="w-4 h-4 text-rose-500" />
                <span>Bearing Fault Active ({faultProgress}%)</span>
              </button>
              <button
                onClick={isolateGen2}
                className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 rounded-lg font-medium text-xs transition"
              >
                Isolate
              </button>
            </div>
          ) : gen2?.isIsolated ? (
            <span className="bg-slate-500/20 border border-slate-500/30 text-slate-500 px-3 py-1.5 rounded-lg text-xs font-mono font-bold">
              Gen-02 Isolated (Safely Depowered)
            </span>
          ) : (
            <button
              onClick={injectGen2Fault}
              className="bg-rose-600 hover:bg-rose-500 text-white font-semibold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm transition active:scale-95"
              title="Inject progressive exponential bearing vibration & thermal fault"
            >
              <AlertOctagon className="w-4 h-4 text-white" />
              <span>Inject Gen-02 Bearing Fault</span>
            </button>
          )}

          {/* Data Adapters Modal Trigger */}
          <button
            onClick={() => setAdaptersModalOpen(true)}
            className="bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-sky-300 dark:border-sky-800 transition shadow-sm"
            title="Open Data Adapters: CSV Replay, MQTT Stream, and Modbus Gateway"
          >
            <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Data Ingestion ({activeAdapterType})</span>
          </button>

          {/* Satellite Offline Toggle Trigger */}
          <button
            onClick={toggleSatelliteLink}
            className={`font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border transition shadow-sm ${
              isSatelliteOffline
                ? 'bg-amber-500 text-white border-amber-600 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
            title="Simulate Satellite Link Loss (Tests edge offline buffering and delta sync)"
          >
            {isSatelliteOffline ? <WifiOff className="w-3.5 h-3.5 text-white" /> : <Wifi className="w-3.5 h-3.5 text-emerald-500" />}
            <span>{isSatelliteOffline ? 'Satcom Down' : 'Satcom Online'}</span>
          </button>

          {/* Privacy & Zero-Data-Leakage Panel Trigger */}
          <button
            onClick={() => setPrivacyOpen(true)}
            className="bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-emerald-300 dark:border-emerald-800 transition"
            title="Inspect Client-Side Privacy Architecture & Live Network Requests Monitor"
          >
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Privacy</span>
          </button>

          {/* Root Cause Explainability Trigger */}
          <button
            onClick={() => setExplainOpen(true)}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition"
            title="Open Local Evidence Root Cause Reasoning Drawer"
          >
            <FileText className="w-3.5 h-3.5 text-amber-500" />
            <span>Root Cause</span>
          </button>

          {/* Timeline Analysis Trigger */}
          <button
            onClick={() => setTimelineOpen(true)}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition"
            title="Open Mission Timeline & Time-Travel Replay Scrubber"
          >
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            <span>Timeline</span>
          </button>

          {/* Maintenance Planner Trigger */}
          <button
            onClick={() => setMaintenanceOpen(true)}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition"
            title="Open Weather-Optimized Maintenance Work Order Planner"
          >
            <Wrench className="w-3.5 h-3.5 text-emerald-500" />
            <span>Maintenance</span>
          </button>

          {/* Model Info & Verification Trigger */}
          <button
            onClick={() => setModelInfoOpen(true)}
            className="bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-semibold px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-blue-200 dark:border-blue-800 transition"
            title="Inspect ML Model Cards and Startup Verification Benchmarks"
          >
            <Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Model Info</span>
          </button>

          {/* Reset Simulation to Baseline */}
          <button
            onClick={resetSimulation}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition"
            title="Reset simulation to pristine nominal baseline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 2. AUTO-CALIBRATION LEARNING MODE PROGRESS BAR */}
      {calibration.isCalibrating && (
        <div className="w-full bg-indigo-600 text-white px-4 py-1.5 flex items-center justify-between text-xs animate-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-300 animate-pulse" />
            <span className="font-bold">
              Learning Mode Active: Calibrating baseline for {currentProfile.name}
            </span>
            <span className="text-indigo-200 font-mono text-[11px]">
              ({calibration.currentSamples}/{calibration.targetSamples} real samples gathered • {calibration.progressPct}%)
            </span>
          </div>

          <div className="w-48 bg-indigo-900/80 h-2 rounded-full overflow-hidden border border-indigo-400/40">
            <div
              className="bg-amber-300 h-full transition-all duration-300"
              style={{ width: `${calibration.progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* 3. SATELLITE BLACKOUT EDGE MODE BANNER */}
      {isSatelliteOffline && (
        <div className="w-full bg-amber-500 text-white px-4 py-1.5 flex items-center justify-between text-xs font-semibold shadow-inner">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-white animate-pulse" />
            <span>
              EDGE MODE: Satellite Link Down • Autonomous edge inference active • {edgeQueuedReadings.length} readings buffered locally in memory
            </span>
          </div>
          <button
            onClick={toggleSatelliteLink}
            className="px-2.5 py-0.5 rounded bg-white text-amber-800 font-bold text-xs hover:bg-amber-50 transition-colors shadow-sm"
          >
            Restore Satcom & Sync
          </button>
        </div>
      )}
    </div>
  );
};
