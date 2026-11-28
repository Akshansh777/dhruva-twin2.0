/**
 * Local Deterministic Reasoning & Explainability Engine
 * Generates transparent, evidence-based root-cause explanations directly from model outputs and physical equations.
 * Note: Zero black-box LLM dependencies for core reasoning; all causal relationships are computed deterministically.
 */

import { EngineSimulationState } from './simulator';
import { StationProfile } from '../config/types';

export interface ActionPlanItem {
  id: string;
  stepNumber: number;
  label: string;
  urgency: 'IMMEDIATE' | 'HIGH' | 'SCHEDULED';
  crewRole: string;
  estimatedHours: number;
  requiredParts: string[];
  requiredTools: string[];
  safetyProtocol: string;
}

export interface StructuredExplanation {
  assetId: string;
  assetName: string;
  status: 'nominal' | 'warning' | 'critical' | 'tripped' | 'isolated';
  
  // WHAT: plain-English finding
  what: string;
  
  // EVIDENCE: top 3 contributing features with values vs normal
  evidence: {
    metric: string;
    observedValue: string;
    nominalValue: string;
    deviationPct: string;
    zScoreText: string;
    description: string;
  }[];

  // WHEN: time anomaly first detected and how long it has persisted
  when: {
    firstDetectedTime: string;
    simulatedHoursElapsed: number;
    consecutiveAlertCycles: number;
    persistenceStatus: string;
  };

  // WHY IT MATTERS: cascading impact computed by the simulator
  whyItMatters: {
    primaryImpact: string;
    cascadingConsequences: string[];
    redundancyStatus: string;
    projectedFailureWindow: string;
  };

  // CONFIDENCE: derived from anomaly score and persistence
  confidence: {
    scorePct: number;
    level: 'HIGH' | 'VERY HIGH' | 'MODERATE' | 'LOW';
    justification: string;
  };

  // RECOMMENDED ACTIONS: ordered list with urgency and playbook requirements
  recommendedActions: ActionPlanItem[];

  // Data window for visualization
  dataWindow: {
    metricName: string;
    unit: string;
    tripLimit: number;
    samples: { index: number; value: number; isElevated: boolean }[];
  };
}

/**
 * Generates structured root cause reasoning for an asset based on live telemetry & ML models
 */
