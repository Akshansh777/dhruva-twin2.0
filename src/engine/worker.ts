/**
 * Dhruva-Twin Edge Node Web Worker
 * Runs client-side deterministic physics simulation and telemetry streaming off the main UI thread.
 */

import { StationPhysicsSimulator } from './simulator';
import { StationProfile } from '../config/types';
import { WeatherDataPayload } from './weather';

let simulator: StationPhysicsSimulator | null = null;
let tickTimer: number | null = null;

// Handle messages from the main React thread
self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data || {};

  switch (type) {
    case 'INIT': {
      const { profile, weather, timeAcceleration } = payload as {
        profile: StationProfile;
        weather: WeatherDataPayload;
        timeAcceleration: 1 | 60 | 3600;
      };

      simulator = new StationPhysicsSimulator(profile, weather);
      if (timeAcceleration) {
        simulator.setTimeAcceleration(timeAcceleration);
      }

      simulator.onTrip = (msg: string) => {
        self.postMessage({
          type: 'EVENT',
          payload: {
            id: `evt-trip-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'critical',
            title: 'Generator Trip Event',
            description: msg,
          },
        });
      };

      if (tickTimer) clearInterval(tickTimer);
      tickTimer = self.setInterval(() => {
        if (!simulator) return;
        const state = simulator.step(1.0);
        self.postMessage({ type: 'TICK', payload: state });
      }, 1000);

      // Immediate first tick
      const initialState = simulator.step(0.0);
      self.postMessage({ type: 'TICK', payload: initialState });
      break;
    }

    case 'SET_ACCELERATION': {
      if (simulator && payload?.multiplier) {
        simulator.setTimeAcceleration(payload.multiplier);
      }
      break;
    }

    case 'UPDATE_WEATHER': {
      if (simulator && payload?.weather) {
        simulator.updateWeather(payload.weather);
      }
      break;
    }

    case 'INJECT_FAULT': {
      if (simulator) {
        simulator.injectFault(payload?.assetId || 'gen-02', payload?.faultType || 'bearing_degradation');
        self.postMessage({
          type: 'EVENT',
          payload: {
            id: `evt-fault-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'warning',
            title: 'Fault Injected: Gen-02 Bearing Degradation',
            description: 'Synthetic mechanical friction and vibration harmonic initiated.',
          },
        });
      }
      break;
    }

    case 'ISOLATE_GENERATOR': {
      if (simulator) {
        simulator.isolateGenerator(payload?.assetId || 'gen-02');
        self.postMessage({
          type: 'EVENT',
          payload: {
            id: `evt-iso-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'info',
            title: 'Generator Isolated',
            description: `Asset ${payload?.assetId || 'gen-02'} depowered and isolated.`,
          },
        });
      }
      break;
    }

    case 'RESET': {
      if (simulator) {
        simulator.reset();
        self.postMessage({
          type: 'EVENT',
          payload: {
            id: `evt-reset-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'info',
            title: 'Simulator Reset to Nominal Baseline',
            description: 'All faults and accumulated stresses cleared.',
          },
        });
        const state = simulator.step(0.0);
        self.postMessage({ type: 'TICK', payload: state });
      }
      break;
    }

    case 'SWITCH_PROFILE': {
      if (simulator && payload?.profile) {
        simulator.resetToProfile(payload.profile);
        if (payload?.weather) {
          simulator.updateWeather(payload.weather);
        }
        const state = simulator.step(0.0);
        self.postMessage({ type: 'TICK', payload: state });
      }
      break;
    }

    case 'SET_DAYS_TO_RESUPPLY': {
      if (simulator && typeof payload?.days === 'number') {
        simulator.setDaysToResupply(payload.days);
        const state = simulator.step(0.0);
        self.postMessage({ type: 'TICK', payload: state });
      }
      break;
    }

    case 'INGEST_READING': {
      if (simulator && payload?.reading) {
        simulator.ingestReading(payload.reading);
        const state = simulator.step(0.0);
        self.postMessage({ type: 'TICK', payload: state });
      }
      break;
    }

    case 'CLEAR_OVERRIDES': {
      if (simulator) {
        simulator.clearExternalReadings();
        const state = simulator.step(0.0);
        self.postMessage({ type: 'TICK', payload: state });
      }
      break;
    }

    case 'RECALIBRATE_BASELINE': {
      if (simulator && payload?.samples) {
        simulator.recalibrateBaseline(payload.samples);
        const state = simulator.step(0.0);
        self.postMessage({ type: 'TICK', payload: state });
      }
      break;
    }
  }
};
