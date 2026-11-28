/**
 * Deadband Delta Filtering & Telemetry Batch Compression
 * Designed for low-bandwidth satellite links (e.g. Inmarsat / GSAT polar uplinks).
 * 
 * Filters out stationary readings where change is smaller than deadband threshold,
 * batches the delta readings, and measures real raw bytes vs compressed bytes.
 */

import { TelemetryReading } from './schema';

export interface DeadbandConfig {
  vibrationMmS: number;  // default 0.05 mm/s
  bearingTempC: number;  // default 0.5 °C
  loadKW: number;        // default 1.0 kW
  ambientTempC: number;  // default 0.5 °C
  fuelLevelL: number;    // default 5.0 L
  heartbeatMs: number;   // Max time to force transmission even if stationary (default 60,000 ms)
}

export const DEFAULT_DEADBAND_CONFIG: DeadbandConfig = {
  vibrationMmS: 0.04,
  bearingTempC: 0.4,
  loadKW: 1.0,
  ambientTempC: 0.4,
  fuelLevelL: 5.0,
  heartbeatMs: 60_000,
};

export interface SyncCompressionResult {
  totalReadingsCount: number;
  filteredReadingsCount: number;
  rawBytes: number;
  filteredBytes: number;
  bandwidthSavedBytes: number;
  savingsPercentage: number;
  syncDurationMs: number;
}

export class DeltaFilterEngine {
  private lastTransmittedValues: Map<string, { value: number; timestamp: number }> = new Map();
  private config: DeadbandConfig;

  constructor(config: DeadbandConfig = DEFAULT_DEADBAND_CONFIG) {
    this.config = config;
  }

  private getDeadband(metric: string): number {
    if (metric.includes('vib')) return this.config.vibrationMmS;
    if (metric.includes('temp')) return this.config.bearingTempC;
    if (metric.includes('load') || metric.includes('kw') || metric.includes('demand')) return this.config.loadKW;
    if (metric.includes('fuel')) return this.config.fuelLevelL;
    return 0.1;
  }

  /**
   * Applies deadband filter to a batch of raw readings and measures bytes
   */
  public filterAndCompress(readings: TelemetryReading<number>[]): {
    filteredReadings: TelemetryReading<number>[];
    stats: SyncCompressionResult;
  } {
    const startTime = performance.now();
    const filteredReadings: TelemetryReading<number>[] = [];

    // Calculate raw JSON bytes
    const rawPayload = JSON.stringify(readings);
    const rawBytes = new TextEncoder().encode(rawPayload).length;

    for (const reading of readings) {
      const key = `${reading.assetId}:${reading.metric}`;
      const last = this.lastTransmittedValues.get(key);
      const deadband = this.getDeadband(reading.metric);

      const isStationary =
        last &&
        Math.abs(reading.value - last.value) < deadband &&
        reading.timestamp - last.timestamp < this.config.heartbeatMs;

      if (!isStationary) {
        filteredReadings.push(reading);
        this.lastTransmittedValues.set(key, {
          value: reading.value,
          timestamp: reading.timestamp,
        });
      }
    }

    // Format compressed batch with delta encoding: [[timestamp, assetId, metric, value]]
    const compactBatch = filteredReadings.map((r) => [
      r.timestamp,
      r.assetId,
      r.metric,
      parseFloat(r.value.toFixed(2)),
      r.provenance === 'REAL' ? 1 : r.provenance === 'SIMULATED' ? 2 : 3,
    ]);
    const filteredPayload = JSON.stringify({ b: compactBatch });
    const filteredBytes = new TextEncoder().encode(filteredPayload).length;

    const savedBytes = Math.max(0, rawBytes - filteredBytes);
    const savingsPct = rawBytes > 0 ? (savedBytes / rawBytes) * 100 : 0;

    return {
      filteredReadings,
      stats: {
        totalReadingsCount: readings.length,
        filteredReadingsCount: filteredReadings.length,
        rawBytes,
        filteredBytes,
        bandwidthSavedBytes: savedBytes,
        savingsPercentage: parseFloat(savingsPct.toFixed(1)),
        syncDurationMs: Math.round(performance.now() - startTime),
      },
    };
  }

  public reset(): void {
    this.lastTransmittedValues.clear();
  }
}
