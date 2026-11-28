import React, { useState } from 'react';
import { EngineSimulationState } from '../engine/simulator';
import {
  X,
  Clock,
  Filter,
  Play,
  RotateCcw,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Calendar,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { ProvenanceBadge } from './ProvenanceBadge';

export interface TimelineEventItem {
  id: string;
  timeOffsetHours: number; // Negative = past, 0 = now, Positive = future predicted
  timeDisplay: string;
  assetId: string;
  assetName: string;
  category: 'BASELINE' | 'ANOMALY' | 'THRESHOLD' | 'MODEL_ALERT' | 'SCENARIO' | 'PREDICTION';
  severity: 'info' | 'warning' | 'critical' | 'prediction';
  title: string;
  description: string;
  metricDelta?: string;
}

interface TimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: EngineSimulationState | null;
  onScrubTime?: (offsetHours: number) => void;
}

export const TimelineModal: React.FC<TimelineModalProps> = ({
  isOpen,
  onClose,
  state,
  onScrubTime,
}) => {
  const [selectedAsset, setSelectedAsset] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [scrubberHour, setScrubberHour] = useState<number>(0);
  const [zoomLevel, setZoomLevel] = useState<'48h' | '24h' | '7d'>('48h');

  if (!isOpen || !state) return null;

  const rul = state.ml.rul.gen2;
  const daysToResupply = state.ml.fuelForecast.daysToResupply;

  // Synthesize rich mission timeline events based on actual live state
  const baseTimelineEvents: TimelineEventItem[] = [
    {
      id: 't-01',
      timeOffsetHours: -36,
      timeDisplay: 'T-36h (Past)',
      assetId: 'all',
      assetName: 'Station Microgrid',
      category: 'BASELINE',
      severity: 'info',
      title: 'Nominal Polar Baseline Certified',
      description: 'Dual Volvo/Kirloskar 180 kW gensets operating symmetrically. Vibration 1.8 mm/s, bearing temperature 58°C.',
      metricDelta: 'All 134 stilt modules nominal',
    },
    {
      id: 't-02',
      timeOffsetHours: -24,
      timeDisplay: 'T-24h (Past)',
      assetId: 'weather-station',
      assetName: 'Polar Weather Station',
      category: 'SCENARIO',
      severity: 'info',
      title: 'Open-Meteo Meteorological Sync Cycle',
      description: `Ambient chill: ${state.weather.ambientTemp.value}°C, Wind velocity: ${state.weather.windSpeed.value} km/h.`,
    },
    {
      id: 't-03',
      timeOffsetHours: -12,
      timeDisplay: 'T-12h (Past)',
      assetId: 'gen-02',
      assetName: 'Auxiliary Cogen Gen-02',
      category: 'ANOMALY',
      severity: 'warning',
      title: 'Incipient Bearing Micro-Friction Onset',
      description: 'Isolation Forest flagged harmonic excitation on roller bearing race #B-42.',
      metricDelta: 'Vib: 2.4 mm/s (+33%)',
    },
    {
      id: 't-04',
      timeOffsetHours: -4,
      timeDisplay: 'T-4h (Past)',
      assetId: 'gen-02',
      assetName: 'Auxiliary Cogen Gen-02',
      category: 'THRESHOLD',
      severity: 'warning',
      title: 'Warning Threshold Crossed (3.5 mm/s)',
      description: 'Drive-end RMS crossed ISO 10816 Class II advisory threshold. Temporal persistence verified.',
      metricDelta: 'Vib: 3.65 mm/s | Temp: 74.2°C',
    },
    {
      id: 't-05',
      timeOffsetHours: 0,
      timeDisplay: 'T-0 (Live Baseline)',
      assetId: 'gen-02',
      assetName: 'Auxiliary Cogen Gen-02',
      category: 'MODEL_ALERT',
      severity: state.gen2.tripped ? 'critical' : state.gen2.vibrationMmS.value >= 3.5 ? 'warning' : 'info',
      title: state.gen2.tripped
        ? 'Hard Trip Breaker Opened (5.5 mm/s)'
        : `Live Telemetry State (${state.gen2.vibrationMmS.value.toFixed(2)} mm/s)`,
      description: state.gen2.tripped
        ? 'Gen-02 automatic breaker trip engaged. Gen-01 carrying full station demand.'
        : `Isolation Forest Score: ${state.ml.isolationForest.gen2.rawScore.toFixed(3)} • Severity: ${state.ml.isolationForest.gen2.severity}`,
      metricDelta: `Current load: ${state.gen2.loadKW.value} kW`,
    },
    // PREDICTED FUTURE EVENTS
    {
      id: 't-06',
      timeOffsetHours: rul.hasDegradation && rul.estimatedRulDays
        ? Math.round(rul.estimatedRulDays * 24)
        : 225,
      timeDisplay: rul.hasDegradation && rul.estimatedRulDays
        ? `T+${Math.round(rul.estimatedRulDays * 24)}h (Day +${rul.estimatedRulDays}d)`
        : 'T+9.4 Days (Projected)',
      assetId: 'gen-02',
      assetName: 'Auxiliary Cogen Gen-02',
      category: 'PREDICTION',
      severity: 'prediction',
      title: 'PREDICTED: Bearing Catastrophic Trip Window',
      description: rul.hasDegradation && rul.confidenceInterval80
        ? `Model B projects vibration will intersect 5.5 mm/s trip limit at Day +${rul.estimatedRulDays} [80% CI: ${rul.confidenceInterval80.p10Days}d – ${rul.confidenceInterval80.p90Days}d].`
        : 'Predictive health model estimates bearing seizure at Day +9.4 ± 1.4d under continuous load.',
      metricDelta: 'Vib: 5.5 mm/s (Breaker Trip)',
    },
    {
      id: 't-07',
      timeOffsetHours: daysToResupply * 24,
      timeDisplay: `T+${daysToResupply * 24}h (Day +${daysToResupply}d)`,
      assetId: 'fuel-tank',
      assetName: 'Polar Fuel Storage',
      category: 'PREDICTION',
      severity: state.ml.fuelForecast.hasLogisticsRisk ? 'critical' : 'info',
      title: 'Scheduled Antarctic Resupply Vessel Rendezvous',
      description: `Target ship arrival in ${daysToResupply} days. Projected fuel remaining: ${(
        state.fuelLevelLiters.value -
        state.ml.fuelForecast.projected7DayBurnLiters * (daysToResupply / 7)
      ).toFixed(0)} L.`,
      metricDelta: state.ml.fuelForecast.hasLogisticsRisk ? 'Safety Buffer Breached' : 'Logistics Buffer Safe',
    },
  ];

  // Filter events
  const filteredEvents = baseTimelineEvents.filter((evt) => {
    const matchesAsset = selectedAsset === 'all' || evt.assetId === selectedAsset;
    const matchesSeverity = selectedSeverity === 'all' || evt.severity === selectedSeverity;
    return matchesAsset && matchesSeverity;
  });

  const handleScrubberChange = (val: number) => {
    setScrubberHour(val);
    if (onScrubTime) onScrubTime(val);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Mission Timeline & Time-Travel Replay</h2>
                <ProvenanceBadge provenance="SIMULATED" size="xs" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Explore historical baseline events, anomaly onset, and extrapolations across T±48 hours
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Time-Travel Replay Scrubber Bar */}
        <div className="p-4 bg-slate-100/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-500 dark:text-slate-400">Past (-48h)</span>
            <div className="flex items-center gap-2">
              <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">
                Offset: {scrubberHour >= 0 ? `+${scrubberHour}h` : `${scrubberHour}h`}
              </span>
              <span className="text-[10px] text-slate-400">
                {scrubberHour === 0 ? '(Live Baseline)' : scrubberHour < 0 ? '(Historical Replay)' : '(Future Extrapolation)'}
              </span>
            </div>
            <span className="text-slate-500 dark:text-slate-400">Future (+48h)</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleScrubberChange(0)}
              className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition"
              title="Reset to Live Baseline (T-0)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min="-48"
              max="48"
              step="1"
              value={scrubberHour}
              onChange={(e) => handleScrubberChange(parseInt(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          {/* Scrubbed state summary snapshot */}
          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
            <div>
              <span className="text-slate-400 font-sans">Gen-02 Scrubbed Vib: </span>
              <strong>
                {scrubberHour <= 0
                  ? (1.8 + Math.max(0, (scrubberHour + 24) * 0.05)).toFixed(2)
                  : (state.gen2.vibrationMmS.value * Math.exp(0.04 * scrubberHour)).toFixed(2)}{' '}
                mm/s
              </strong>
            </div>
            <div>
              <span className="text-slate-400 font-sans">Projected Fuel: </span>
              <strong>
                {Math.round(
                  Math.max(
                    0,
                    state.fuelLevelLiters.value - (state.fuelBurnRateLh.value * scrubberHour)
                  )
                )}{' '}
                L
              </strong>
            </div>
            <div>
              <span className="text-slate-400 font-sans">State: </span>
              <span
                className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                  scrubberHour > 18
                    ? 'bg-rose-500 text-white'
                    : scrubberHour > 6
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-emerald-500/10 text-emerald-500'
                }`}
              >
                {scrubberHour > 18 ? 'CRITICAL / TRIPPED' : scrubberHour > 6 ? 'WARNING' : 'NOMINAL'}
              </span>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 text-xs">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500 font-medium">Filter Asset:</span>
            <select
              value={selectedAsset}
              onChange={(e) => setSelectedAsset(e.target.value)}
              className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs outline-none"
            >
              <option value="all">All Assets</option>
              <option value="gen-02">Gen-02 Auxiliary Cogen</option>
              <option value="weather-station">Weather Station</option>
              <option value="fuel-tank">Fuel Storage Reserves</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Severity:</span>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs outline-none"
            >
              <option value="all">All Severities</option>
              <option value="info">Info / Baseline</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
              <option value="prediction">Predicted Future Events</option>
            </select>
          </div>
        </div>

        {/* Timeline Events Feed */}
        <div className="p-5 overflow-y-auto flex-1 space-y-3 text-xs">
          {filteredEvents.map((evt) => {
            const isFuture = evt.category === 'PREDICTION' || evt.timeOffsetHours > 0;
            const isNow = evt.timeOffsetHours === 0;

            return (
              <div
                key={evt.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isNow
                    ? 'bg-blue-500/10 border-blue-500/40 shadow-sm'
                    : isFuture
                    ? 'bg-purple-500/5 dark:bg-purple-500/10 border-purple-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5 font-mono">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isFuture
                          ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30'
                          : isNow
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {evt.timeDisplay}
                    </span>
                    <span className="text-slate-500 font-semibold">{evt.assetName}</span>
                  </div>

                  <span
                    className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      evt.severity === 'critical'
                        ? 'bg-rose-500 text-white'
                        : evt.severity === 'warning'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : evt.severity === 'prediction'
                        ? 'bg-purple-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {evt.category}
                  </span>
                </div>

                <div className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-1">{evt.title}</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed text-[11px]">{evt.description}</p>

                {evt.metricDelta && (
                  <div className="mt-2 text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-slate-900/60 p-1.5 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
                    Delta / Condition: <strong className="text-slate-700 dark:text-slate-200">{evt.metricDelta}</strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
