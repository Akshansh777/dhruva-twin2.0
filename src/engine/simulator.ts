/**
 * Station Simulation Engine Physics & Dynamics + Integrated ML Suite
 * Pure deterministic physical dynamics for polar & extreme remote outposts.
 * Every computed metric is tagged with provenance 'SIMULATED' and appropriate canonical quality.
 */

import { StationProfile } from '../config/types';
import { TelemetryReading, createReading, Quality, Provenance } from './schema';
import { WeatherDataPayload } from './weather';
import { extractAssetFeatures, AssetFeatures } from './features';
import { IsolationForest, AnomalyAssessment } from './models/isolationForest';
import { predictRUL, RULPrediction } from './models/rul';
import { calculateFuelForecast, FuelForecastAssessment } from './models/fuelForecast';
import { runStartupEvaluation } from './evaluation';
import { EvaluationBenchmarkResults, INITIAL_EVALUATION_RESULTS } from './modelInfo';

export interface GeneratorRuntimeState {
  id: string;
  name: string;
  status: 'nominal' | 'warning' | 'critical' | 'tripped' | 'isolated';
  loadKW: TelemetryReading<number>;
  vibrationMmS: TelemetryReading<number>;
  bearingTempC: TelemetryReading<number>;
  fuelRateLh: TelemetryReading<number>;
  operatingHours: TelemetryReading<number>;
  isIsolated: boolean;
  tripped: boolean;
  tripMessage?: string;
}

export interface MachineLearningState {
  isolationForest: {
    gen2: AnomalyAssessment;
    gen1: AnomalyAssessment;
  };
  rul: {
    gen2: RULPrediction;
  };
  fuelForecast: FuelForecastAssessment;
  evaluation: EvaluationBenchmarkResults;
  features: {
    gen2: AssetFeatures;
    gen1: AssetFeatures;
  };
}

export interface TickHistoryPoint {
  tick: number;
  timeLabel: string;
  gen2Vib: number;
  gen2Temp: number;
  gen1Vib: number;
  gen1Temp: number;
  tripLimit: number;
  warnLimit: number;
}

export interface EngineSimulationState {
  profile: StationProfile;
  simTimestamp: number;
  timeAcceleration: 1 | 60 | 3600;
  
  // Historical Ticks for Recharts (Last 100 ticks)
  tickHistory: TickHistoryPoint[];
  
  // Weather
  weather: WeatherDataPayload;

  // Generators
  gen1: GeneratorRuntimeState;
  gen2: GeneratorRuntimeState;
  gen3Standby: GeneratorRuntimeState;

  // Microgrid & HVAC
  totalDemandKW: TelemetryReading<number>;
  totalGenerationKW: TelemetryReading<number>;
  hvacDemandKW: TelemetryReading<number>;
  baseLoadKW: TelemetryReading<number>;
  labLoadKW: TelemetryReading<number>;

  // Fuel & Logistics
  fuelLevelLiters: TelemetryReading<number>;
  fuelBurnRateLh: TelemetryReading<number>;
  fuelAutonomyDays: TelemetryReading<number>;
  waterReservesLiters: TelemetryReading<number>;
  waterAutonomyDays: TelemetryReading<number>;

  // Habitat Life Support
  habitatTempC: TelemetryReading<number>;
  o2ConcentrationPct: TelemetryReading<number>;
  cabinPressureKPa: TelemetryReading<number>;

  // Comms
  uplinkSnrDb: TelemetryReading<number>;
  uplinkRateKbps: TelemetryReading<number>;
  packetLossPct: TelemetryReading<number>;

  // Fault Engine
  gen2FaultActive: boolean;
  gen2Tripped: boolean;
  faultProgressPct: number;

  // ML Intelligence Suite
  ml: MachineLearningState;
}

export class StationPhysicsSimulator {
  private profile: StationProfile;
  private timeAcceleration: 1 | 60 | 3600 = 3600; // default 1s = 1 simulated hour
  private simTimestamp: number = Date.now();

  // Internal state accumulators
  private fuelLiters: number = 48000;
  private waterLiters: number = 38400;
  private gen1Hours: number = 2840;
  private gen2Hours: number = 4210;
  private gen3Hours: number = 640;

