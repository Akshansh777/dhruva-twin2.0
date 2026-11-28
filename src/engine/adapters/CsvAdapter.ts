import {
  DataAdapter,
  DataAdapterStatus,
  CsvMappingConfig,
  ColumnMappingItem,
  DataQualityReport,
} from './types';
import { TelemetryReading, createReading } from '../schema';

export interface ParsedCsvData {
  headers: string[];
  rows: Record<string, string>[];
}

export class CsvAdapter implements DataAdapter {
  public id = 'csv-upload';
  public name = 'CSV File Ingest & Replay Adapter';
  public type = 'CSV' as const;

  private isConnected = false;
  private isReplaying = false;
  private replayTimer: any = null;
  private currentRowIndex = 0;
  private replaySpeedMultiplier = 1; // 1x, 5x, 20x, 100x

  private listeners: Set<(reading: TelemetryReading<number>) => void> = new Set();
  private parsedData: ParsedCsvData | null = null;
  private activeMapping: CsvMappingConfig | null = null;
  private qualityReport: DataQualityReport | null = null;

  private processedCount = 0;
  private bytesCount = 0;

  public getStatus(): DataAdapterStatus {
    return {
      type: 'CSV',
      state: this.isReplaying
        ? 'REPLAYING'
        : this.isConnected
        ? 'CONNECTED'
        : 'DISCONNECTED',
      readingsProcessed: this.processedCount,
      bytesReceived: this.bytesCount,
      lastReadingTime: Date.now(),
    };
  }

  public async connect(): Promise<void> {
    this.isConnected = true;
  }

  public async disconnect(): Promise<void> {
    this.pauseReplay();
    this.isConnected = false;
  }

  public onReading(callback: (reading: TelemetryReading<number>) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Parses raw CSV text into headers and row dictionaries
   */
  public parseCsvText(rawText: string): ParsedCsvData {
    this.bytesCount = new TextEncoder().encode(rawText).length;
    const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) {
      this.parsedData = { headers: [], rows: [] };
      return this.parsedData;
    }

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
    const rows: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim().replace(/^["']|["']$/g, ''));
      if (parts.length === headers.length) {
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = parts[idx];
        });
        rows.push(rowObj);
      }
    }

