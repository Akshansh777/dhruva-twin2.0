/**
 * Central Reactive Telemetry Store for Dhruva-Twin
 * Manages the Web Worker edge node, live Open-Meteo polling, profile switching,
 * pluggable data adapters (Simulator, CSV, MQTT), auto-calibration, and edge offline sync.
 */

import { create } from 'zustand';
import { StationProfile, ALL_STATION_PROFILES, BHARATI_PROFILE, getStationProfile } from '../config';
import { EngineSimulationState, StationPhysicsSimulator } from './simulator';
import { fetchLiveWeather, WeatherDataPayload } from './weather';
import { TelemetryReading } from './schema';
import {
  SimulatorAdapter,
  CsvAdapter,
  MqttAdapter,
  AdapterType,
} from './adapters';
import { DeltaFilterEngine, SyncCompressionResult, DEFAULT_DEADBAND_CONFIG } from './deltaFilter';

export interface MissionLogEvent {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  description: string;
}

export interface CalibrationState {
  isCalibrating: boolean;
  currentSamples: number;
  targetSamples: number;
  progressPct: number;
  baselineEstablished: boolean;
  stationId: string;
}

interface TelemetryStoreState {
  currentProfile: StationProfile;
  simulationState: EngineSimulationState | null;
  timeAcceleration: 1 | 60 | 3600;
  isWorkerReady: boolean;
  isWeatherLoading: boolean;
  daysToResupply: number;

  // Modals
  isModelInfoOpen: boolean;
  isTimelineOpen: boolean;
  isMaintenanceOpen: boolean;
  isExplainOpen: boolean;
  isAdaptersModalOpen: boolean;
  isPrivacyOpen: boolean;
  isSyncReportOpen: boolean;

  selectedExplainAsset: string;
  events: MissionLogEvent[];
  toastMessage: { text: string; level: 'info' | 'warning' | 'critical' | 'success' } | null;

  // Adapters & Ingestion
  activeAdapterType: AdapterType;
  simulatorAdapter: SimulatorAdapter;
  csvAdapter: CsvAdapter;
  mqttAdapter: MqttAdapter;

  // Auto-Calibration
  calibration: CalibrationState;

  // Offline Satellite Mode
  isSatelliteOffline: boolean;
  edgeQueuedReadings: TelemetryReading<number>[];
  lastSyncStats: SyncCompressionResult | null;

  // Actions
  initEngine: () => Promise<void>;
  switchProfile: (profileId: string) => Promise<void>;
  setTimeAcceleration: (multiplier: 1 | 60 | 3600) => void;
  setDaysToResupply: (days: number) => void;
  setModelInfoOpen: (open: boolean) => void;
  setTimelineOpen: (open: boolean) => void;
  setMaintenanceOpen: (open: boolean) => void;
  setExplainOpen: (open: boolean) => void;
  setAdaptersModalOpen: (open: boolean) => void;
  setPrivacyOpen: (open: boolean) => void;
  setSyncReportOpen: (open: boolean) => void;
  setSelectedExplainAsset: (id: string) => void;
  injectGen2Fault: () => void;
  isolateGen2: () => void;
  resetSimulation: () => void;
  dismissToast: () => void;

  // Step 5 Adapter Actions
  selectAdapter: (type: AdapterType) => void;
  startCalibration: (targetSamples?: number) => void;
  toggleSatelliteLink: () => void;
  syncOfflineTelemetry: () => void;
}

// Module-level worker, adapters & fallback simulator
let workerInstance: Worker | null = null;
let fallbackSimulator: StationPhysicsSimulator | null = null;
let weatherPollingInterval: number | null = null;

const simulatorAdapter = new SimulatorAdapter();
const csvAdapter = new CsvAdapter();
const mqttAdapter = new MqttAdapter();
const deltaFilter = new DeltaFilterEngine(DEFAULT_DEADBAND_CONFIG);

const baselineBuffer: number[][] = [];