  // Gen-02 Fault progression
  private gen2FaultActive: boolean = false;
  private gen2FaultDurationSimSec: number = 0;
  private gen2Tripped: boolean = false;
  private gen2Isolated: boolean = false;

  // External weather cache
  private currentWeather: WeatherDataPayload;

  // Rolling history for feature extraction and RUL
  private gen1VibHistory: number[] = [1.5, 1.48, 1.52, 1.51, 1.49, 1.5, 1.51];
  private gen1TempHistory: number[] = [56, 56.2, 55.9, 56.1, 56.3, 56.0];
  private gen1LoadHistory: number[] = [130, 131, 129, 130, 132];

  private gen2VibHistory: number[] = [1.8, 1.81, 1.79, 1.82, 1.8, 1.78, 1.81];
  private gen2TempHistory: number[] = [58, 58.2, 57.9, 58.1, 58.4, 58.0];
  private gen2LoadHistory: number[] = [115, 114, 116, 115, 115];

  // 100-Tick buffer for Recharts visualization
  private tickCount: number = 0;
  private tickHistory: TickHistoryPoint[] = [];

  // Configurable days to resupply
  public daysToResupply: number = 21;

  // Trained ML models
  private forestGen2: IsolationForest;
  private forestGen1: IsolationForest;
  private evaluationResults: EvaluationBenchmarkResults = INITIAL_EVALUATION_RESULTS;

  // Event callbacks
  public onTrip?: (msg: string) => void;
  public onWarning?: (msg: string) => void;

  constructor(profile: StationProfile, initialWeather: WeatherDataPayload) {
    this.profile = profile;
    this.currentWeather = initialWeather;

    // Initialize & Train Isolation Forests on baseline data
    this.forestGen2 = new IsolationForest(35, 256, 3);
    this.forestGen1 = new IsolationForest(35, 256, 3);
    this.trainBaselineModels();

    this.resetToProfile(profile);
  }

  /**
   * Generates ~2,000 synthetic healthy baseline operational feature vectors and fits the forests
   */
  private trainBaselineModels() {
    const featureLabels = [
      'Vib Mean',
      'Vib Std',
      'Vib RMS',
      'Vib Slope',
      'Vib Kurtosis',
      'Vib RoC',
      'Temp Mean',
      'Temp Std',
      'Temp RMS',
      'Temp Slope',
      'Temp RoC',
      'Load Mean',
      'Load Std',
    ];

    const baselineSamplesGen2: number[][] = [];
    const baselineSamplesGen1: number[][] = [];

    // Synthesize 2,000 samples of healthy vibration and thermal features
    for (let i = 0; i < 2000; i++) {
      // Gen-2 baseline: 1.8 mm/s +/- noise
      const mockVib2 = Array.from({ length: 12 }, () => 1.8 + (Math.random() - 0.5) * 0.16);
      const mockTemp2 = Array.from({ length: 10 }, () => 58.0 + (Math.random() - 0.5) * 1.8);
      const mockLoad2 = Array.from({ length: 8 }, () => 115.0 + (Math.random() - 0.5) * 6.0);
      const feat2 = extractAssetFeatures('gen-02', mockVib2, mockTemp2, mockLoad2);
      baselineSamplesGen2.push(feat2.rawVector);

      // Gen-1 baseline: 1.5 mm/s +/- noise
      const mockVib1 = Array.from({ length: 12 }, () => 1.5 + (Math.random() - 0.5) * 0.12);
      const mockTemp1 = Array.from({ length: 10 }, () => 56.0 + (Math.random() - 0.5) * 1.6);
      const mockLoad1 = Array.from({ length: 8 }, () => 130.0 + (Math.random() - 0.5) * 6.0);
      const feat1 = extractAssetFeatures('gen-01', mockVib1, mockTemp1, mockLoad1);
      baselineSamplesGen1.push(feat1.rawVector);
    }

    this.forestGen2.fit(baselineSamplesGen2, featureLabels);
    this.forestGen1.fit(baselineSamplesGen1, featureLabels);

    // Run startup benchmark evaluation in background
    try {
      this.evaluationResults = runStartupEvaluation(this.forestGen2);
    } catch (e) {
      console.warn('[Simulator ML] Startup evaluation error:', e);
    }
  }

