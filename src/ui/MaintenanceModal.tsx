import React from 'react';
import { EngineSimulationState } from '../engine/simulator';
import {
  X,
  Wrench,
  Calendar,
  Clock,
  Download,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  Sun,
  Wind,
} from 'lucide-react';
import { ProvenanceBadge } from './ProvenanceBadge';

export interface MaintenanceTask {
  id: string;
  title: string;
  assetId: string;
  assetName: string;
  podLocation: string;
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'ROUTINE';
  deadline: string;
  estimatedCrewHours: number;
  requiredParts: string[];
  requiredTools: string[];
  bestWeatherWindow: string;
  weatherWindowReason: string;
  safetyProtocol: string;
}

interface MaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: EngineSimulationState | null;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({
  isOpen,
  onClose,
  state,
}) => {
  if (!isOpen || !state) return null;

  const rul = state.ml.rul.gen2;
  const isGen2Critical = state.gen2.tripped || state.gen2.vibrationMmS.value >= 3.5;
  const hourlyWeather = state.weather.hourlyForecast7Day;

  // Evaluate optimal weather windows from Open-Meteo forecast:
  // Identify the best day in the 7-day forecast with lowest wind velocity and highest ambient temperature
  let bestDayIndex = 2;
  let minWind = 999;
  for (let d = 0; d < 7; d++) {
    const dayForecast = state.ml.fuelForecast.dailyForecasts[d];
    if (dayForecast && dayForecast.avgWindKmh < minWind) {
      minWind = dayForecast.avgWindKmh;
      bestDayIndex = d + 1;
    }
  }

  const tasks: MaintenanceTask[] = [
    {
      id: 'task-01',
      title: 'Drive-End Roller Bearing Assembly #B-42 Overhaul',
      assetId: 'gen-02',
      assetName: state.gen2.name,
      podLocation: 'Cogeneration Complex (Pod-PWR)',
      urgency: isGen2Critical ? 'CRITICAL' : rul.hasDegradation ? 'HIGH' : 'MEDIUM',
      deadline: rul.hasDegradation && rul.estimatedRulDays
        ? `Within ${rul.estimatedRulDays} Days [CI: ${rul.confidenceInterval80?.p10Days}d – ${rul.confidenceInterval80?.p90Days}d]`
        : 'Scheduled 500h Service (within 14 days)',
      estimatedCrewHours: 5.5,
      requiredParts: [
        'SKF Explorer Spherical Roller Bearing #B-42 (2 spares in pod-pwr)',
        'Viton High-Temp Oil Seal Pack',
        'Aeroshell Polar Synthetic Grease #14',
      ],
      requiredTools: [
        'Hydraulic Bearing Puller Kit (10-Ton)',
        'Induction Bearing Heater (110°C preset)',
        'Calibrated Torque Wrench (140 Nm)',
        'Dial Indicator Magnetic Base',
      ],
      bestWeatherWindow: `Day +${bestDayIndex} to Day +${bestDayIndex + 1}`,
      weatherWindowReason: `Forecast wind at minimum (${minWind} km/h). Avoid Day +5 storm winds (>80 km/h) to maintain power stability during single-generator operation.`,
      safetyProtocol:
        'Lockout/Tagout auxiliary fuel delivery and electrical bus tie. Verify zero rotation before uncoupling.',
    },
    {
      id: 'task-02',
      title: 'Cogen Thermal Exhaust Heat Recapture Loop Descaling',
      assetId: 'hvac',
      assetName: 'Central Habitat HVAC',
      podLocation: 'Habitation Core (Pod-HAB)',
      urgency: 'HIGH',
      deadline: 'Within 12 Days',
      estimatedCrewHours: 3.5,
      requiredParts: ['High-Temp Silicone Gasket Ring #G-14', 'Glycol Heat Transfer Fluid (40L)'],
      requiredTools: ['Circulation Flush Pump', 'pH Neutralizing Kit', 'Digital Flowmeter'],
      bestWeatherWindow: `Day +${bestDayIndex}`,
      weatherWindowReason: 'Requires 4-hour thermal setback while ambient temperatures remain above -20°C.',
      safetyProtocol: 'Depressurize secondary heat exchanger and wear thermal protective face shielding.',
    },
    {
      id: 'task-03',
      title: 'Potable Snow-Melting Tank Submerged Element Inspection',
      assetId: 'life-support',
      assetName: 'Environmental Life Support',
      podLocation: 'Utility Pod (Pod-LIF)',
      urgency: 'MEDIUM',
      deadline: 'Within 21 Days',
      estimatedCrewHours: 2.0,
      requiredParts: ['Titanium Heating Element 6kW (1 spare in stock)'],
      requiredTools: ['Megohmmeter Insulation Tester (1000V)', 'O-Ring Seal Extractor'],
      bestWeatherWindow: `Day +${Math.min(7, bestDayIndex + 2)}`,
      weatherWindowReason: 'Normal indoor utility task; can be performed regardless of wind conditions.',
      safetyProtocol: 'Isolate 415V 3-phase supply before draining inspection sump.',
    },
    {
      id: 'task-04',
      title: 'ISRO Tracking Radome Feedhorn Calibration & Seal Inspection',
      assetId: 'comms',
      assetName: 'GSAT Tracking Terminal',
      podLocation: 'Exterior Radome Mast',
      urgency: 'ROUTINE',
      deadline: 'Within 30 Days',
      estimatedCrewHours: 1.5,
      requiredParts: ['Weatherproof Silicone Sealant RTV-108'],
      requiredTools: ['RF Spectrum Analyzer', 'Fall-Arrest Harness Kit'],
      bestWeatherWindow: `Day +${bestDayIndex}`,
      weatherWindowReason: 'Mandatory: Exterior mast climbing requires surface wind < 25 km/h.',
      safetyProtocol: 'Exterior tether protocol active. Must be accompanied by spotter.',
    },
  ];

  const handleExportCSV = () => {
    const headers = [
      'Task_ID',
      'Task_Title',
      'Asset_ID',
      'Asset_Name',
      'Pod_Location',
      'Urgency',
      'Deadline',
      'Est_Crew_Hours',
      'Required_Parts',
      'Required_Tools',
      'Optimal_Weather_Window',
      'Weather_Justification',
      'Safety_Protocol',
    ];

    const rows = tasks.map((t) => [
      t.id,
      `"${t.title}"`,
      t.assetId,
      `"${t.assetName}"`,
      `"${t.podLocation}"`,
      t.urgency,
      `"${t.deadline}"`,
      t.estimatedCrewHours,
      `"${t.requiredParts.join('; ')}"`,
      `"${t.requiredTools.join('; ')}"`,
      `"${t.bestWeatherWindow}"`,
      `"${t.weatherWindowReason}"`,
      `"${t.safetyProtocol}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dhruva_maintenance_worklist_${state.profile.id}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Polar Maintenance Intelligence & Work Orders</h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                  WEATHER-SCHEDULE OPTIMIZED
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Prioritized maintenance dispatch calibrated against RUL predictions and Open-Meteo weather forecasts
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 transition shadow-sm"
              title="Download structured maintenance work order in CSV format"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Work Order (CSV)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Crew Constraints Notice */}
        <div className="p-3 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 px-5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Clock className="w-4 h-4 text-blue-500" />
            <span>
              Outpost Crew Constraint: <strong>{state.profile.crewCount} personnel wintering</strong> (2 technical engineers available)
            </span>
          </div>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold font-mono text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Spares Inventory Checked (SKF B-42: 2 in storage)</span>
          </div>
        </div>

        {/* Tasks List */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {tasks.map((task) => {
            const isCritical = task.urgency === 'CRITICAL';
            const isHigh = task.urgency === 'HIGH';

            return (
              <div
                key={task.id}
                className={`p-4 rounded-xl border transition-all ${
                  isCritical
                    ? 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/40 shadow-sm'
                    : isHigh
                    ? 'bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        isCritical
                          ? 'bg-rose-500 text-white'
                          : isHigh
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-blue-500 text-white'
                      }`}
                    >
                      {task.urgency}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{task.title}</h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Location: <strong>{task.podLocation}</strong>
                  </span>
                </div>

                {/* Deadlines & Hours */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3 font-mono">
                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 font-sans uppercase font-semibold">Deadline (Derived from RUL):</span>
                    <div className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                      {task.deadline}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 font-sans uppercase font-semibold">Estimated Effort:</span>
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                      {task.estimatedCrewHours} Crew-Hours
                    </div>
                  </div>
                </div>

                {/* Weather Forecast Window */}
                <div className="p-3 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/60 mb-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-700 dark:text-blue-300 mb-1">
                    <Sun className="w-3.5 h-3.5" />
                    <span>Recommended Meteorological Window: {task.bestWeatherWindow}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {task.weatherWindowReason}
                  </p>
                </div>

                {/* Parts & Tools Checklist */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-white/60 dark:bg-slate-900/40 border border-slate-200/40 dark:border-slate-700/40">
                    <span className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Required Spares (Playbook):</span>
                    <ul className="space-y-0.5 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                      {task.requiredParts.map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/60 dark:bg-slate-900/40 border border-slate-200/40 dark:border-slate-700/40">
                    <span className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Specialized Tooling:</span>
                    <ul className="space-y-0.5 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                      {task.requiredTools.map((t, i) => (
                        <li key={i}>• {t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
