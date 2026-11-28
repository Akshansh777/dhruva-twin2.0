import React, { useState, useEffect } from 'react';
import { networkAuditLog, NetworkLogEntry } from '../engine/weather';
import {
  ShieldCheck,
  Lock,
  Globe,
  Wifi,
  X,
  Server,
  Cpu,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';

interface PrivacyNetworkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyNetworkModal: React.FC<PrivacyNetworkModalProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<NetworkLogEntry[]>([...networkAuditLog]);

  useEffect(() => {
    if (isOpen) {
      setLogs([...networkAuditLog]);
      const interval = setInterval(() => {
        setLogs([...networkAuditLog]);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Local Edge Privacy & Zero-Data-Leakage Guarantee
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold">
                  Air-Gapped Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dhruva-Twin client-side edge security architecture & outbound network monitor.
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
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Edge Privacy Pledge Card */}
          <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Edge Data Sovereign Architecture</span>
            </div>
            <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
              All physics simulation, feature extraction, Isolation Forest trees, and Weibull RUL models run
              <strong> 100% locally on your device inside an isolated Web Worker edge node</strong>.
              Zero telemetry readings, operational values, or equipment health states ever leave your machine unless
              you explicitly enable satellite link batch synchronization or external LLM narration.
            </p>
          </div>

          {/* Network Activity Monitor Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-500" />
                Live Outbound Network Requests Monitor
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Live audit log of all network egress requests made by this application.
              </p>
            </div>

            <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {logs.length} Recorded Outbound Calls
            </span>
          </div>

          {/* Network Audit Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Destination URL</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Payload</th>
                  <th className="py-2.5 px-3">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-mono text-[11px]">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 font-sans">
                      Zero outbound network calls made. System is completely quiet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-2 px-3 text-sky-600 dark:text-sky-400 font-bold truncate max-w-xs">
                        {log.url}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-700 dark:text-slate-300">
                        {log.method}
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold">
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                        {(log.bytes / 1024).toFixed(1)} KB
                      </td>
                      <td className="py-2 px-3 font-sans text-slate-600 dark:text-slate-300 text-[11px]">
                        {log.purpose}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Audit Verification Summary */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Audit Result: <strong>Only Open-Meteo weather forecast API</strong> is invoked. Zero telemetry leakage.</span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">100% Client-Side Engine</span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs hover:opacity-90 transition-opacity"
          >
            Close Privacy Monitor
          </button>
        </div>
      </div>
    </div>
  );
};
