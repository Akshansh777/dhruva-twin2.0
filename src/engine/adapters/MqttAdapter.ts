import { DataAdapter, DataAdapterStatus, ColumnMappingItem } from './types';
import { TelemetryReading, createReading, Quality } from '../schema';

export interface MqttConfig {
  brokerUrl: string; // e.g., 'wss://broker.hivemq.com:8884/mqtt' or 'ws://127.0.0.1:9001'
  topic: string;     // e.g., 'stations/bharati/generators/+'
  clientId?: string;
  mappings: ColumnMappingItem[];
}

export class MqttAdapter implements DataAdapter {
  public id = 'mqtt-ws';
  public name = 'MQTT over WebSocket Edge Telemetry Broker';
  public type = 'MQTT' as const;

  private socket: WebSocket | null = null;
  private isConnected = false;
  private connectionState: 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR' = 'DISCONNECTED';
  private errorMessage?: string;

  private config: MqttConfig = {
    brokerUrl: 'wss://broker.hivemq.com:8884/mqtt',
    topic: 'dhruva/stations/bharati/telemetry',
    mappings: [
      { targetAssetId: 'gen-02', targetMetric: 'vibration_rms', targetUnit: 'mm/s', sourceColumn: 'vibration' },
      { targetAssetId: 'gen-02', targetMetric: 'bearing_temp', targetUnit: '°C', sourceColumn: 'temperature' },
      { targetAssetId: 'gen-02', targetMetric: 'load_kw', targetUnit: 'kW', sourceColumn: 'load' },
    ],
  };

  private listeners: Set<(reading: TelemetryReading<number>) => void> = new Set();
  private processedCount = 0;
  private bytesCount = 0;

  public getStatus(): DataAdapterStatus {
    return {
      type: 'MQTT',
      state: this.connectionState,
      readingsProcessed: this.processedCount,
      bytesReceived: this.bytesCount,
      lastReadingTime: Date.now(),
      errorMessage: this.errorMessage,
    };
  }

  public setConfig(config: Partial<MqttConfig>): void {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): MqttConfig {
    return this.config;
  }

  public async connect(): Promise<void> {
    if (this.socket) {
      this.socket.close();
    }

    this.connectionState = 'CONNECTING';
    this.errorMessage = undefined;

    return new Promise((resolve, reject) => {
      try {
        // Native browser WebSocket connection to MQTT over WebSocket or JSON bridge
        this.socket = new WebSocket(this.config.brokerUrl, ['mqtt', 'mqttv3.1', 'json']);

        const timeout = setTimeout(() => {
          if (this.connectionState === 'CONNECTING') {
            this.connectionState = 'ERROR';
            this.errorMessage = 'Connection timeout to broker URL: ' + this.config.brokerUrl;
            resolve();
          }
        }, 5000);

        this.socket.onopen = () => {
          clearTimeout(timeout);
          this.isConnected = true;
          this.connectionState = 'CONNECTED';
          resolve();
        };

        this.socket.onmessage = (event) => {
          this.handleIncomingMessage(event.data);
        };

        this.socket.onerror = (err) => {
          clearTimeout(timeout);
          this.connectionState = 'ERROR';
          this.errorMessage = 'WebSocket error connecting to broker';
          resolve(); // Resolve to avoid unhandled rejection in UI
        };

        this.socket.onclose = () => {
          this.isConnected = false;
          if (this.connectionState !== 'ERROR') {
            this.connectionState = 'DISCONNECTED';
          }
        };
      } catch (err: any) {
        this.connectionState = 'ERROR';
        this.errorMessage = err?.message || 'Failed to initialize WebSocket client';
        resolve();
      }
    });
  }

  public async disconnect(): Promise<void> {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.isConnected = false;
    this.connectionState = 'DISCONNECTED';
  }

  public onReading(callback: (reading: TelemetryReading<number>) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Parses incoming JSON MQTT/WebSocket telemetry payloads
   */
  private handleIncomingMessage(rawData: any): void {
    try {
      let text = '';
      if (typeof rawData === 'string') {
        text = rawData;
      } else if (rawData instanceof ArrayBuffer) {
        text = new TextDecoder().decode(rawData);
      }

      this.bytesCount += text.length;

      // Extract JSON payload
      // In MQTT over WS, JSON payload is either raw text or within MQTT PUBLISH packet
      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}');
      if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
        const jsonStr = text.substring(jsonStart, jsonEnd + 1);
        const payload = JSON.parse(jsonStr);

        // Map payload fields using active mapping
        this.config.mappings.forEach((m) => {
          if (payload[m.sourceColumn] !== undefined) {
            const val = parseFloat(payload[m.sourceColumn]);
            if (!isNaN(val)) {
              const reading = createReading<number>(
                m.targetAssetId,
                m.targetMetric,
                val,
                m.targetUnit,
                'REAL',
                'GOOD',
                payload.timestamp || Date.now()
              );
              this.processedCount++;
              this.listeners.forEach((cb) => cb(reading));
            }
          }
        });
      }
    } catch {
      // Ignore binary framing headers if pure binary MQTT packet
    }
  }

  /**
   * Helper to simulate a test MQTT live packet from the UI
   */
  public simulatePacket(payload: Record<string, number>): void {
    this.handleIncomingMessage(JSON.stringify({ ...payload, timestamp: Date.now() }));
  }
}
