import React from 'react';
import { EngineSimulationState } from '../engine/simulator';
import { ProvenanceBadge } from './ProvenanceBadge';
import {
  Heart,
  Droplets,
  Flame,
  Zap,
  Radio,
  Package,
  Layers,
  Thermometer,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Activity,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';

interface RightConsolePanelProps {
  state: EngineSimulationState | null;
  daysToResupply?: number;
  onSetDaysToResupply?: (days: number) => void;
  onOpenModelInfo?: () => void;
}

export const RightConsolePanel: React.FC<RightConsolePanelProps> = ({
  state,
  daysToResupply = 21,
  onSetDaysToResupply,
  onOpenModelInfo,
}) => {
  if (!state) {
    return (
      <div className="p-4 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-400">
        Syncing subsystem telemetry...
      </div>
    );
  }

  const {
    habitatTempC,
    o2ConcentrationPct,
    cabinPressureKPa,
    waterReservesLiters,
    waterAutonomyDays,
    fuelLevelLiters,
    fuelBurnRateLh,
    fuelAutonomyDays,
    totalDemandKW,
    hvacDemandKW,
    baseLoadKW,
    labLoadKW,
    uplinkSnrDb,
    uplinkRateKbps,
    packetLossPct,
    ml,
  } = state;

  const fuelForecast = ml?.fuelForecast;

  return (
    <div className="flex flex-col gap-3">
      {/* 1. LIFE SUPPORT & HABITABILITY */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-emerald-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Life Support & Habitability
            </h3>
          </div>
          <ProvenanceBadge provenance={habitatTempC.provenance} />
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {/* Habitat Temperature */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-[11px] flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-rose-500" />
                <span>Habitat Thermal</span>
              </span>
              <ProvenanceBadge provenance={habitatTempC.provenance} size="xs" />
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
              {habitatTempC.value.toFixed(1)} {habitatTempC.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Target Envelope: 20-22°C
            </div>
          </div>

          {/* O2 Concentration */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-[11px] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Cabin Oxygen</span>
              </span>
              <ProvenanceBadge provenance={o2ConcentrationPct.provenance} size="xs" />
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
              {o2ConcentrationPct.value.toFixed(1)} {o2ConcentrationPct.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Normal Air Mix (20.9%)
            </div>
          </div>

          {/* Potable Water Reserves */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-[11px] flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-cyan-500" />
                <span>Water Reserves</span>
              </span>
              <ProvenanceBadge provenance={waterReservesLiters.provenance} size="xs" />
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
              {waterReservesLiters.value.toLocaleString()} {waterReservesLiters.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Autonomy: {waterAutonomyDays.value.toFixed(1)} Days
            </div>
          </div>

          {/* Cabin Pressure */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-[11px] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-indigo-500" />
                <span>Cabin Pressure</span>
              </span>
              <ProvenanceBadge provenance={cabinPressureKPa.provenance} size="xs" />
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
              {cabinPressureKPa.value.toFixed(1)} {cabinPressureKPa.unit}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Enclosure Nominal
            </div>
          </div>
        </div>
      </div>

      {/* 2. MODEL C: FUEL LOGISTICS & AUTONOMY-VS-RESUPPLY FORECAST */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Fuel Autonomy vs Resupply Model
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <ProvenanceBadge provenance="SIMULATED" size="xs" />
            {onOpenModelInfo && (
              <button
                onClick={onOpenModelInfo}
                className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline ml-1"
              >
                Model Info
              </button>
            )}
          </div>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 space-y-3">
          {/* Autonomy vs Resupply Gauge & Alert */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Logistics Margin Assessment:
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                  fuelForecast?.riskLevel === 'CRITICAL'
                    ? 'bg-rose-500 text-white animate-pulse'
                    : fuelForecast?.riskLevel === 'WATCH'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {fuelForecast?.riskLevel === 'CRITICAL'
                  ? 'CRITICAL DEFICIT'
                  : fuelForecast?.riskLevel === 'WATCH'
                  ? 'SAFETY BUFFER RISK'
                  : 'BUFFER SECURE'}
              </span>
            </div>

            {/* Visual Margin Bar */}
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden my-1.5">
              <div
                className={`h-full transition-all duration-500 ${
                  fuelForecast?.riskLevel === 'CRITICAL'
                    ? 'bg-rose-600'
                    : fuelForecast?.riskLevel === 'WATCH'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    ((fuelForecast?.autonomyDaysEstimate || 28) / ((daysToResupply || 21) + 14)) * 100
                  )}%`,
                }}
              />
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 dark:text-slate-400">
              <span>
                Autonomy: <strong>{fuelForecast?.autonomyDaysEstimate.toFixed(1)} Days</strong> (Range: {fuelForecast?.autonomyDaysRange.minDays}d - {fuelForecast?.autonomyDaysRange.maxDays}d)
              </span>
              <span>
                Target: {fuelForecast?.requiredAutonomyDays}d ({daysToResupply}d + 7d buffer)
              </span>
            </div>
          </div>

          {/* Configurable Days to Resupply Stepper */}
          <div className="p-2.5 bg-white/80 dark:bg-slate-900/60 rounded-lg border border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              <span>Days to Ship Resupply:</span>
            </span>
            <div className="flex items-center gap-1.5 font-mono">
              <button
                onClick={() => onSetDaysToResupply && onSetDaysToResupply(Math.max(5, daysToResupply - 2))}
                className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-xs"
                title="Decrease resupply arrival time"
              >
                -
              </button>
              <span className="font-bold px-1.5 text-sm text-slate-800 dark:text-slate-100">
                {daysToResupply} Days
              </span>
              <button
                onClick={() => onSetDaysToResupply && onSetDaysToResupply(daysToResupply + 2)}
                className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-xs"
                title="Simulate ship arrival delay"
              >
                +
              </button>
            </div>
          </div>

          {/* Fuel Reserves Statistics Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="bg-white/70 dark:bg-slate-900/60 p-2 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
              <div className="text-[10px] text-slate-400 font-sans">Storage Volume</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">
                {fuelLevelLiters.value.toLocaleString()} L
              </div>
            </div>
            <div className="bg-white/70 dark:bg-slate-900/60 p-2 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
              <div className="text-[10px] text-slate-400 font-sans">7-Day Projected Burn</div>
              <div className="font-bold text-amber-600 dark:text-amber-400">
                {fuelForecast?.projected7DayBurnLiters.toLocaleString()} L
              </div>
            </div>
          </div>

          {/* 7-Day Daily Fuel Projection Strip */}
          <div className="pt-2 border-t border-slate-200/50 dark:border-slate-700/50">
            <div className="text-[10px] font-sans text-slate-400 uppercase font-semibold mb-1">
              7-Day Weather-Integrated Fuel Burn (L/day):
            </div>
            <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px]">
              {(fuelForecast?.dailyForecasts || []).slice(0, 7).map((df, i) => (
                <div
                  key={i}
                  className="bg-white/60 dark:bg-slate-900/40 p-1 rounded border border-slate-200/40 dark:border-slate-700/40"
                >
                  <div className="text-slate-400">D+{df.dayIndex}</div>
                  <div className="font-bold text-slate-700 dark:text-slate-200 mt-0.5">
                    {Math.round(df.fuelBurnLiters)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. MICROGRID POWER DISPATCH BREAKDOWN */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Microgrid Power Demand
            </h3>
          </div>
          <ProvenanceBadge provenance={totalDemandKW.provenance} />
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-2 rounded-xl border border-slate-100 dark:border-slate-800 font-mono">
            <span className="text-slate-600 dark:text-slate-300 font-sans">Total Power Demand:</span>
            <strong className="text-blue-600 dark:text-blue-400">
              {totalDemandKW.value.toFixed(1)} {totalDemandKW.unit}
            </strong>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
            <div className="bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
              <div className="text-[9px] text-slate-400 font-sans">HVAC Heating</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                {hvacDemandKW.value.toFixed(1)} kW
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
              <div className="text-[9px] text-slate-400 font-sans">Base Electrical</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                {baseLoadKW.value.toFixed(1)} kW
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
              <div className="text-[9px] text-slate-400 font-sans">Science Labs</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                {labLoadKW.value.toFixed(1)} kW
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. HISTORICAL TRENDS (LAST 100 TICKS RECHARTS) */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <TrendingUp className="w-4 h-4 text-rose-500" />
            <span>Historical Trends (Last 100 Ticks)</span>
          </div>
          <ProvenanceBadge provenance="SIMULATED" size="xs" />
        </div>

        <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-2">
          <span>Vibration (mm/s) & Bearing Temp (°C)</span>
          <span className="text-rose-500 font-bold">Trip: 5.5 mm/s</span>
        </div>

        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={state.tickHistory || []}
              margin={{ top: 5, right: 5, left: -25, bottom: 0 }}
            >
              <XAxis dataKey="tick" hide />
              <YAxis
                yAxisId="vib"
                domain={[1.0, 6.0]}
                tick={{ fontSize: 9, fill: '#94a3b8' }}
              />
              <YAxis
                yAxisId="temp"
                orientation="right"
                domain={[30, 100]}
                tick={{ fontSize: 9, fill: '#94a3b8' }}
                hide
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  fontSize: '10px',
                  color: '#fff',
                  borderRadius: '8px',
                }}
                formatter={(val: any, name: any) => [
                  name === 'gen2Vib' ? `${val} mm/s` : `${val} °C`,
                  name === 'gen2Vib' ? 'Gen-02 Vib RMS' : 'Gen-02 Bearing Temp',
                ]}
              />
              <ReferenceLine
                yAxisId="vib"
                y={5.5}
                stroke="#ef4444"
                strokeDasharray="3 3"
                label={{ value: 'Trip 5.5', fill: '#ef4444', fontSize: 9, position: 'insideTopRight' }}
              />
              <ReferenceLine
                yAxisId="vib"
                y={1.8}
                stroke="#10b981"
                strokeDasharray="3 3"
              />
              <Line
                yAxisId="vib"
                type="monotone"
                dataKey="gen2Vib"
                name="gen2Vib"
                stroke="#f43f5e"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="gen2Temp"
                name="gen2Temp"
                stroke="#38bdf8"
                strokeWidth={1.5}
                dot={false}
                strokeDasharray="2 2"
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 mt-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-rose-500 inline-block" />
            <span>Gen-02 Vib RMS (mm/s)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-sky-400 inline-block border-b border-dashed" />
            <span>Gen-02 Temp (°C)</span>
          </span>
          <span>Buffer: {state.tickHistory?.length || 0}/100</span>
        </div>
      </div>

      {/* 5. SATELLITE COMMS LINK TELEMETRY */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Radio className="w-3.5 h-3.5 text-cyan-500" />
            <span>GSAT Telemetry Link</span>
          </div>
          <ProvenanceBadge provenance={uplinkSnrDb.provenance} size="xs" />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
          <div className="bg-slate-50 dark:bg-slate-800/40 p-1.5 rounded-lg">
            <div className="text-[9px] text-slate-400 font-sans">RF SNR</div>
            <div className="font-bold">{uplinkSnrDb.value.toFixed(1)} dB</div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/40 p-1.5 rounded-lg">
            <div className="text-[9px] text-slate-400 font-sans">Data Rate</div>
            <div className="font-bold">{uplinkRateKbps.value} kbps</div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/40 p-1.5 rounded-lg">
            <div className="text-[9px] text-slate-400 font-sans">Loss</div>
            <div className="font-bold text-emerald-500">{packetLossPct.value.toFixed(2)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
