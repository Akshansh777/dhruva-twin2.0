import React, { useState } from 'react';
import { useTelemetryStore } from '../engine/store';
import {
  X,
  FileSpreadsheet,
  Radio,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Download,
  Upload,
  Gauge,
  Layers,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ColumnMappingItem, CsvMappingConfig, DataQualityReport } from '../engine/adapters/types';

interface DataAdaptersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DataAdaptersModal: React.FC<DataAdaptersModalProps> = ({ isOpen, onClose }) => {
  const {
    activeAdapterType,
    selectAdapter,
    csvAdapter,
    mqttAdapter,
    startCalibration,
    calibration,
  } = useTelemetryStore();

  const [activeTab, setActiveTab] = useState<'csv' | 'mqtt' | 'industrial'>('csv');

  // CSV Tab State
  const [csvRawText, setCsvRawText] = useState<string>('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [mappingConfig, setMappingConfig] = useState<CsvMappingConfig | null>(null);
  const [qualityReport, setQualityReport] = useState<DataQualityReport | null>(null);
  const [replaySpeed, setReplaySpeed] = useState<number>(1);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);
  const [replayProgress, setReplayProgress] = useState<{ pct: number; current: number; total: number }>({
    pct: 0,
    current: 0,
    total: 0,
  });

  // MQTT Tab State
  const [mqttBrokerUrl, setMqttBrokerUrl] = useState<string>(mqttAdapter.getConfig().brokerUrl);
  const [mqttTopic, setMqttTopic] = useState<string>(mqttAdapter.getConfig().topic);
  const [mqttStatus, setMqttStatus] = useState(mqttAdapter.getStatus());

  if (!isOpen) return null;

  // Load sample CSV from /public/samples/sample_generator.csv
  const handleLoadSampleCsv = async () => {
    try {
      const res = await fetch('/samples/sample_generator.csv');
      const text = await res.text();
      setCsvRawText(text);
      const parsed = csvAdapter.parseCsvText(text);
      setHeaders(parsed.headers);
      setPreviewRows(parsed.rows.slice(0, 5));

      const suggested = csvAdapter.suggestMappings(parsed.headers);
      setMappingConfig(suggested);

      const report = csvAdapter.validateData(parsed, suggested);
      setQualityReport(report);
    } catch (err) {
      console.error('Failed to load sample CSV:', err);
    }
  };

  // Handle local CSV file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setCsvRawText(text);
        const parsed = csvAdapter.parseCsvText(text);
        setHeaders(parsed.headers);
        setPreviewRows(parsed.rows.slice(0, 5));

        const suggested = csvAdapter.suggestMappings(parsed.headers);
        setMappingConfig(suggested);