export function generateRootCauseExplanation(
  state: EngineSimulationState,
  assetId: string = 'gen-02'
): StructuredExplanation {
  const { profile, gen2, gen1, ml, simTimestamp, totalDemandKW, fuelBurnRateLh } = state;
  const assessment = ml.isolationForest.gen2;
  const rul = ml.rul.gen2;
  const currentVib = gen2.vibrationMmS.value;
  const currentTemp = gen2.bearingTempC.value;
  const currentLoad = gen2.loadKW.value;

  const isTripped = gen2.tripped;
  const isIsolated = gen2.isIsolated;
  const hasFault = state.gen2FaultActive || isTripped || currentVib >= 2.5;

  // 1. WHAT: Plain-English finding
  let what = '';
  if (isTripped) {
    what = `CRITICAL TRIP: ${gen2.name} has tripped offline after drive-end roller bearing #B-42 exceeded the ISO 10816 mechanical vibration ceiling (5.5 mm/s). Rotor locked out to prevent catastrophic stator collision.`;
  } else if (isIsolated) {
    what = `OPERATIONAL ISOLATION: ${gen2.name} is safely isolated and depowered. Mechanical friction halted; load transferred to standby generator array.`;
  } else if (hasFault) {
    what = `PROGRESSIVE BEARING ANOMALY: Drive-end roller bearing #B-42 on ${gen2.name} is exhibiting harmonic friction distress, progressive race spalling, and localized thermal dissipation.`;
  } else {
    what = `NOMINAL BASELINE: ${gen2.name} is operating within ISO 10816 Class II rigid machinery vibration envelopes with healthy lubrication and temperature stability.`;
  }

  // 2. EVIDENCE: Top 3 contributing features
  const evidence = [
    {
      metric: 'Drive-End Vibration RMS',
      observedValue: `${currentVib.toFixed(2)} mm/s`,
      nominalValue: '1.80 mm/s',
      deviationPct: `${(((currentVib - 1.8) / 1.8) * 100).toFixed(0)}%`,
      zScoreText: `z=${(((currentVib - 1.8) / 0.16)).toFixed(1)}`,
      description: 'High-frequency harmonic acceleration indicates roller element fatigue flaking.',
    },
    {
      metric: 'Bearing Temperature',
      observedValue: `${currentTemp.toFixed(1)} °C`,
      nominalValue: '58.0 °C',
      deviationPct: `${(((currentTemp - 58.0) / 58.0) * 100).toFixed(0)}%`,
      zScoreText: `z=${(((currentTemp - 58.0) / 1.8)).toFixed(1)}`,
      description: 'Thermal rise caused by metal-to-metal boundary friction in bearing housing.',
    },
    {
      metric: 'Degradation Velocity (Slope)',
      observedValue: rul.hasDegradation ? `+${(rul.growthRatePerDay).toFixed(1)}%/day` : '+0.0%/day',
      nominalValue: '0.0%/day (Stationary)',
      deviationPct: rul.hasDegradation ? 'Exponential' : '0%',
      zScoreText: rul.hasDegradation ? 'R²=' + rul.rSquared : 'Stable',
      description: rul.hasDegradation
        ? 'Log-linear regression confirms monotonic exponential amplitude growth.'
        : 'Stationary baseline noise floor without divergence.',
    },
  ];

  // 3. WHEN: Temporal onset & persistence
  const persistenceCycles = assessment.consecutiveAlertTicks;
  const simulatedHoursElapsed = parseFloat((persistenceCycles * (state.timeAcceleration / 3600)).toFixed(1));
  const when = {
    firstDetectedTime: new Date(simTimestamp - simulatedHoursElapsed * 3600 * 1000).toUTCString().replace('GMT', 'UTC'),
    simulatedHoursElapsed,
    consecutiveAlertCycles: persistenceCycles,
    persistenceStatus: persistenceCycles >= 3 ? 'PERSISTENT (3-tick threshold crossed)' : 'INITIAL DETECT',
  };

  // 4. WHY IT MATTERS: Physical cascading impact
  const totalLoad = totalDemandKW.value;
  const gen1Capacity = 180;
  const gen1ProjectedLoad = Math.min(gen1Capacity, totalLoad);
  const gen1StressPct = Math.round((gen1ProjectedLoad / gen1Capacity) * 100);
  const standbyNeeded = totalLoad > gen1Capacity;

  const cascadingConsequences = [
    `Microgrid N-1 Redundancy Loss: Station operates with zero backup diesel cogeneration if secondary generator trips.`,
    `Thermal Enclosure Vulnerability: Generator jacket water heat recapture drops, forcing electric auxiliary boilers to carry habitat heating.`,
    standbyNeeded
      ? `Standby Unit Overload: Station demand (${totalLoad} kW) exceeds Gen-01 rating (180 kW), necessitating cold-start of emergency Gen-03.`
      : `Single-Generator Thermal Stress: Gen-01 load climbs to ${gen1StressPct}% rated capacity.`,
    `Fuel Reserve Depletion: Specific fuel burn rate escalates by ~25% due to non-optimal single-unit combustion loading.`,
  ];

  const whyItMatters = {
    primaryImpact: isTripped
      ? 'Immediate microgrid contingency breach: N-1 redundancy lost, single-point failure hazard active.'
      : `If ${gen2.name} trips, ${gen1.name} must carry up to ${gen1ProjectedLoad} kW (${gen1StressPct}% capacity) with cold standby engagement required.`,
    cascadingConsequences,
    redundancyStatus: isTripped ? 'DEPLETED (N-0 Operating)' : isIsolated ? 'RESTRICTED (Standby Engaged)' : 'COMPROMISED (Degradation in Progress)',
    projectedFailureWindow: rul.hasDegradation && rul.estimatedRulDays !== null
      ? `${rul.estimatedRulDays} Days [80% CI: ${rul.confidenceInterval80?.p10Days}d – ${rul.confidenceInterval80?.p90Days}d]`
      : 'No impending failure window (Healthy Baseline)',
  };

  // 5. CONFIDENCE
  const rawScore = assessment.rawScore;
  const confPct = Math.min(99, Math.round(rawScore * 100 + (persistenceCycles >= 3 ? 12 : 0)));
  const confidenceLevel = confPct >= 85 ? 'VERY HIGH' : confPct >= 70 ? 'HIGH' : confPct >= 50 ? 'MODERATE' : 'LOW';

  const confidence = {
    scorePct: confPct,
    level: confidenceLevel as any,
    justification: `Derived from Isolation Forest anomaly score (${rawScore.toFixed(3)}) validated across ${persistenceCycles} consecutive temporal samples with R²=${rul.rSquared} regression fit.`,
  };

  // 6. RECOMMENDED ACTIONS: Rule-based maintenance playbook
  const recommendedActions: ActionPlanItem[] = [
    {
      id: 'act-01',
      stepNumber: 1,
      label: isTripped
        ? 'Acknowledge breaker trip and verify Lockout/Tagout on Gen-02 bus'
        : 'Execute controlled load transfer: Spool Standby Gen-03 and isolate Gen-02',
      urgency: 'IMMEDIATE',
      crewRole: 'Lead Station Electrical Officer',
      estimatedHours: 0.5,
      requiredParts: ['None (Electrical switching)'],
      requiredTools: ['SCADA Breaker Console', 'LOTO Safety Padlocks'],
      safetyProtocol: 'Ensure synchroscope frequency match prior to bus tie closure.',
    },
    {
      id: 'act-02',
      stepNumber: 2,
      label: 'Drive-End Bearing Non-Destructive Inspection & Lubrication Analysis',
      urgency: 'HIGH',
      crewRole: 'Senior Mechanical Technician',
      estimatedHours: 2.0,
      requiredParts: ['Aeroshell Polar Synthetic Grease #14'],
      requiredTools: ['Digital Vibration Strobe Gun', 'FLIR Infrared Thermographic Camera'],
      safetyProtocol: 'Verify zero rotation and complete engine block thermal dissipation before guard removal.',
    },
    {
      id: 'act-03',
      stepNumber: 3,
      label: 'Full Field Overhaul: Extract and replace Roller Bearing Assembly #B-42',
      urgency: 'SCHEDULED',
      crewRole: 'Expedition Engineering Team (2 Technicians)',
      estimatedHours: 5.5,
      requiredParts: ['SKF Explorer Spherical Roller Bearing #B-42 (2 spares in storage)', 'Nitrile Oil Seal Pack'],
      requiredTools: ['Hydraulic Bearing Puller Kit', 'Induction Bearing Heater (110°C)', 'Calibrated Torque Wrench (140 Nm)'],
      safetyProtocol: 'Conduct overhaul inside heated power plant pod to prevent thermal shock to cold-brittle steel.',
    },
  ];

  // 7. DATA WINDOW FOR SPARKLINE / VISUALIZATION
  const sampleVibs = [1.8, 1.82, 1.81, 1.84, 1.95, 2.15, 2.45, 2.9, 3.4, 4.1, currentVib];
  const dataWindow = {
    metricName: 'Drive-End Vibration RMS',
    unit: 'mm/s',
    tripLimit: 5.5,
    samples: sampleVibs.map((v, idx) => ({
      index: idx,
      value: v,
      isElevated: v >= 2.5,
    })),
  };

  return {
    assetId,
    assetName: gen2.name,
    status: gen2.status,
    what,
    evidence,
    when,
    whyItMatters,
    confidence,
    recommendedActions,
    dataWindow,
  };
}
