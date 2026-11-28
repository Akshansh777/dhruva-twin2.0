/**
 * Station Profile & Asset Configuration Types
 */

export interface MetricThresholds {
  metric: string;
  label: string;
  unit: string;
  nominal: number;
  warnLow?: number;
  warnHigh?: number;
  tripLow?: number;
  tripHigh?: number;
}

export interface AssetConfig {
  id: string;
  name: string;
  type: 'generator' | 'hvac' | 'fuel' | 'life_support' | 'comms' | 'weather' | 'structural';
  podId: string;
  nominalCapacityKW?: number;
  metrics: MetricThresholds[];
}

export interface PodConfig {
  id: string;
  name: string;
  type: string;
  description: string;
  basePowerKW: number;
  position: [number, number, number]; // 3D local coordinate
}

export interface StationProfile {
  id: string;
  name: string;
  code: string;
  terrain: 'POLAR_ICE' | 'HIGH_ALTITUDE' | 'OFFSHORE_MARINE';
  terrainLabel: string;
  lat: number;
  lon: number;
  elevationM: number;
  commissionedYear: number;
  crewCount: number;
  missionDay: number;
  description: string;
  structureSpecs: {
    mainHabitation: string;
    podsCount: number;
    isolatedUnits: number;
  };
  assets: AssetConfig[];
  pods: PodConfig[];
}