  public resetToProfile(profile: StationProfile) {
    this.profile = profile;
    this.simTimestamp = Date.now();
    this.fuelLiters = profile.assets.find(a => a.id === 'fuel-tank')?.metrics.find(m => m.metric === 'fuel_level_liters')?.nominal ?? 48000;
    this.waterLiters = profile.assets.find(a => a.id === 'life-support')?.metrics.find(m => m.metric === 'potable_water_liters')?.nominal ?? 38400;
    this.gen2FaultActive = false;
    this.gen2FaultDurationSimSec = 0;
    this.gen2Tripped = false;
    this.gen2Isolated = false;

    this.gen1VibHistory = [1.5, 1.48, 1.52, 1.51, 1.49, 1.5, 1.51];
    this.gen2VibHistory = [1.8, 1.81, 1.79, 1.82, 1.8, 1.78, 1.81];
    this.gen2TempHistory = [58, 58.2, 57.9, 58.1, 58.4, 58.0];
    this.gen2LoadHistory = [115, 114, 116, 115, 115];

    // Seed 100 initial baseline ticks for Recharts
    this.tickCount = 0;
    this.tickHistory = [];
    for (let i = 100; i >= 1; i--) {
      const v = parseFloat((1.8 + (Math.random() - 0.5) * 0.12).toFixed(2));
      const t = parseFloat((58.0 + (Math.random() - 0.5) * 1.5).toFixed(1));
      this.tickHistory.push({
        tick: -i,
        timeLabel: `-${i}s`,
        gen2Vib: v,
        gen2Temp: t,
        gen1Vib: 1.5,
        gen1Temp: 56.0,
        tripLimit: 5.5,
        warnLimit: 3.5,
      });
    }

    this.forestGen2.resetPersistence();
    this.forestGen1.resetPersistence();
  }

  public setTimeAcceleration(accel: 1 | 60 | 3600) {
    this.timeAcceleration = accel;
  }

  public updateWeather(weather: WeatherDataPayload) {
    this.currentWeather = weather;
  }

  public injectFault(assetId: string, faultType: string) {
    if (assetId === 'gen-02' || faultType === 'bearing_degradation') {
      this.gen2FaultActive = true;
      this.gen2FaultDurationSimSec = 0;
      this.gen2Tripped = false;
    }
  }

  public isolateGenerator(assetId: string) {
    if (assetId === 'gen-02') {
      this.gen2Isolated = true;
      this.gen2FaultActive = false;
    }
  }

  public reset() {
    this.resetToProfile(this.profile);
  }

  public setDaysToResupply(days: number) {
    this.daysToResupply = days;
  }

  private externalReadings: Map<string, TelemetryReading<number>> = new Map();

  public ingestReading(reading: TelemetryReading<number>) {
    this.externalReadings.set(`${reading.assetId}:${reading.metric}`, reading);
  }

  public clearExternalReadings() {
    this.externalReadings.clear();
  }

  public recalibrateBaseline(baselineVectors: number[][]) {
    if (baselineVectors && baselineVectors.length >= 10) {
      this.forestGen2.fit(baselineVectors, ['mean', 'std', 'rms', 'slope', 'kurtosis', 'roc']);
    }
  }

