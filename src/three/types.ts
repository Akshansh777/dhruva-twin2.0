import { TelemetryReading } from '../engine/schema';

export type StationViewMode = 'overview' | 'pod-inside' | 'part-detail';

export interface EquipmentPartDef {
  id: string;
  name: string;
  category: string;
  parentPodId: string;
  localPos: [number, number, number];
  size: [number, number, number];
  shape: 'cylinder' | 'box' | 'sphere' | 'torus' | 'pipes';
  nominalMetric: string;
  nominalValue: string;
  unit: string;
  metricKey: string;
  description: string;
  safetyCheck: string;
  maintenanceStep: string;
}

export interface SelectedPartState {
  partDef: EquipmentPartDef;
  currentValue: number;
  nominalValue: number;
  status: 'nominal' | 'warning' | 'critical' | 'tripped' | 'offline';
  healthScorePct: number;
  anomalyScore?: number;
  rulDays?: number | null;
  historySparkline: number[];
  provenance: 'REAL' | 'SIMULATED' | 'UPLOADED';
}
