import { DataAdapter, DataAdapterStatus } from './types';
import { TelemetryReading } from '../schema';

/**
 * OPC-UA Industrial Gateway Adapter Stub
 * 
 * In heavy industrial facilities (such as Sagar Deep platform or polar station SCADA),
 * telemetry is served via binary OPC-UA TCP (opc.tcp://).
 * Browser environments access OPC-UA through an edge gateway bridging OPC-UA to WebSocket.
 * Refer to /docs/adapters.md for full deployment topology and configuration instructions.
 */
export class OpcUaStubAdapter implements DataAdapter {
  public id = 'opc-ua';
  public name = 'OPC-UA Industrial Edge Gateway (Stub)';
  public type = 'OPC_UA' as const;

  public endpointUrl = 'opc.tcp://192.168.1.100:4840';
  public securityMode = 'SignAndEncrypt';
  public nodeIds = [
    'ns=2;s=Bharati.Gen02.VibrationRMS',
    'ns=2;s=Bharati.Gen02.BearingTemperature',
    'ns=2;s=Bharati.Gen02.ElectricalLoad',
  ];

  public getStatus(): DataAdapterStatus {
    return {
      type: 'OPC_UA',
      state: 'DISCONNECTED',
      readingsProcessed: 0,
      bytesReceived: 0,
      errorMessage: 'OPC-UA requires edge gateway WebSocket bridge (see /docs/adapters.md)',
    };
  }

  public async connect(): Promise<void> {
    throw new Error('Direct OPC-UA binary protocol requires edge gateway WebSocket bridge.');
  }

  public async disconnect(): Promise<void> {}

  public onReading(callback: (reading: TelemetryReading<number>) => void): () => void {
    return () => {};
  }
}