    this.parsedData = { headers, rows };
    this.currentRowIndex = 0;
    return this.parsedData;
  }

  /**
   * Auto-suggest column mappings by name similarity heuristics
   */
  public suggestMappings(headers: string[]): CsvMappingConfig {
    const mappings: ColumnMappingItem[] = [];
    let timestampCol = headers[0];

    // Find timestamp column
    for (const h of headers) {
      const lower = h.toLowerCase();
      if (lower.includes('time') || lower.includes('date') || lower === 'ts') {
        timestampCol = h;
        break;
      }
    }

    for (const h of headers) {
      if (h === timestampCol) continue;
      const lower = h.toLowerCase();

      if (lower.includes('vib') || lower.includes('rms') || lower.includes('accel')) {
        mappings.push({
          targetAssetId: 'gen-02',
          targetMetric: 'vibration_rms',
          targetUnit: 'mm/s',
          sourceColumn: h,
        });
      } else if (lower.includes('temp') || lower.includes('deg') || lower.includes('therm')) {
        mappings.push({
          targetAssetId: 'gen-02',
          targetMetric: 'bearing_temp',
          targetUnit: '°C',
          sourceColumn: h,
        });
      } else if (lower.includes('load') || lower.includes('kw') || lower.includes('power')) {
        mappings.push({
          targetAssetId: 'gen-02',
          targetMetric: 'load_kw',
          targetUnit: 'kW',
          sourceColumn: h,
        });
      } else if (lower.includes('fuel') || lower.includes('flow') || lower.includes('burn')) {
        mappings.push({
          targetAssetId: 'gen-02',
          targetMetric: 'fuel_rate',
          targetUnit: 'L/h',
          sourceColumn: h,
        });
      }
    }

    const config: CsvMappingConfig = {
      profileId: 'bharati',
      timestampColumn: timestampCol,
      mappings,
    };

    this.activeMapping = config;
    return config;
  }

  /**
   * Validate uploaded dataset and produce detailed Quality Report
   */
  public validateData(
    data: ParsedCsvData = this.parsedData!,
    mapping: CsvMappingConfig = this.activeMapping!
  ): DataQualityReport {
    if (!data || data.rows.length === 0) {
      return {
        totalRows: 0,
        validRows: 0,
        missingValuesCount: 0,
        timeGapsCount: 0,
        anomaliesDetected: 0,
        sampleFrequencySeconds: 0,
        columnCoveragePct: 0,
        warnings: ['Empty dataset provided.'],
      };
    }

    let validRows = 0;
    let missingValues = 0;
    let anomalies = 0;
    let timeGaps = 0;
    const warnings: string[] = [];

    let prevTs = 0;
    const timeDeltas: number[] = [];

    data.rows.forEach((row, idx) => {
      let isRowValid = true;

      // Validate timestamp
      const rawTs = row[mapping.timestampColumn];
      const parsedTs = Date.parse(rawTs) || parseFloat(rawTs);
      if (isNaN(parsedTs)) {
        missingValues++;
        isRowValid = false;
      } else {
        if (prevTs > 0) {
          const deltaSec = (parsedTs - prevTs) / 1000;
          if (deltaSec > 0) timeDeltas.push(deltaSec);
          if (deltaSec > 7200) timeGaps++; // Gap > 2 hours
        }
        prevTs = parsedTs;
      }

      // Validate mapped metric columns
      mapping.mappings.forEach((m) => {
        const valStr = row[m.sourceColumn];
        if (valStr === undefined || valStr === '' || isNaN(parseFloat(valStr))) {
          missingValues++;
          isRowValid = false;
        } else {
          const num = parseFloat(valStr);
          // Unit sanity bounds check
          if (m.targetMetric.includes('vib') && (num < 0 || num > 30)) {
            anomalies++;
          }
          if (m.targetMetric.includes('temp') && (num < -60 || num > 180)) {
            anomalies++;
          }
        }
      });

      if (isRowValid) validRows++;
    });

    const medianFreqSec =
      timeDeltas.length > 0
        ? timeDeltas.sort((a, b) => a - b)[Math.floor(timeDeltas.length / 2)]
        : 3600;

    const columnCoveragePct = Math.round(
      ((mapping.mappings.length + 1) / Math.max(1, data.headers.length)) * 100
    );

    if (missingValues > 0) {
      warnings.push(`Detected ${missingValues} missing/unparseable values across rows.`);
    }
    if (timeGaps > 0) {
      warnings.push(`Detected ${timeGaps} abnormal time gaps (> 2 hours between samples).`);
    }

    const report: DataQualityReport = {
      totalRows: data.rows.length,
      validRows,
      missingValuesCount: missingValues,
      timeGapsCount: timeGaps,
      anomaliesDetected: anomalies,
      sampleFrequencySeconds: Math.round(medianFreqSec),
      columnCoveragePct,
      warnings,
    };

    this.qualityReport = report;
    return report;
  }

  /**
   * Replay CSV rows emitting UPLOADED telemetry readings
   */
  public startReplay(
    speedMultiplier: number = 1,
    onProgress?: (progressPct: number, currentRecord: number, totalRecords: number) => void
  ): void {
    if (!this.parsedData || this.parsedData.rows.length === 0 || !this.activeMapping) return;

    this.isReplaying = true;
    this.replaySpeedMultiplier = speedMultiplier;

    const intervalMs = Math.max(50, 1000 / speedMultiplier);

    this.replayTimer = setInterval(() => {
      if (this.currentRowIndex >= this.parsedData!.rows.length) {
        this.pauseReplay();
        return;
      }

      const row = this.parsedData!.rows[this.currentRowIndex];
      const rawTs = row[this.activeMapping!.timestampColumn];
      const timestamp = Date.parse(rawTs) || (parseFloat(rawTs) * (parseFloat(rawTs) < 2000000000 ? 1000 : 1)) || Date.now();

      this.activeMapping!.mappings.forEach((m) => {
        const valStr = row[m.sourceColumn];
        const val = parseFloat(valStr);
        if (!isNaN(val)) {
          const reading = createReading<number>(
            m.targetAssetId,
            m.targetMetric,
            val,
            m.targetUnit,
            'UPLOADED',
            'GOOD',
            timestamp
          );
          this.processedCount++;
          this.listeners.forEach((cb) => cb(reading));
        }
      });

      this.currentRowIndex++;
      if (onProgress) {
        const pct = Math.round((this.currentRowIndex / this.parsedData!.rows.length) * 100);
        onProgress(pct, this.currentRowIndex, this.parsedData!.rows.length);
      }
    }, intervalMs);
  }

  public pauseReplay(): void {
    this.isReplaying = false;
    if (this.replayTimer) {
      clearInterval(this.replayTimer);
      this.replayTimer = null;
    }
  }

  public seek(index: number): void {
    if (this.parsedData) {
      this.currentRowIndex = Math.max(0, Math.min(this.parsedData.rows.length - 1, index));
    }
  }

  public getParsedData(): ParsedCsvData | null {
    return this.parsedData;
  }

  public getActiveMapping(): CsvMappingConfig | null {
    return this.activeMapping;
  }

  public setActiveMapping(mapping: CsvMappingConfig): void {
    this.activeMapping = mapping;
  }

  public getQualityReport(): DataQualityReport | null {
    return this.qualityReport;
  }

  public getCurrentRowIndex(): number {
    return this.currentRowIndex;
  }

  public isReplayActive(): boolean {
    return this.isReplaying;
  }
}
