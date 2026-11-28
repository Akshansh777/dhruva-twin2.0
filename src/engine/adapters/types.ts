/**
 * Data Adapter Layer for Dhruva-Twin
 * Provides a unified abstraction for telemetry ingestion from the physical world:
 * - SimulatorAdapter (Internal edge physics engine)
 * - CsvAdapter (File upload with auto-mapping, validation, and replay)
 * - MqttAdapter (MQTT over WebSocket real-time edge broker)
 * - ModbusAdapter & OpcUaAdapter (Edge gateway protocol stubs)
 */

import { TelemetryReading, Provenance, Quality } from '../schema';

export type AdapterType = 'SIMULATOR' | 'CSV' | 'MQTT' | 'MODBUS' | 'OPC_UA';

export type AdapterConnectionState =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'REPLAYING'
  | 'PAUSED'
  | 'ERROR';

export interface ColumnMappingItem {
  targetAssetId: string;
  targetMetric: string;
  targetUnit: string;
  sourceColumn: string;
  scaleFactor?: number;
}

export interface CsvMappingConfig {
  profileId: string;
  timestampColumn: string;
  timestampFormat?: 'iso' | 'epoch_ms' | 'epoch_s';
  mappings: ColumnMappingItem[];
}

export interface DataQualityReport {
  totalRows: number;
  validRows: number;
  missingValuesCount: number;
  timeGapsCount: number;
  anomaliesDetected: number;
  sampleFrequencySeconds: number;
  columnCoveragePct: number;
  warnings: string[];
}

export interface DataAdapterStatus {
  type: AdapterType;
  state: AdapterConnectionState;
  readingsProcessed: number;
  bytesReceived: number;
  lastReadingTime?: number;
  errorMessage?: string;
}

export interface DataAdapter {
  id: string;
  name: string;
  type: AdapterType;
  getStatus(): DataAdapterStatus;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  onReading(callback: (reading: TelemetryReading<number>) => void): () => void;
}
