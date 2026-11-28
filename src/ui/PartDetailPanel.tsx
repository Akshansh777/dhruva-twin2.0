import React from 'react';
import { EquipmentPartDef } from '../three/types';
import { EngineSimulationState } from '../engine/simulator';
import { ProvenanceBadge } from './ProvenanceBadge';
import { Quality } from '../engine/schema';
import {
  X,
  Activity,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  Clock,
  TrendingUp,
  Cpu,
  ChevronRight,
  Flame,
  FileText,
  AlertOctagon,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

interface PartDetailPanelProps {
  part: EquipmentPartDef;
  state: EngineSimulationState | null;
  onClose: () => void;
  onBackToPod: () => void;
  onOpenExplain?: (assetId: string) => void;
  onIsolateGen2?: () => void;
}

export const PartDetailPanel: React.FC<PartDetailPanelProps> = ({
  part,
  state,
  onClose,
  onBackToPod,
  onOpenExplain,
  onIsolateGen2,
}) => {
  // Extract live dynamic metric value from engine state
  const getLiveValue = (): { value: number; unit: string; quality: Quality } => {
    if (!state) return { value: parseFloat(part.nominalValue), unit: part.unit, quality: 'GOOD' };

    switch (part.metricKey) {
      case 'gen2Vib':
        return {
          value: state.gen2.vibrationMmS.value,
          unit: state.gen2.vibrationMmS.unit,
          quality: state.gen2.vibrationMmS.quality,
        };
      case 'gen2Temp':
        return {
          value: state.gen2.bearingTempC.value,
          unit: state.gen2.bearingTempC.unit,
          quality: state.gen2.bearingTempC.quality,
        };
      case 'gen2Load':
        return {
          value: state.gen2.loadKW.value,
          unit: state.gen2.loadKW.unit,
          quality: state.gen2.loadKW.quality,
        };
      case 'gen1Load':
        return {
          value: state.gen1.loadKW.value,
          unit: state.gen1.loadKW.unit,
          quality: state.gen1.loadKW.quality,
        };
      case 'hvacDemand':
        return {
          value: state.hvacDemandKW.value,
          unit: state.hvacDemandKW.unit,
          quality: state.hvacDemandKW.quality,
        };
      case 'habitatTemp':
        return {
          value: state.habitatTempC.value,
          unit: state.habitatTempC.unit,
          quality: state.habitatTempC.quality,
        };
      case 'o2Level':
        return {
          value: state.o2ConcentrationPct.value,
          unit: state.o2ConcentrationPct.unit,
          quality: state.o2ConcentrationPct.quality,
        };
      case 'waterLiters':
        return {
          value: state.waterReservesLiters.value,
          unit: state.waterReservesLiters.unit,
          quality: state.waterReservesLiters.quality,
        };
      case 'fuelLiters':
        return {
          value: state.fuelLevelLiters.value,
          unit: state.fuelLevelLiters.unit,
          quality: state.fuelLevelLiters.quality,
        };
      case 'fuelBurn':
        return {
          value: state.fuelBurnRateLh.value,
          unit: state.fuelBurnRateLh.unit,
          quality: state.fuelBurnRateLh.quality,
        };
      case 'totalDemand':
        return {
          value: state.totalDemandKW.value,
          unit: state.totalDemandKW.unit,
          quality: state.totalDemandKW.quality,
        };
      default:
        return { value: parseFloat(part.nominalValue), unit: part.unit, quality: 'GOOD' };
    }
  };

  const reading = getLiveValue();
  const nominalNum = parseFloat(part.nominalValue);
  const deviationPct = nominalNum !== 0 ? (((reading.value - nominalNum) / nominalNum) * 100) : 0;

  // Determine health score and status
  const isBearingFault = part.id === 'part-gen2-bearing' && (state?.gen2FaultActive || reading.value > 2.5);
  const isTripped = part.id === 'part-gen2-bearing' && state?.gen2.tripped;

  let healthScore = 98;
  let statusBadge: { text: string; bg: string; textCol: string } = {
    text: 'Nominal Operational',
    bg: 'bg-emerald-100 dark:bg-emerald-950/60',
    textCol: 'text-emerald-700 dark:text-emerald-400',
  };

  if (isTripped) {
    healthScore = 8;
    statusBadge = {
      text: 'TRIPPED OFFLINE (5.5 mm/s)',
      bg: 'bg-rose-100 dark:bg-rose-950/60',
      textCol: 'text-rose-700 dark:text-rose-400',
    };
  } else if (reading.quality === 'BAD' || (isBearingFault && reading.value >= 4.0)) {
    healthScore = 24;
    statusBadge = {
      text: 'CRITICAL DEGRADATION',
      bg: 'bg-rose-100 dark:bg-rose-950/60',
      textCol: 'text-rose-700 dark:text-rose-400',
    };
  } else if (reading.quality === 'DEGRADED' || isBearingFault) {
    healthScore = 58;
    statusBadge = {
      text: 'WARNING ELEVATED',
      bg: 'bg-amber-100 dark:bg-amber-950/60',
      textCol: 'text-amber-700 dark:text-amber-400',
    };
  }

  // Model A: Isolation forest score
  const anomalyScore = part.id === 'part-gen2-bearing'
    ? (state?.ml.isolationForest.gen2.rawScore ?? (isBearingFault ? 0.88 : 0.12))
    : 0.08;

  // Model B: Remaining Useful Life (RUL)
  const rulData = part.id === 'part-gen2-bearing' ? state?.ml.rul.gen2 : null;

  // 24-hour Sparkline Data Synthesis based on live value and trends
  const sparklineData = Array.from({ length: 24 }).map((_, i) => {
    const hour = i - 23;
    let val = reading.value;
    if (part.id === 'part-gen2-bearing') {
      if (isBearingFault) {
        // Exponential ramp up over the past hours
        const factor = Math.exp((i - 23) * 0.08);
        val = 1.8 + (reading.value - 1.8) * factor;
      } else {
        val = 1.8 + Math.sin(i * 0.7) * 0.08;
      }
    } else {
      val = reading.value * (1 + Math.sin(i * 0.5) * 0.03);
    }
    return {
      hour: `${hour}h`,
      value: parseFloat(Math.max(0, val).toFixed(2)),
    };
  });

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
      {/* 1. BREADCRUMB & HEADER */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
          <button
            onClick={onClose}
            className="hover:text-sky-600 dark:hover:text-sky-400 underline decoration-slate-300 transition-colors"
          >
            Station
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <button
            onClick={onBackToPod}
            className="hover:text-sky-600 dark:hover:text-sky-400 underline decoration-slate-300 transition-colors"
          >
            {part.parentPodId.toUpperCase()}
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-800 dark:text-slate-100">{part.name}</span>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Close Part Details"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2. PART TITLE & STATUS BADGES */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {part.category}
            </span>
            <ProvenanceBadge provenance="SIMULATED" quality={reading.quality} showQuality />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
            {part.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {part.description}
          </p>
        </div>

        <div className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusBadge.bg} ${statusBadge.textCol}`}>
          {statusBadge.text}
        </div>
      </div>

      {/* 3. LIVE TELEMETRY HERO & 24H SPARKLINES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
        <div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {part.nominalMetric} (Current Telemetry)
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {reading.value.toFixed(2)}
            </span>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 font-mono">
              {reading.unit}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-mono">Nominal: {part.nominalValue} {part.unit}</span>
            <span
              className={`font-semibold font-mono ${
                Math.abs(deviationPct) > 30
                  ? 'text-rose-600 dark:text-rose-400'
                  : Math.abs(deviationPct) > 10
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              ({deviationPct >= 0 ? '+' : ''}{deviationPct.toFixed(1)}%)
            </span>
          </div>
        </div>

        {/* Mini 24h Trend Chart */}
        <div className="h-20 w-full">
          <div className="text-[10px] font-mono text-slate-400 text-right mb-1">24h Simulation Trend</div>
          <ResponsiveContainer width="100%" height="80%">
            <AreaChart data={sparklineData}>
              <defs>
                <linearGradient id="partGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={isBearingFault ? '#ef4444' : '#0ea5e9'}
                    stopOpacity={0.4}
                  />
                  <stop
                    offset="95%"
                    stopColor={isBearingFault ? '#ef4444' : '#0ea5e9'}
                    stopOpacity={0.0}
                  />
                </linearGradient>
              </defs>
              <XAxis dataKey="hour" hide />
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: '#f8fafc',
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={isBearingFault ? '#ef4444' : '#0ea5e9'}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#partGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. HEALTH SCORE & MODEL A ANOMALY SCORE */}
      <div className="grid grid-cols-2 gap-3">
        {/* Health Score Gauge */}
        <div className="p-3 bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-500" />
              Health Score
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              {healthScore}%
            </span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                healthScore < 30 ? 'bg-rose-500' : healthScore < 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${healthScore}%` }}
            />
          </div>
        </div>

        {/* Model A: Isolation Forest Anomaly Score */}
        <div className="p-3 bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-500" />
              Anomaly Score
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              {anomalyScore.toFixed(3)}
            </span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                anomalyScore > 0.65 ? 'bg-rose-500' : anomalyScore > 0.5 ? 'bg-amber-500' : 'bg-sky-500'
              }`}
              style={{ width: `${Math.min(100, anomalyScore * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 5. MODEL B: REMAINING USEFUL LIFE (RUL) & FAILURE RISK (IF APPLICABLE) */}
      {rulData && rulData.estimatedRulDays !== null && (
        <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span className="text-xs font-bold text-rose-900 dark:text-rose-200">
                Model B: Remaining Useful Life (RUL)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-rose-700 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/60 px-2 py-0.5 rounded">
              {rulData.estimatedRulDays.toFixed(1)} Days to Trip
            </span>
          </div>
          {rulData.confidenceInterval80 && (
            <div className="text-xs text-rose-800 dark:text-rose-300 font-mono flex items-center justify-between">
              <span>80% Bootstrap CI:</span>
              <span>
                [{rulData.confidenceInterval80.p10Days?.toFixed(1) ?? '—'}d – {rulData.confidenceInterval80.p90Days?.toFixed(1) ?? '—'}d]
              </span>
            </div>
          )}
          <div className="text-xs text-rose-800 dark:text-rose-300 font-mono flex items-center justify-between mt-1">
            <span>7-Day Weibull Failure Risk:</span>
            <span className="font-bold">{rulData.failureProbability7DaysPct.toFixed(0)}%</span>
          </div>
        </div>
      )}

      {/* 6. PLAYBOOK MAINTENANCE PROCEDURE & SAFETY CHECKS */}
      <div className="space-y-2">
        <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200 mb-1">
            <AlertOctagon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Polar Safety Procedure
          </div>
          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            {part.safetyCheck}
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
            <Wrench className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            Standard Maintenance Playbook
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {part.maintenanceStep}
          </p>
        </div>
      </div>

      {/* 7. QUICK ACTION BUTTONS */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        {part.id === 'part-gen2-bearing' && onOpenExplain && (
          <button
            onClick={() => onOpenExplain('gen-02')}
            className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Explain Root Cause
          </button>
        )}

        {part.id === 'part-gen2-bearing' && !state?.gen2.isIsolated && onIsolateGen2 && (
          <button
            onClick={onIsolateGen2}
            className="py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Isolate Unit
          </button>
        )}

        <button
          onClick={onBackToPod}
          className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          Back to Pod
        </button>
      </div>
    </div>
  );
};
