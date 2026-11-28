import { DataAdapter, DataAdapterStatus } from './types';
import { TelemetryReading } from '../schema';

export class SimulatorAdapter implements DataAdapter {
  public id = 'simulator';
  public name = 'Station Physics Edge Simulator';
  public type = 'SIMULATOR' as const;

  private isConnected = false;
  private listeners: Set<(reading: TelemetryReading<number>) => void> = new Set();
  private processedCount = 0;
  private bytesCount = 0;

  public getStatus(): DataAdapterStatus {
    return {
      type: 'SIMULATOR',
      state: this.isConnected ? 'CONNECTED' : 'DISCONNECTED',
      readingsProcessed: this.processedCount,
      bytesReceived: this.bytesCount,
      lastReadingTime: Date.now(),
    };
  }

  public async connect(): Promise<void> {
    this.isConnected = true;
  }

  public async disconnect(): Promise<void> {
    this.isConnected = false;
  }

  public onReading(callback: (reading: TelemetryReading<number>) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Internal ingestion pipe called when the worker/simulator ticks
   */
  public emitReading(reading: TelemetryReading<number>): void {
    if (!this.isConnected) return;
    this.processedCount++;
    this.bytesCount += 64; // Approximate size
    this.listeners.forEach((cb) => cb(reading));
  }
}