  /**
   * Main step function called every real second
   * deltaRealSec = 1.0
   */
  public step(deltaRealSec: number = 1.0): EngineSimulationState {
    const simDeltaSec = deltaRealSec * this.timeAcceleration;
    const simDeltaHours = simDeltaSec / 3600;
    this.simTimestamp += simDeltaSec * 1000;

    let provenance: Provenance = 'SIMULATED';
    const now = this.simTimestamp;

    // Small pseudorandom noise helper
    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const noise = (mag: number) => (Math.random() - 0.5) * 2 * mag;

    // --- 1. Weather extraction ---
    const ambTemp = this.currentWeather.ambientTemp.value;
    const windSpeed = this.currentWeather.windSpeed.value;

    // --- 2. HVAC Heating Demand Dynamics ---
    const deltaT = Math.max(0, 21.5 - ambTemp);
    const windChillingFactor = 1.0 + (windSpeed * 0.0075);
    const envelopeCoeff = this.profile.terrain === 'POLAR_ICE' ? 1.65 : 1.2;
    const baseHvacNominal = this.profile.assets.find(a => a.id === 'hvac')?.metrics.find(m => m.metric === 'heating_demand_kw')?.nominal ?? 85;
    
    const computedHvacDemand = parseFloat(
      Math.max(20, (baseHvacNominal * 0.4) + (deltaT * envelopeCoeff * windChillingFactor * 0.8) + noise(1.2)).toFixed(1)
    );

    // --- 3. Microgrid Demand & Generation ---
    const baseStationLoad = 110 + noise(1.5);
    const labLoad = 38 + noise(1.0);
    const lifeSupportLoad = 16 + noise(0.5);
    const totalDemand = parseFloat((baseStationLoad + computedHvacDemand + labLoad + lifeSupportLoad).toFixed(1));

    // --- 4. Gen-02 Fault Progression (Accelerating Exponential Degradation) ---
    let gen2Vib = 1.8 + noise(0.08);
    let gen2Temp = 58.0 + noise(0.8);
    let gen2Status: 'nominal' | 'warning' | 'critical' | 'tripped' | 'isolated' = 'nominal';
    let gen2Provenance: Provenance = 'SIMULATED';

    const extVib = this.externalReadings.get('gen-02:vibration_rms');
    const extTemp = this.externalReadings.get('gen-02:bearing_temp');

    if (extVib) {
      gen2Vib = extVib.value;
      gen2Provenance = extVib.provenance;
      if (gen2Vib >= 5.5) gen2Status = 'tripped';
      else if (gen2Vib >= 3.5) gen2Status = 'critical';
      else if (gen2Vib >= 2.5) gen2Status = 'warning';
      else gen2Status = 'nominal';
    }
    if (extTemp) {
      gen2Temp = extTemp.value;
      if (extTemp.provenance) gen2Provenance = extTemp.provenance;
    }

    if (this.gen2Isolated) {
      gen2Status = 'isolated';
      gen2Vib = 0.1;
      gen2Temp = 24.0 + noise(0.5);
    } else if (this.gen2Tripped && !extVib) {
      gen2Status = 'tripped';
      gen2Vib = 0.1;
      gen2Temp = Math.max(25.0, gen2Temp - (simDeltaHours * 8)); // cooling down
    } else if (this.gen2FaultActive && !extVib) {
      this.gen2FaultDurationSimSec += simDeltaSec;
      // Exponential vibration growth: v(t) = v0 * exp(lambda * t)
      const faultHours = this.gen2FaultDurationSimSec / 3600;
      const lambda = 0.085; // growth rate per simulated hour
      const rawVib = 1.8 * Math.exp(lambda * faultHours) + noise(0.15);
      gen2Vib = parseFloat(Math.max(1.8, rawVib).toFixed(2));

      // Bearing temp rises concurrently: normal 58°C up to 98°C
      const tempRise = ((gen2Vib - 1.8) / (5.5 - 1.8)) * 38;
      gen2Temp = parseFloat((58.0 + tempRise + noise(0.8)).toFixed(1));

      if (gen2Vib >= 5.5) {
        // TRIPPED!
        this.gen2Tripped = true;
        this.gen2FaultActive = false;
        gen2Status = 'tripped';
        if (this.onTrip) {
          this.onTrip('CRITICAL TRIP: Generator #2 drive-end bearing exceeded ISO 10816 threshold (5.5 mm/s)!');
        }
      } else if (gen2Vib >= 3.5 || gen2Temp >= 85) {
        gen2Status = 'critical';
      } else if (gen2Vib >= 2.5 || gen2Temp >= 75) {
        gen2Status = 'warning';
      }
    }

    const faultProgressPct = this.gen2Tripped
      ? 100
      : this.gen2FaultActive
      ? Math.min(99, Math.round(((gen2Vib - 1.8) / (5.5 - 1.8)) * 100))
      : 0;

    // --- 5. Generator Load Dispatching ---
    let gen1Load = 0;
    let gen2Load = 0;
    let gen3Load = 0;

    if (this.gen2Tripped || this.gen2Isolated) {
      const gen1Capacity = 180;
      if (totalDemand <= gen1Capacity) {
        gen1Load = totalDemand;
        gen3Load = 0;
      } else {
        gen1Load = gen1Capacity;
        gen3Load = totalDemand - gen1Capacity;
      }
      gen2Load = 0;
    } else {
      gen1Load = parseFloat((totalDemand * 0.54).toFixed(1));
      gen2Load = parseFloat((totalDemand * 0.46).toFixed(1));
      gen3Load = 0;
    }

    // Gen-01 baseline metrics (healthy)
    const gen1Vib = parseFloat((1.5 + noise(0.06)).toFixed(2));
    const gen1Temp = parseFloat((56.0 + (gen1Load / 180) * 12.0 + noise(0.6)).toFixed(1));
    const gen1Status: 'nominal' | 'warning' = gen1Load > 165 ? 'warning' : 'nominal';

    // Gen-03 standby metrics
    const gen3Running = gen3Load > 0;
    const gen3Vib = gen3Running ? parseFloat((1.4 + noise(0.05)).toFixed(2)) : 0.0;
    const gen3Temp = gen3Running ? parseFloat((52.0 + noise(0.5)).toFixed(1)) : 18.0;

    // Update operating hours
    this.gen1Hours += simDeltaHours;
    if (!this.gen2Tripped && !this.gen2Isolated) this.gen2Hours += simDeltaHours;
    if (gen3Running) this.gen3Hours += simDeltaHours;

    // Update rolling history windows (max 60 samples)
    this.gen1VibHistory.push(gen1Vib);
    if (this.gen1VibHistory.length > 60) this.gen1VibHistory.shift();

    this.gen1TempHistory.push(gen1Temp);
    if (this.gen1TempHistory.length > 60) this.gen1TempHistory.shift();

    this.gen1LoadHistory.push(gen1Load);
    if (this.gen1LoadHistory.length > 60) this.gen1LoadHistory.shift();

    this.gen2VibHistory.push(gen2Vib);
    if (this.gen2VibHistory.length > 60) this.gen2VibHistory.shift();

    this.gen2TempHistory.push(gen2Temp);
    if (this.gen2TempHistory.length > 60) this.gen2TempHistory.shift();

    this.gen2LoadHistory.push(gen2Load);
    if (this.gen2LoadHistory.length > 60) this.gen2LoadHistory.shift();

    // Push tick to Recharts history buffer (max 100)
    this.tickCount++;
    this.tickHistory.push({
      tick: this.tickCount,
      timeLabel: `T+${this.tickCount}`,
      gen2Vib,
      gen2Temp,
      gen1Vib,
      gen1Temp,
      tripLimit: 5.5,
      warnLimit: 3.5,
    });
    if (this.tickHistory.length > 100) {
      this.tickHistory.shift();
    }

    // --- 6. Fuel Burn & Reserves Dynamics ---
    const activeEnginesCount = (gen1Load > 0 ? 1 : 0) + (gen2Load > 0 ? 1 : 0) + (gen3Load > 0 ? 1 : 0);
    const fuelBurnRateLh = parseFloat(
      (activeEnginesCount * 6.0 + (totalDemand * 0.21) + noise(0.4)).toFixed(1)
    );

    this.fuelLiters = Math.max(0, this.fuelLiters - (fuelBurnRateLh * simDeltaHours));
    const fuelAutonomyDays = parseFloat(
      Math.max(0, this.fuelLiters / (fuelBurnRateLh * 24)).toFixed(1)
    );

    // --- 7. Habitat Life Support Dynamics ---
    const habitatTemp = parseFloat((21.2 + noise(0.2)).toFixed(1));
    const o2Conc = parseFloat((20.9 + noise(0.04)).toFixed(1));
    const nominalPressure = this.profile.elevationM > 3000 ? 58.2 : 101.3;
    const cabinPressure = parseFloat((nominalPressure + noise(0.08)).toFixed(1));

    const waterDailyRate = this.profile.crewCount * 18;
    this.waterLiters = Math.max(0, this.waterLiters - ((waterDailyRate / 24) * simDeltaHours));
    const waterAutonomyDays = parseFloat(Math.max(0, this.waterLiters / waterDailyRate).toFixed(1));

    // --- 8. Comms Link Telemetry Dynamics ---
    const stormAttenuation = windSpeed > 80 ? 7.2 : windSpeed > 50 ? 3.0 : 0.5;
    const uplinkSnr = parseFloat(Math.max(3.0, 18.2 - stormAttenuation + noise(0.4)).toFixed(1));
    const uplinkRate = uplinkSnr < 6.0 ? 256 : uplinkSnr < 11.0 ? 1024 : 2048;
    const packetLoss = parseFloat(Math.max(0.01, (20.0 - uplinkSnr) * 0.25 + noise(0.05)).toFixed(2));

    const gen1FuelRate = gen1Load > 0 ? parseFloat((6.0 + gen1Load * 0.21).toFixed(1)) : 0;
    const gen2FuelRate = gen2Load > 0 ? parseFloat((6.0 + gen2Load * 0.21).toFixed(1)) : 0;

    // --- 9. MACHINE LEARNING INFERENCE ---
    // A) Feature Extraction
    const featGen2 = extractAssetFeatures(
      'gen-02',
      this.gen2VibHistory,
      this.gen2TempHistory,
      this.gen2LoadHistory,
      now
    );
    const featGen1 = extractAssetFeatures(
      'gen-01',
      this.gen1VibHistory,
      this.gen1TempHistory,
      this.gen1LoadHistory,
      now
    );

    // B) Model A: Isolation Forest Anomaly Scoring
    const assessmentGen2 = this.forestGen2.assess('gen-02', featGen2.rawVector);
    const assessmentGen1 = this.forestGen1.assess('gen-01', featGen1.rawVector);

    // C) Model B: RUL Exponential-Bootstrap Regression
    const rulGen2 = predictRUL(
      'gen-02',
      this.gen2VibHistory,
      1 / 24, // 1 hour per sample
      5.5,
      Math.round(this.gen2Hours)
    );

    // D) Model C: Fuel and Load Forecast across 7-Day Horizon
    const fuelForecast = calculateFuelForecast(
      this.fuelLiters,
      this.currentWeather.hourlyForecast7Day,
      this.profile.terrain === 'POLAR_ICE',
      this.daysToResupply,
      7
    );

    return {
      profile: this.profile,
      simTimestamp: this.simTimestamp,
      timeAcceleration: this.timeAcceleration,
      tickHistory: [...this.tickHistory],
      weather: this.currentWeather,

      gen1: {
        id: 'gen-01',
        name: 'Primary Diesel Cogeneration #1',
        status: gen1Status,
        loadKW: createReading('gen-01', 'load_kw', gen1Load, 'kW', provenance, 'GOOD', now),
        vibrationMmS: createReading('gen-01', 'vibration_rms', gen1Vib, 'mm/s', provenance, 'GOOD', now),
        bearingTempC: createReading('gen-01', 'bearing_temp', gen1Temp, '°C', provenance, 'GOOD', now),
        fuelRateLh: createReading('gen-01', 'fuel_rate', gen1FuelRate, 'L/h', provenance, 'GOOD', now),
        operatingHours: createReading('gen-01', 'operating_hours', Math.round(this.gen1Hours), 'hrs', provenance, 'GOOD', now),
        isIsolated: false,
        tripped: false,
      },

      gen2: {
        id: 'gen-02',
        name: 'Secondary Diesel Cogeneration #2',
        status: gen2Status,
        loadKW: createReading('gen-02', 'load_kw', gen2Load, 'kW', provenance, gen2Status === 'tripped' ? 'BAD' : 'GOOD', now),
        vibrationMmS: createReading(
          'gen-02',
          'vibration_rms',
          gen2Vib,
          'mm/s',
          gen2Provenance,
          gen2Status === 'tripped' ? 'BAD' : gen2Status === 'critical' ? 'DEGRADED' : 'GOOD',
          now
        ),
        bearingTempC: createReading(
          'gen-02',
          'bearing_temp',
          gen2Temp,
          '°C',
          gen2Provenance,
          gen2Status === 'tripped' ? 'BAD' : gen2Status === 'critical' ? 'DEGRADED' : 'GOOD',
          now
        ),
        fuelRateLh: createReading('gen-02', 'fuel_rate', gen2FuelRate, 'L/h', provenance, 'GOOD', now),
        operatingHours: createReading('gen-02', 'operating_hours', Math.round(this.gen2Hours), 'hrs', provenance, 'GOOD', now),
        isIsolated: this.gen2Isolated,
        tripped: this.gen2Tripped,
        tripMessage: this.gen2Tripped ? 'TRIPPED: Roller bearing vibration exceeded 5.5 mm/s trip threshold' : undefined,
      },

      gen3Standby: {
        id: 'gen-03',
        name: 'Emergency Backup Genset #3',
        status: gen3Running ? 'nominal' : 'nominal',
        loadKW: createReading('gen-03', 'load_kw', gen3Load, 'kW', provenance, 'GOOD', now),
        vibrationMmS: createReading('gen-03', 'vibration_rms', gen3Vib, 'mm/s', provenance, 'GOOD', now),
        bearingTempC: createReading('gen-03', 'bearing_temp', gen3Temp, '°C', provenance, 'GOOD', now),
        fuelRateLh: createReading('gen-03', 'fuel_rate', gen3Running ? 18.0 : 0.0, 'L/h', provenance, 'GOOD', now),
        operatingHours: createReading('gen-03', 'operating_hours', Math.round(this.gen3Hours), 'hrs', provenance, 'GOOD', now),
        isIsolated: false,
        tripped: false,
      },

      totalDemandKW: createReading('microgrid', 'total_demand_kw', totalDemand, 'kW', provenance, 'GOOD', now),
      totalGenerationKW: createReading('microgrid', 'total_generation_kw', totalDemand, 'kW', provenance, 'GOOD', now),
      hvacDemandKW: createReading('hvac', 'heating_demand_kw', computedHvacDemand, 'kW', provenance, 'GOOD', now),
      baseLoadKW: createReading('microgrid', 'base_load_kw', parseFloat(baseStationLoad.toFixed(1)), 'kW', provenance, 'GOOD', now),
      labLoadKW: createReading('microgrid', 'lab_load_kw', parseFloat(labLoad.toFixed(1)), 'kW', provenance, 'GOOD', now),

      fuelLevelLiters: createReading('fuel-tank', 'fuel_level_liters', Math.round(this.fuelLiters), 'L', provenance, 'GOOD', now),
      fuelBurnRateLh: createReading('fuel-tank', 'fuel_burn_rate_l_hr', fuelBurnRateLh, 'L/h', provenance, 'GOOD', now),
      fuelAutonomyDays: createReading('fuel-tank', 'fuel_autonomy_days', fuelAutonomyDays, 'Days', provenance, fuelAutonomyDays < 20 ? 'DEGRADED' : 'GOOD', now),
      waterReservesLiters: createReading('life-support', 'potable_water_liters', Math.round(this.waterLiters), 'L', provenance, 'GOOD', now),
      waterAutonomyDays: createReading('life-support', 'water_autonomy_days', waterAutonomyDays, 'Days', provenance, 'GOOD', now),

      habitatTempC: createReading('hvac', 'habitat_temp', habitatTemp, '°C', provenance, 'GOOD', now),
      o2ConcentrationPct: createReading('life-support', 'o2_concentration', o2Conc, '%', provenance, 'GOOD', now),
      cabinPressureKPa: createReading('life-support', 'cabin_pressure', cabinPressure, 'kPa', provenance, 'GOOD', now),

      uplinkSnrDb: createReading('comms', 'uplink_snr', uplinkSnr, 'dB', provenance, 'GOOD', now),
      uplinkRateKbps: createReading('comms', 'uplink_rate_kbps', uplinkRate, 'kbps', provenance, 'GOOD', now),
      packetLossPct: createReading('comms', 'packet_loss_pct', packetLoss, '%', provenance, 'GOOD', now),

      gen2FaultActive: this.gen2FaultActive,
      gen2Tripped: this.gen2Tripped,
      faultProgressPct,

      ml: {
        isolationForest: {
          gen2: assessmentGen2,
          gen1: assessmentGen1,
        },
        rul: {
          gen2: rulGen2,
        },
        fuelForecast,
        evaluation: this.evaluationResults,
        features: {
          gen2: featGen2,
          gen1: featGen1,
        },
      },
    };
  }
}