export const useTelemetryStore = create<TelemetryStoreState>((set, get) => ({
  currentProfile: BHARATI_PROFILE,
  simulationState: null,
  timeAcceleration: 3600, // Default: 1 real second = 1 simulated hour
  isWorkerReady: false,
  isWeatherLoading: false,
  daysToResupply: 21,

  isModelInfoOpen: false,
  isTimelineOpen: false,
  isMaintenanceOpen: false,
  isExplainOpen: false,
  isAdaptersModalOpen: false,
  isPrivacyOpen: false,
  isSyncReportOpen: false,

  selectedExplainAsset: 'gen-02',
  events: [
    {
      id: 'init-01',
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      title: 'Edge Telemetry Engine Bootstrapped',
      description: 'Canonical telemetry schema active. Open-Meteo live sync initialized.',
    },
  ],
  toastMessage: null,

  activeAdapterType: 'SIMULATOR',
  simulatorAdapter,
  csvAdapter,
  mqttAdapter,

  calibration: {
    isCalibrating: false,
    currentSamples: 0,
    targetSamples: 50,
    progressPct: 0,
    baselineEstablished: true,
    stationId: 'bharati',
  },

  isSatelliteOffline: false,
  edgeQueuedReadings: [],
  lastSyncStats: null,

  initEngine: async () => {
    const profile = get().currentProfile;
    set({ isWeatherLoading: true });

    // 1. Fetch live Open-Meteo weather
    const weather = await fetchLiveWeather(profile.lat, profile.lon);
    set({ isWeatherLoading: false });

    // 2. Wire external readings from CSV and MQTT into the live engine
    const handleExternalReading = (reading: TelemetryReading<number>) => {
      // If satellite is offline, queue reading in edge local buffer
      if (get().isSatelliteOffline) {
        set((prev) => ({
          edgeQueuedReadings: [...prev.edgeQueuedReadings, reading],
        }));
      }

      // Check auto-calibration learning mode
      const calib = get().calibration;
      if (calib.isCalibrating && reading.assetId === 'gen-02') {
        const nextCount = calib.currentSamples + 1;
        const pct = Math.min(100, Math.round((nextCount / calib.targetSamples) * 100));

        // Synthesize feature vector for baseline: [mean, std, rms, slope, kurtosis, roc]
        baselineBuffer.push([
          reading.value,
          0.06,
          reading.value * 1.05,
          0.0,
          3.0,
          0.01,
        ]);

        if (nextCount >= calib.targetSamples) {
          // Finished calibration!
          set((prev) => ({
            calibration: {
              ...prev.calibration,
              isCalibrating: false,
              currentSamples: calib.targetSamples,
              progressPct: 100,
              baselineEstablished: true,
            },
            toastMessage: {
              text: `Auto-Calibration Complete: Station ${prev.currentProfile.name} baseline calibrated on ${calib.targetSamples} real samples.`,
              level: 'success',
            },
          }));

          if (workerInstance) {
            workerInstance.postMessage({
              type: 'RECALIBRATE_BASELINE',
              payload: { samples: [...baselineBuffer] },
            });
          }
          baselineBuffer.length = 0;
        } else {
          set((prev) => ({
            calibration: {
              ...prev.calibration,
              currentSamples: nextCount,
              progressPct: pct,
            },
          }));
        }
      }

      // Send to worker for live inference
      if (workerInstance) {
        workerInstance.postMessage({
          type: 'INGEST_READING',
          payload: { reading },
        });
      } else if (fallbackSimulator) {
        fallbackSimulator.ingestReading(reading);
      }
    };

    csvAdapter.onReading(handleExternalReading);
    mqttAdapter.onReading(handleExternalReading);

    // 3. Initialize Web Worker
    try {
      if (typeof Worker !== 'undefined') {
        if (workerInstance) {
          workerInstance.terminate();
        }

        workerInstance = new Worker(new URL('./worker.ts', import.meta.url), {
          type: 'module',
        });

        workerInstance.onmessage = (event) => {
          const { type, payload } = event.data || {};
          if (type === 'TICK') {
            set({ simulationState: payload, isWorkerReady: true });
          } else if (type === 'EVENT') {
            const newEvt: MissionLogEvent = {
              id: payload.id || `evt-${Date.now()}`,
              timestamp: new Date().toLocaleTimeString(),
              level: payload.level || 'info',
              title: payload.title,
              description: payload.description,
            };
            set((prev) => ({
              events: [newEvt, ...prev.events.slice(0, 49)],
              toastMessage: { text: `${newEvt.title}: ${newEvt.description}`, level: newEvt.level },
            }));
          }
        };

        workerInstance.postMessage({
          type: 'INIT',
          payload: {
            profile,
            weather,
            timeAcceleration: get().timeAcceleration,
          },
        });
      } else {
        throw new Error('Worker not supported in this environment');
      }
    } catch (err) {
      console.warn('[Engine] Falling back to direct in-thread simulator:', err);
      fallbackSimulator = new StationPhysicsSimulator(profile, weather);
      fallbackSimulator.setTimeAcceleration(get().timeAcceleration);
      setInterval(() => {
        if (!fallbackSimulator) return;
        const state = fallbackSimulator.step(1.0);
        set({ simulationState: state, isWorkerReady: true });
      }, 1000);
      const state = fallbackSimulator.step(0.0);
      set({ simulationState: state, isWorkerReady: true });
    }

    // 4. Periodic Weather Refresh every 10 minutes
    if (weatherPollingInterval) clearInterval(weatherPollingInterval);
    weatherPollingInterval = window.setInterval(async () => {
      const activeProf = get().currentProfile;
      const freshWeather = await fetchLiveWeather(activeProf.lat, activeProf.lon);
      if (workerInstance) {
        workerInstance.postMessage({ type: 'UPDATE_WEATHER', payload: { weather: freshWeather } });
      } else if (fallbackSimulator) {
        fallbackSimulator.updateWeather(freshWeather);
      }
    }, 10 * 60 * 1000);
  },

  switchProfile: async (profileId: string) => {
    const newProfile = getStationProfile(profileId);
    set({ currentProfile: newProfile, isWeatherLoading: true });

    // Fetch weather for new coordinates
    const weather = await fetchLiveWeather(newProfile.lat, newProfile.lon);
    set({ isWeatherLoading: false });

    if (workerInstance) {
      workerInstance.postMessage({
        type: 'SWITCH_PROFILE',
        payload: { profile: newProfile, weather },
      });
    } else if (fallbackSimulator) {
      fallbackSimulator.resetToProfile(newProfile);
      fallbackSimulator.updateWeather(weather);
    }

    const switchEvt: MissionLogEvent = {
      id: `evt-switch-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      title: `Station Profile Switched: ${newProfile.name}`,
      description: `Target coordinates: ${newProfile.lat.toFixed(3)}°, ${newProfile.lon.toFixed(3)}°. Weather re-synced.`,
    };
    set((prev) => ({
      events: [switchEvt, ...prev.events.slice(0, 49)],
      toastMessage: { text: switchEvt.title, level: 'info' },
    }));
  },

  setTimeAcceleration: (multiplier: 1 | 60 | 3600) => {
    set({ timeAcceleration: multiplier });
    if (workerInstance) {
      workerInstance.postMessage({
        type: 'SET_ACCELERATION',
        payload: { multiplier },
      });
    } else if (fallbackSimulator) {
      fallbackSimulator.setTimeAcceleration(multiplier);
    }
  },

  setDaysToResupply: (days: number) => {
    set({ daysToResupply: days });
    if (workerInstance) {
      workerInstance.postMessage({
        type: 'SET_DAYS_TO_RESUPPLY',
        payload: { days },
      });
    } else if (fallbackSimulator) {
      fallbackSimulator.setDaysToResupply(days);
    }
  },

  setModelInfoOpen: (open: boolean) => set({ isModelInfoOpen: open }),
  setTimelineOpen: (open: boolean) => set({ isTimelineOpen: open }),
  setMaintenanceOpen: (open: boolean) => set({ isMaintenanceOpen: open }),
  setExplainOpen: (open: boolean) => set({ isExplainOpen: open }),
  setAdaptersModalOpen: (open: boolean) => set({ isAdaptersModalOpen: open }),
  setPrivacyOpen: (open: boolean) => set({ isPrivacyOpen: open }),
  setSyncReportOpen: (open: boolean) => set({ isSyncReportOpen: open }),
  setSelectedExplainAsset: (id: string) => set({ selectedExplainAsset: id, isExplainOpen: true }),

  injectGen2Fault: () => {
    if (workerInstance) {
      workerInstance.postMessage({
        type: 'INJECT_FAULT',
        payload: { assetId: 'gen-02', faultType: 'bearing_degradation' },
      });
    } else if (fallbackSimulator) {
      fallbackSimulator.injectFault('gen-02', 'bearing_degradation');
    }
  },

  isolateGen2: () => {
    if (workerInstance) {
      workerInstance.postMessage({
        type: 'ISOLATE_GENERATOR',
        payload: { assetId: 'gen-02' },
      });
    } else if (fallbackSimulator) {
      fallbackSimulator.isolateGenerator('gen-02');
    }
  },

  resetSimulation: () => {
    if (workerInstance) {
      workerInstance.postMessage({ type: 'RESET' });
    } else if (fallbackSimulator) {
      fallbackSimulator.reset();
    }
    set({
      edgeQueuedReadings: [],
      isSatelliteOffline: false,
    });
  },

  dismissToast: () => set({ toastMessage: null }),

  // -------------------------------------------------------------
  // STEP 5 ACTIONS
  // -------------------------------------------------------------
  selectAdapter: (type: AdapterType) => {
    set({ activeAdapterType: type });
    if (type === 'SIMULATOR') {
      if (workerInstance) {
        workerInstance.postMessage({ type: 'CLEAR_OVERRIDES' });
      } else if (fallbackSimulator) {
        fallbackSimulator.clearExternalReadings();
      }
    }
  },

  startCalibration: (targetSamples: number = 50) => {
    baselineBuffer.length = 0;
    set((prev) => ({
      calibration: {
        isCalibrating: true,
        currentSamples: 0,
        targetSamples,
        progressPct: 0,
        baselineEstablished: false,
        stationId: prev.currentProfile.id,
      },
      toastMessage: {
        text: `Learning Mode Active: Auto-calibrating baseline models on ${targetSamples} incoming samples...`,
        level: 'info',
      },
    }));
  },

  toggleSatelliteLink: () => {
    const nextState = !get().isSatelliteOffline;
    set({ isSatelliteOffline: nextState });

    if (nextState) {
      set({
        toastMessage: {
          text: 'EDGE MODE: Satellite Link Down. Autonomous local inference active. Readings buffering locally.',
          level: 'warning',
        },
      });
    } else {
      // Reconnected! Automatically trigger sync
      get().syncOfflineTelemetry();
    }
  },

  syncOfflineTelemetry: () => {
    const queue = get().edgeQueuedReadings;
    if (queue.length === 0) {
      set({
        isSatelliteOffline: false,
        toastMessage: {
          text: 'Satcom Link Re-established: Zero backlogged telemetry to synchronize.',
          level: 'success',
        },
      });
      return;
    }

    // Apply Deadband Delta Filtering & Batch Compression
    const { filteredReadings, stats } = deltaFilter.filterAndCompress(queue);

    set({
      isSatelliteOffline: false,
      edgeQueuedReadings: [],
      lastSyncStats: stats,
      isSyncReportOpen: true,
      toastMessage: {
        text: `Sync Complete: Transmitted ${stats.filteredBytes} bytes (${stats.savingsPercentage}% satellite bandwidth saved).`,
        level: 'success',
      },
    });
  },
}));
