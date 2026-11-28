import React from 'react';
import { EngineSimulationState } from '../engine/simulator';
import { ProvenanceBadge } from './ProvenanceBadge';
import {
  Thermometer,
  Wind,
  Eye,
  Gauge,
  Activity,
  Flame,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Zap,
  TrendingUp,
  Sliders,
  CheckCircle2,
  Cpu,
  FileText,
} from 'lucide-react';

interface LeftConsolePanelProps {
  state: EngineSimulationState | null;
  onInjectGen2Fault: () => void;
  onIsolateGen2: () => void;
  onOpenModelInfo?: () => void;
  onExplainRootCause?: (assetId: string) => void;
}

export const LeftConsolePanel: React.FC<LeftConsolePanelProps> = ({
  state,
  onInjectGen2Fault,
  onIsolateGen2,
  onOpenModelInfo,
  onExplainRootCause,
}) => {
  if (!state) {
    return (
      <div className="p-4 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-400">
        Initializing edge telemetry stream...
      </div>
    );
  }

  const { weather, gen1, gen2, ml } = state;
  const gen2Assessment = ml?.isolationForest?.gen2;
  const gen2Rul = ml?.rul?.gen2;

  const severityColor = () => {
    switch (gen2Assessment?.severity) {
      case 'CRITICAL':
        return 'bg-rose-500 text-white';
      case 'WARNING':
        return 'bg-amber-500 text-slate-950 font-bold';
      case 'WATCH':
        return 'bg-blue-500 text-white';
      default:
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30';
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 1. REAL POLAR WEATHER STATION (LIVE OPEN-METEO API) */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Live Weather Telemetry
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                weather.windSpeed.value > 80
                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/30 animate-pulse'
                  : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
              }`}
            >
              {weather.windCategory.toUpperCase()}
            </span>
            <ProvenanceBadge
              provenance={weather.ambientTemp.provenance}
              quality={weather.ambientTemp.quality}
              showQuality
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {/* Ambient Temperature */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1.5 text-[11px]">
                <Thermometer className="w-3.5 h-3.5 text-blue-500" />
                <span>Ambient Temp</span>
              </span>
              <ProvenanceBadge provenance={weather.ambientTemp.provenance} size="xs" />
            </div>
            <div className="text-lg font-black font-mono text-slate-800 dark:text-slate-100">
              {weather.ambientTemp.value.toFixed(1)} {weather.ambientTemp.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Source: Open-Meteo 2m Sensor
            </div>
          </div>

          {/* Wind Velocity */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1.5 text-[11px]">
                <Wind className="w-3.5 h-3.5 text-cyan-500" />
                <span>Wind Speed</span>
              </span>
              <ProvenanceBadge provenance={weather.windSpeed.provenance} size="xs" />
            </div>
            <div className="text-lg font-black font-mono text-slate-800 dark:text-slate-100">
              {weather.windSpeed.value.toFixed(1)} {weather.windSpeed.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Gusts: {weather.windGusts.value.toFixed(1)} km/h
            </div>
          </div>

          {/* Visibility */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1.5 text-[11px]">
                <Eye className="w-3.5 h-3.5 text-amber-500" />
                <span>Visibility</span>
              </span>
              <ProvenanceBadge provenance={weather.visibilityKm.provenance} size="xs" />
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
              {weather.visibilityKm.value.toFixed(1)} {weather.visibilityKm.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Humidity: {weather.relativeHumidity.value}%
            </div>
          </div>

          {/* Surface Pressure */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1.5 text-[11px]">
                <Gauge className="w-3.5 h-3.5 text-indigo-500" />
                <span>Baro Pressure</span>
              </span>
              <ProvenanceBadge provenance={weather.pressureKPa.provenance} size="xs" />
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
              {weather.pressureKPa.value.toFixed(1)} {weather.pressureKPa.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Surface Elevation Ref
            </div>
          </div>
        </div>

        {/* 24-Hour Forecast mini strip */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-[10px] text-slate-400 uppercase font-mono mb-1.5">
            <span>Forecast Trend (Next 6 Hours)</span>
            <span>Open-Meteo Real API</span>
          </div>
          <div className="grid grid-cols-6 gap-1 text-center font-mono">
            {weather.hourlyForecast7Day.slice(0, 6).map((fc, idx) => (
              <div
                key={idx}
                className="bg-slate-100/70 dark:bg-slate-800/40 p-1 rounded-lg border border-slate-200/50 dark:border-slate-700/50"
              >
                <div className="text-[9px] text-slate-400">{fc.time}</div>
                <div className="text-[10px] font-bold text-slate-700 dark:text-slate-200">{fc.temp}°C</div>
                <div className="text-[8px] text-cyan-600 dark:text-cyan-400">{fc.windSpeed}k</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. PREDICTIVE AI ENGINE: ISOLATION FOREST & RUL MODELS */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Predictive AI Diagnostics (Gen-02)
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <ProvenanceBadge provenance="SIMULATED" size="xs" />
            {onOpenModelInfo && (
              <button
                onClick={onOpenModelInfo}
                className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 ml-1"
              >
                Model Info
              </button>
            )}
          </div>
        </div>

        {/* Isolation Forest Anomaly Section */}
        <div className="space-y-3">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Isolation Forest Anomaly Score:
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono ${severityColor()}`}>
                {gen2Assessment?.severity || 'NORMAL'}
              </span>
            </div>

            {/* Score Bar */}
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mb-1.5">
              <div
                className={`h-full transition-all duration-300 ${
                  (gen2Assessment?.rawScore || 0) >= 0.75
                    ? 'bg-rose-500'
                    : (gen2Assessment?.rawScore || 0) >= 0.6
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, (gen2Assessment?.rawScore || 0) * 100)}%` }}
              />
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 dark:text-slate-400">
              <span>Score: <strong>{gen2Assessment?.rawScore.toFixed(3) || '0.000'}</strong></span>
              <span>Filter: {gen2Assessment?.consecutiveAlertTicks || 0}/3 ticks persistent</span>
            </div>

            {/* Ranked Feature Contributions */}
            <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50">
              <div className="text-[10px] text-slate-400 uppercase font-sans font-semibold mb-1">
                Top Root-Cause Contributors (Z-Score Deviation):
              </div>
              <div className="space-y-1">
                {(gen2Assessment?.contributions || []).slice(0, 2).map((item, i) => (
                  <div key={i} className="flex justify-between items-center text-[11px] font-mono">
                    <span className="text-slate-600 dark:text-slate-300 font-sans">{item.featureName}:</span>
                    <span
                      className={`font-bold ${
                        Math.abs(item.zScore) >= 2.5
                          ? 'text-rose-500'
                          : Math.abs(item.zScore) >= 1.5
                          ? 'text-amber-500'
                          : 'text-slate-500'
                      }`}
                    >
                      z={item.zScore > 0 ? '+' : ''}{item.zScore} ({item.relativeImportancePct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RUL & Weibull Extrapolator Section */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                RUL Extrapolator (Trip: 5.5 mm/s):
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Bootstrap N=100
              </span>
            </div>

            {gen2Rul?.hasDegradation && gen2Rul.estimatedRulDays !== null ? (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Projected RUL:</span>
                    <div className="text-xl font-black font-mono text-rose-500">
                      {gen2Rul.estimatedRulDays} Days
                    </div>
                  </div>
                  {gen2Rul.confidenceInterval80 && (
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400">80% Bootstrap CI:</span>
                      <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                        [{gen2Rul.confidenceInterval80.p10Days}d – {gen2Rul.confidenceInterval80.p90Days}d]
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-700/50 text-[11px] font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans">7-Day Failure Risk:</span>
                    <div className="font-bold text-amber-500">
                      {gen2Rul.failureProbability7DaysPct}%
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans">Fit Goodness:</span>
                    <div className="font-bold text-slate-700 dark:text-slate-300">
                      R² = {gen2Rul.rSquared}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  ✓ no degradation detected
                </span>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Vibration baseline healthy. 7-day failure hazard nominal ({gen2Rul?.failureProbability7DaysPct ?? 1.2}%).
                </p>
              </div>
            )}

            {/* Explain Root Cause Button */}
            {onExplainRootCause && (
              <button
                onClick={() => onExplainRootCause('gen-02')}
                className="w-full mt-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-1.5 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Explain Root Cause</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. GENERATOR FLEET HARDWARE CARD */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Rotary Generator Fleet
            </h3>
          </div>
          <ProvenanceBadge provenance={gen1.vibrationMmS.provenance} />
        </div>

        {/* Gen-01 (Primary Cogen) */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
              {gen1.name}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 uppercase font-mono">
              {gen1.status}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Active Load</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">
                {gen1.loadKW.value.toFixed(1)} kW
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Vibration RMS</div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400">
                {gen1.vibrationMmS.value.toFixed(2)} mm/s
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Bearing Temp</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">
                {gen1.bearingTempC.value.toFixed(1)} °C
              </div>
            </div>
          </div>
        </div>

        {/* Gen-02 (Auxiliary Cogen - Dynamic Fault Target) */}
        <div
          className={`p-3 rounded-xl border transition-all ${
            gen2.status === 'tripped'
              ? 'bg-rose-500/10 border-rose-500/50 shadow-rose-500/10'
              : gen2.status === 'critical'
              ? 'bg-rose-500/5 border-rose-500/40'
              : gen2.status === 'warning'
              ? 'bg-amber-500/5 border-amber-500/40'
              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div>
              <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                {gen2.name}
              </span>
              <div className="text-[10px] text-slate-400">
                Drive-End Roller Bearing #B-42
              </div>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono ${
                gen2.status === 'tripped'
                  ? 'bg-rose-500 text-white animate-pulse'
                  : gen2.status === 'critical'
                  ? 'bg-rose-500/20 text-rose-500 border border-rose-500/30'
                  : gen2.status === 'warning'
                  ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                  : gen2.status === 'isolated'
                  ? 'bg-slate-500/20 text-slate-400'
                  : 'bg-emerald-500/10 text-emerald-500'
              }`}
            >
              {gen2.status}
            </span>
          </div>

          {gen2.tripMessage && (
            <div className="mb-2 p-2 bg-rose-500/20 border border-rose-500/40 rounded-lg text-[10px] text-rose-600 dark:text-rose-300 font-medium">
              {gen2.tripMessage}
            </div>
          )}

          {/* Vibration Gauge Bar vs 5.5 mm/s trip limit */}
          <div className="mb-2">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Vibration RMS:
              </span>
              <span
                className={`font-mono font-bold ${
                  gen2.vibrationMmS.value >= 5.5
                    ? 'text-rose-500'
                    : gen2.vibrationMmS.value >= 3.5
                    ? 'text-amber-500'
                    : 'text-emerald-500'
                }`}
              >
                {gen2.vibrationMmS.value.toFixed(2)} mm/s
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  gen2.vibrationMmS.value >= 5.5
                    ? 'bg-rose-600'
                    : gen2.vibrationMmS.value >= 3.5
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, (gen2.vibrationMmS.value / 6.0) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-slate-400 mt-0.5 font-mono">
              <span>Nominal: 1.8 mm/s</span>
              <span>Warn: 3.5 mm/s</span>
              <span>Trip: 5.5 mm/s</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-xs pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Active Load</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">
                {gen2.loadKW.value.toFixed(1)} kW
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Bearing Temp</div>
              <div
                className={`font-bold ${
                  gen2.bearingTempC.value >= 85
                    ? 'text-rose-500'
                    : gen2.bearingTempC.value >= 75
                    ? 'text-amber-500'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {gen2.bearingTempC.value.toFixed(1)} °C
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Hours</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">
                {gen2.operatingHours.value} hrs
              </div>
            </div>
          </div>

          {/* Fault actions */}
          <div className="mt-2.5 flex gap-2">
            {!gen2.isIsolated && !gen2.tripped && (
              <button
                onClick={onInjectGen2Fault}
                className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-semibold py-1.5 px-2 rounded-lg transition text-center"
              >
                Trigger Bearing Fault
              </button>
            )}
            {!gen2.isIsolated && (
              <button
                onClick={onIsolateGen2}
                className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold py-1.5 px-3 rounded-lg transition"
              >
                Isolate
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
