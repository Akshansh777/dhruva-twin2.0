import { DataAdapter, DataAdapterStatus } from './types';
import { TelemetryReading } from '../schema';

/**
 * Modbus TCP / RTU Gateway Adapter Stub
 * 
 * In production edge deployments, SCADA PLCs communicate over RS-485 or Modbus TCP.
 * Browser sandboxing prevents raw TCP/serial socket binds without an edge gateway bridge.
 * Refer to /docs/adapters.md for edge gateway deployment architecture.
 */
export class ModbusStubAdapter implements DataAdapter {
  public id = 'modbus-tcp';
  public name = 'Modbus TCP / RTU Edge Gateway (Stub)';
  public type = 'MODBUS' as const;

  public host = '192.168.1.50';
  public port = 502;
  public slaveId = 1;
  public registers = [
    { address: 40001, metric: 'vibration_rms', scale: 0.01 },
    { address: 40002, metric: 'bearing_temp', scale: 0.1 },
    { address: 40003, metric: 'generator_load', scale: 1.0 },
  ];

  public getStatus(): DataAdapterStatus {
    return {
      type: 'MODBUS',
      state: 'DISCONNECTED',
      readingsProcessed: 0,
      bytesReceived: 0,
      errorMessage: 'Modbus TCP requires edge gateway proxy (see /docs/adapters.md)',
    };
  }

  public async connect(): Promise<void> {
    throw new Error('Direct Modbus TCP from browser requires Node.js edge proxy gateway.');
  }

  public async disconnect(): Promise<void> {}

  public onReading(callback: (reading: TelemetryReading<number>) => void): () => void {
    return () => {};
  }
}