        const report = csvAdapter.validateData(parsed, suggested);
        setQualityReport(report);
      }
    };
    reader.readAsText(file);
  };

  // Download mapping as JSON
  const handleExportMapping = () => {
    if (!mappingConfig) return;
    const blob = new Blob([JSON.stringify(mappingConfig, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mapping_${mappingConfig.profileId || 'station'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Start or Pause CSV Replay
  const handleToggleReplay = () => {
    if (isReplaying) {
      csvAdapter.pauseReplay();
      setIsReplaying(false);
    } else {
      selectAdapter('CSV');
      csvAdapter.connect();
      setIsReplaying(true);
      csvAdapter.startReplay(replaySpeed, (pct, cur, tot) => {
        setReplayProgress({ pct, current: cur, total: tot });
        if (pct >= 100) {
          setIsReplaying(false);
        }
      });
    }
  };

  // Connect / Disconnect MQTT
  const handleToggleMqtt = async () => {
    if (mqttStatus.state === 'CONNECTED' || mqttStatus.state === 'CONNECTING') {
      await mqttAdapter.disconnect();
      setMqttStatus(mqttAdapter.getStatus());
    } else {
      mqttAdapter.setConfig({ brokerUrl: mqttBrokerUrl, topic: mqttTopic });
      selectAdapter('MQTT');
      await mqttAdapter.connect();
      setMqttStatus(mqttAdapter.getStatus());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-500/20">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Data Ingestion & Industrial Adapters
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 font-semibold">
                  Active: {activeAdapterType}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pluggable edge telemetry pipeline: CSV replay, real-time MQTT, and SCADA gateway bridges.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30">
          <button
            onClick={() => setActiveTab('csv')}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'csv'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV Upload & Replay</span>
          </button>

          <button
            onClick={() => setActiveTab('mqtt')}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'mqtt'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>MQTT over WebSocket</span>
          </button>

          <button
            onClick={() => setActiveTab('industrial')}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'industrial'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Modbus & OPC-UA Bridges</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ============================================================== */}
          {/* 1. CSV UPLOAD, MAPPING, VALIDATION & REPLAY TAB */}
          {/* ============================================================== */}
          {activeTab === 'csv' && (
            <div className="space-y-5">
              {/* Top Controls: Upload or Load Sample */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Load Historical or Field Dataset
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Drag-and-drop a CSV or load our verified degrading bearing benchmark.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleLoadSampleCsv}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 dark:text-sky-300 border border-sky-300 dark:border-sky-800 transition-colors shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load Sample Generator CSV
                  </button>

                  <label className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors shadow-sm">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload CSV File</span>
                    <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Data Quality Report (Validation) */}
              {qualityReport && (
                <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        Data Quality & Integrity Assessment
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {Math.round((qualityReport.validRows / qualityReport.totalRows) * 100)}% Quality Score
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Total Records</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                        {qualityReport.totalRows}
                      </span>
                    </div>
                    <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Valid Samples</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {qualityReport.validRows}
                      </span>
                    </div>
                    <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Missing / Gaps</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400 text-sm">
                        {qualityReport.missingValuesCount} / {qualityReport.timeGapsCount}
                      </span>
                    </div>
                    <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-900/40">
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Sample Interval</span>
                      <span className="font-bold text-sky-600 dark:text-sky-400 text-sm">
                        ~{qualityReport.sampleFrequencySeconds}s
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Column Mapping Section */}
              {mappingConfig && (
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        Auto-Suggested Telemetry Mappings
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Heuristic name matching automatically connected CSV headers to canonical assets.
                      </p>
                    </div>

                    <button
                      onClick={handleExportMapping}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                      title="Download mapping as reusable JSON profile"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export JSON Mapping</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {mappingConfig.mappings.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/60 dark:border-slate-800/60 text-xs font-mono"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold">
                            {m.sourceColumn}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {m.targetAssetId} : {m.targetMetric} ({m.targetUnit})
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-sans font-semibold">
                          Mapped
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Replay Controller & Learning Mode Calibration */}
              {mappingConfig && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleToggleReplay}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs text-white shadow-md transition-all ${
                        isReplaying
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {isReplaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isReplaying ? 'Pause Replay' : 'Stream through ML Twin'}</span>
                    </button>

                    {/* Speed Selector */}
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono">
                      {[1, 5, 20, 100].map((s) => (
                        <button
                          key={s}
                          onClick={() => setReplaySpeed(s)}
                          className={`px-2 py-1 rounded-lg transition-colors ${
                            replaySpeed === s
                              ? 'bg-sky-500 text-white font-bold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                          }`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>

                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Record: {replayProgress.current} / {replayProgress.total} ({replayProgress.pct}%)
                    </span>
                  </div>

                  {/* Auto-calibration trigger */}
                  <button
                    onClick={() => startCalibration(25)}
                    disabled={calibration.isCalibrating}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 transition-colors shadow-sm disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Auto-Calibrate Baseline</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. MQTT OVER WEBSOCKET LIVE STREAM TAB */}
          {/* ============================================================== */}
          {activeTab === 'mqtt' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Live Edge Telemetry Ingestion via MQTT-over-WebSocket
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Connects directly to your local or satellite edge MQTT broker using browser WebSockets. Tagged REAL.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1 font-mono text-[11px]">
                      Broker WebSocket URL (wss:// or ws://)
                    </label>
                    <input
                      type="text"
                      value={mqttBrokerUrl}
                      onChange={(e) => setMqttBrokerUrl(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1 font-mono text-[11px]">
                      Topic Pattern
                    </label>
                    <input
                      type="text"
                      value={mqttTopic}
                      onChange={(e) => setMqttTopic(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        mqttStatus.state === 'CONNECTED'
                          ? 'bg-emerald-500 animate-pulse'
                          : mqttStatus.state === 'CONNECTING'
                          ? 'bg-amber-500 animate-ping'
                          : 'bg-slate-400'
                      }`}
                    />
                    <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                      State: {mqttStatus.state}
                    </span>
                    {mqttStatus.errorMessage && (
                      <span className="text-[11px] text-rose-500 font-mono">
                        ({mqttStatus.errorMessage})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        mqttAdapter.simulatePacket({
                          vibration: 2.15,
                          temperature: 63.4,
                          load: 118.5,
                        });
                        setMqttStatus(mqttAdapter.getStatus());
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      Simulate Test Packet
                    </button>

                    <button
                      onClick={handleToggleMqtt}
                      className={`px-4 py-2 text-xs font-bold rounded-xl text-white transition-all shadow-md ${
                        mqttStatus.state === 'CONNECTED'
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : 'bg-sky-600 hover:bg-sky-700'
                      }`}
                    >
                      {mqttStatus.state === 'CONNECTED' ? 'Disconnect' : 'Connect Broker'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. INDUSTRIAL MODBUS & OPC-UA STUBS TAB */}
          {/* ============================================================== */}
          {activeTab === 'industrial' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Industrial PLC Protocol Gateway Architecture
                  </h3>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Browser security sandbox prevents raw TCP socket bindings (Modbus Port 502 / OPC-UA Port 4840).
                  In station deployments, a lightweight edge gateway daemon (Rust/Node) polls the PLC registers and publishes them to the local WebSocket broker.
                </p>

                <div className="p-3 bg-slate-900 rounded-xl text-slate-200 font-mono text-[11px] space-y-1">
                  <div className="text-emerald-400 font-bold"># Modbus TCP Register Map (Bharati Gen-02):</div>
                  <div>40001: Vibration RMS (Scale: 0.01 mm/s)</div>
                  <div>40002: Bearing Temperature (Scale: 0.1 °C)</div>
                  <div>40003: Electrical Load (Scale: 1.0 kW)</div>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  Full edge gateway deployment documentation authored at: <span className="font-bold text-sky-500">/docs/adapters.md</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
          <button
            onClick={() => {
              selectAdapter('SIMULATOR');
              onClose();
            }}
            className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium underline"
          >
            Revert to Physics Simulator
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs hover:opacity-90 transition-opacity"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
