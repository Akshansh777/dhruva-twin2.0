/**
 * Canonical Telemetry & Reading Schema for Dhruva-Twin
 * Every telemetry data point carries strict timestamp, asset, quality, and provenance metadata.
 */

export type Provenance = 'REAL' | 'SIMULATED' | 'UPLOADED';

export type Quality = 'GOOD' | 'DEGRADED' | 'STALE' | 'BAD';

export interface TelemetryReading<T = number> {
  timestamp: number; // Unix timestamp in milliseconds
  assetId: string;   // e.g., 'gen-01', 'gen-02', 'weather-station', 'hvac', 'fuel-tank', 'life-support', 'comms'
  metric: string;    // e.g., 'vibration_rms', 'bearing_temp', 'ambient_temp', 'fuel_level'
  value: T;          // Numerical or state value
  unit: string;      // e.g., 'mm/s', '°C', 'kW', 'L', 'kPa', '%', 'km/h'
  quality: Quality;
  provenance: Provenance;
}

/**
 * Helper to construct a canonical TelemetryReading
 */
export function createReading<T = number>(
  assetId: string,
  metric: string,
  value: T,
  unit: string,
  provenance: Provenance,
  quality: Quality = 'GOOD',
  timestamp: number = Date.now()
): TelemetryReading<T> {
  return {
    timestamp,
    assetId,
    metric,
    value,
    unit,
    quality,
    provenance,
  };
}

/**
 * Canonical dictionary mapping key -> TelemetryReading
 */
export type TelemetryMap = Record<string, TelemetryReading>;
