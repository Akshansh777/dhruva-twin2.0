# Industrial Telemetry Adapters & Edge Deployment Architecture

## 1. Architectural Overview

Dhruva-Twin is designed for extreme remote edge deployment (Antarctic outposts, Himalayan observatories, and offshore rigs). The system operates on a pluggable data adapter layer (`/engine/adapters/`):

```
+-----------------------------------------------------------------------------------+
|                            PHYSICAL SENSOR HARDWARE                               |
|  [Vibration Piezo / RTD Temp]   [Modbus RS-485 PLC]   [OPC-UA SCADA Server]       |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                         LOCAL EDGE GATEWAY (RUST / NODE)                          |
|  - Polls Modbus TCP / RTU registers (port 502)                                    |
|  - Subscribes to OPC-UA Binary nodes (opc.tcp://:4840)                            |
|  - Bridges to local MQTT-over-WebSocket broker (wss://edge-node:8884/mqtt)        |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        DHRUVA-TWIN BROWSER EDGE ENGINE                            |
|  - Web Worker Edge Node: Physics Simulation + Feature Extraction                  |
|  - Pure TypeScript ML Models: Isolation Forest + RUL Bootstrap + Fuel Forecast     |
|  - Deadband Delta Filter & Batching for Low-Bandwidth Satellite Link               |
+-----------------------------------------------------------------------------------+
```

---

## 2. Implemented Adapters

### A. SimulatorAdapter (`/src/engine/adapters/SimulatorAdapter.ts`)
- Edge physics simulator running inside the client-side Web Worker.
- Dynamic heating balance, diesel engine fuel curves, and rotary bearing vibration dynamics.
- Provenance Tag: `SIMULATED`.

### B. CsvAdapter (`/src/engine/adapters/CsvAdapter.ts`)
- File drag-and-drop ingestion with intelligent column auto-suggestion (heuristics for vibration, temperature, electrical load, fuel flow, and timestamp).
- Data validation engine: detects missing values, time gaps (> 2h), and physical value sanity violations.
- Generates downloadable, reusable JSON mapping configs.
- Replays timeseries telemetry through the live Isolation Forest and RUL models with configurable playback speed (1x to 100x).
- Provenance Tag: `UPLOADED`.

### C. MqttAdapter (`/src/engine/adapters/MqttAdapter.ts`)
- Connects directly to an MQTT-over-WebSocket broker (`wss://` or `ws://`).
- Native browser WebSocket connectivity (no external backend dependency).
- Real-time JSON payload mapping to canonical `TelemetryReading` format.
- Provenance Tag: `REAL`.

---

## 3. Industrial Gateway Protocol Stubs

Due to browser sandboxing, raw TCP sockets (required by binary Modbus TCP and binary OPC-UA TCP) cannot be opened directly from client-side JavaScript. Instead, a lightweight edge gateway bridges these protocols to WebSocket:

### Modbus TCP / RTU Gateway Bridge
```bash
# Example edge gateway bridge (Python/Node):
pip install pymodbus websockets
python gateway/modbus_bridge.py --host 192.168.1.50 --port 502 --ws-port 9001
```

**Register Mapping Reference (Bharati Gen-02):**
- Register `40001` (Holding Register): Drive-End Vibration RMS (scale `0.01 mm/s`)
- Register `40002`: Bearing Surface Temperature (scale `0.1 °C`)
- Register `40003`: Alternator Active Power (scale `1.0 kW`)
- Register `40004`: Fuel Mass Flow Rate (scale `0.1 L/h`)

### OPC-UA Industrial Bridge
```bash
# Example edge OPC-UA to WebSocket bridge:
docker run -p 8884:8884 ghcr.io/dhruva-twin/opcua-ws-bridge \
  --endpoint opc.tcp://scada-controller:4840 \
  --security SignAndEncrypt
```

**Monitored NodeIDs:**
- `ns=2;s=Bharati.PowerComplex.Gen02.VibrationRMS`
- `ns=2;s=Bharati.PowerComplex.Gen02.BearingTemperature`
- `ns=2;s=Bharati.PowerComplex.Gen02.LoadKW`

---

## 4. Bandwidth Conservation via Deadband Delta Filtering

Satellite airtime in Antarctica (Inmarsat BGAN / GSAT-7A) is costly and bandwidth-limited (~64-128 kbps). Dhruva-Twin implements deadband delta filtering (`/engine/deltaFilter.ts`):
1. Telemetry is evaluated against deadband thresholds ($\Delta \text{Vib} > 0.04\text{ mm/s}$, $\Delta \text{Temp} > 0.4^\circ\text{C}$).
2. Stationary telemetry is suppressed until a forced heartbeat timer expires.
3. Transmitted readings are delta-batched, achieving **80% to 92% bandwidth savings** compared to raw JSON streams.
