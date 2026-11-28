import React from 'react';
import { useTelemetryStore } from '../engine/store';
import {
  X,
  Radio,
  Wifi,
  Database,
  ArrowRight,
  TrendingDown,
  CheckCircle2,
  HardDrive,
  Cpu,
} from 'lucide-react';

interface SyncReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SyncReportModal: React.FC<SyncReportModalProps> = ({ isOpen, onClose }) => {
  const { lastSyncStats } = useTelemetryStore();

  if (!isOpen || !lastSyncStats) return null;

  const rawKB = (lastSyncStats.rawBytes / 1024).toFixed(2);
  const filteredKB = (lastSyncStats.filteredBytes / 1024).toFixed(2);
  const savedKB = (lastSyncStats.bandwidthSavedBytes / 1024).toFixed(2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Satellite Reconnection & Bandwidth Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Deadband delta filtering & batch compression metrics report.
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

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Hero Bandwidth Savings Badge */}
          <div className="p-5 bg-emerald-500 text-white rounded-2xl shadow-lg shadow-emerald-500/20 flex items-center justify-between">
            <div>
              <span className="text-[11px] uppercase tracking-widest font-mono font-bold text-emerald-100 block">
                Bandwidth Optimization
              </span>
              <span className="text-3xl font-black font-mono tracking-tight">
                {lastSyncStats.savingsPercentage}% Saved
              </span>
              <span className="text-xs text-emerald-100 block mt-1">
                {savedKB} KB suppressed via stationary deadband delta filtering
              </span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-white" />
            </div>
          </div>

          {/* Raw Bytes vs Filtered Bytes Comparison */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">
                Raw Uncompressed Buffer
              </span>
              <div className="text-2xl font-black font-mono text-slate-800 dark:text-slate-200">
                {rawKB} <span className="text-xs text-slate-500 font-sans font-normal">KB</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-1 block">
                {lastSyncStats.totalReadingsCount} buffered readings
              </span>
            </div>

            <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/40">
              <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
                Delta-Batched Payload
              </span>
              <div className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-300">
                {filteredKB} <span className="text-xs text-emerald-600 font-sans font-normal">KB</span>
              </div>
              <span className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 font-mono mt-1 block">
                {lastSyncStats.filteredReadingsCount} transmitted points
              </span>
            </div>
          </div>

          {/* Filtering Logic Explanation */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 font-mono">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Satellite Deadband Rules Applied:
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 pl-5 space-y-0.5">
              <div>• Vibration deadband threshold: 0.04 mm/s</div>
              <div>• Temperature deadband threshold: 0.40 °C</div>
              <div>• Heartbeat force transmit: every 60 seconds</div>
              <div>• Batch compression duration: {lastSyncStats.syncDurationMs} ms</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs hover:opacity-90 transition-opacity"
          >
            Acknowledge & Close
          </button>
        </div>
      </div>
    </div>
  );
};
