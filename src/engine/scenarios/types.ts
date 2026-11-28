/**
 * Scenario Simulation & Predictive Monte Carlo Engine Types
 * 14-day high-speed forward projection over 50 randomized iterations.
 */

export interface ScenarioDefinition {
  id: string;
  name: string;
  description: string;
  icon: 'blizzard' | 'generator' | 'resupply' | 'custom';
  tempC: number;
  windKmh: number;
  resupplyDelayDays: number;
  failedAssetId: string | null; // e.g. 'gen-02'
  mitigationId?: string | null;
}

export type MitigationType =
  | 'none'
  | 'shed_load_20'
  | 'single_gen_eco'
  | 'maintenance_day3'
  | 'thermal_conserve';

export interface MitigationOption {
  id: MitigationType;
  label: string;
  description: string;
  impactSummary: string;
}

export interface DailyTrajectoryPoint {
  day: number;
  unmitigatedFuelLiters: number;
  mitigatedFuelLiters?: number;
  unmitigatedHabitatTemp: number;
  mitigatedHabitatTemp?: number;
  fuelP10: number;
  fuelMedian: number;
  fuelP90: number;
}

export interface CriticalAssetRisk {
  assetId: string;
  assetName: string;
  probabilityPct: number;
  consequence: string;
  criticality: 'CRITICAL' | 'HIGH' | 'MEDIUM';
}

export interface ScenarioSimulationSummary {
  scenarioId: string;
  scenarioName: string;
  totalRuns: number; // 50
  horizonDays: number; // 14
  
  // Risk Metrics
  fuelExhaustionProbabilityPct: number;
  earliestHabitatBreachDay: number | null; // null if no breach occurs
  minAutonomyDays: number;
  medianAutonomyDays: number;
  maxAutonomyDays: number;

  criticalAssets: CriticalAssetRisk[];
  dailyTrajectory: DailyTrajectoryPoint[];
  
  // Ranked Recommendations
  rankedMitigations: {
    mitigation: MitigationOption;
    projectedImprovement: string;
    fuelSavingsLiters: number;
    newExhaustionRiskPct: number;
  }[];

  // 3D Reflection
  affectedPodIds: string[];
  weatherConditions: {
    tempC: number;
    windKmh: number;
  };

  // Mitigation Comparison (if a mitigation is active)
  appliedMitigation?: MitigationOption | null;
  comparisonStats?: {
    unmitigatedRiskPct: number;
    mitigatedRiskPct: number;
    riskReductionPct: number;
    gainedAutonomyDays: number;
  };
}
