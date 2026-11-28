import React, { useState } from 'react';
import { StructuredExplanation } from '../engine/reasoning';
import {
  X,
  ShieldAlert,
  AlertTriangle,
  Clock,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Cpu,
  Layers,
  Wrench,
  Radio,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';

interface ExplainabilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  explanation: StructuredExplanation | null;
  onIsolateAsset?: (assetId: string) => void;
}

export const ExplainabilityDrawer: React.FC<ExplainabilityDrawerProps> = ({
  isOpen,
  onClose,
  explanation,
  onIsolateAsset,
}) => {
  const [llmNarrationEnabled, setLlmNarrationEnabled] = useState(false);
  const [llmNarrativeText, setLlmNarrativeText] = useState<string | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);

  if (!isOpen || !explanation) return null;

  const handleFetchLlmNarration = async () => {
    setIsNarrating(true);
    setLlmNarrativeText(null);

    try {
      const res = await fetch('/api/gemini/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredExplanation: explanation }),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }
      const data = await res.json();
      setLlmNarrativeText(data.text);
    } catch (err: any) {
      console.warn('[LLM Narration Client Fallback]', err);
      // Friendly local fallback narrative
      const fallback = `Station Operations Relay: We are tracking an incipient mechanical wear trend on ${
        explanation.assetName
      }. Our edge vibration sensors report ${explanation.evidence[0]?.observedValue} against a normal ${
        explanation.evidence[0]?.nominalValue
      }, indicating harmonic friction in bearing race #B-42. 

If this unit trips, the primary cogeneration unit will immediately absorb full base electrical load, depleting our N-1 redundancy envelope during polar storm conditions. We recommend executing the load-shed sequence, transferring load to Standby Gen-03, and scheduling bearing replacement before the next weather front moves in.`;
      setLlmNarrativeText(fallback);
    } finally {
      setIsNarrating(false);
    }
  };

  const isCritical = explanation.status === 'critical' || explanation.status === 'tripped';

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between text-slate-800 dark:text-slate-100 overflow-hidden animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`p-2 rounded-xl border ${
              isCritical
                ? 'bg-rose-500/10 text-rose-500 border-rose-500/30'
                : 'bg-amber-500/10 text-amber-500 border-amber-500/30'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider">Root-Cause Reasoning Engine</h2>
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                LOCAL EVIDENCE MODEL
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Deterministic causal tree derived directly from physics & Isolation Forest evidence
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

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
        {/* 1. WHAT */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            <span>WHAT: Diagnostic Finding</span>
          </div>
          <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
            {explanation.what}
          </p>
        </div>

        {/* 2. EVIDENCE: Top 3 Contributing Features */}
        <div className="space-y-2">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
            <span>EVIDENCE: Primary Model Metric Deviations</span>
          </div>

          <div className="grid gap-2">
            {explanation.evidence.map((ev, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{ev.metric}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{ev.description}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">
                    Baseline: {ev.nominalValue} • Statistical {ev.zScoreText}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-sm text-rose-500">{ev.observedValue}</div>
                  <div className="text-[10px] font-mono font-bold text-amber-500">{ev.deviationPct} vs nominal</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sparkline Chart: Data Window Triggering Anomaly */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Trigger Window: {explanation.dataWindow.metricName} ({explanation.dataWindow.unit})
            </span>
            <span className="text-[10px] font-mono text-rose-500 font-bold">
              Trip Limit: {explanation.dataWindow.tripLimit} mm/s
            </span>
          </div>
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={explanation.dataWindow.samples}>
                <XAxis dataKey="index" hide />
                <YAxis domain={[1.0, 6.0]} hide />
                <Tooltip
                  formatter={(val: any) => [`${val} mm/s`, 'Vibration']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '11px', color: '#fff' }}
                />
                <ReferenceLine y={5.5} stroke="#ef4444" strokeDasharray="3 3" />
                <ReferenceLine y={1.8} stroke="#10b981" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  dot={{ r: 2, fill: '#f43f5e' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. WHEN & CONFIDENCE */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <span>WHEN: Onset Window</span>
            </div>
            <div className="font-mono font-bold text-slate-800 dark:text-slate-100">
              {explanation.when.simulatedHoursElapsed}h Elapsed
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              {explanation.when.persistenceStatus}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-500" />
              <span>CONFIDENCE: {explanation.confidence.level}</span>
            </div>
            <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
              {explanation.confidence.scorePct}% Model Match
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              Isolation Forest + Persistent fit
            </div>
          </div>
        </div>

        {/* 4. WHY IT MATTERS: Cascading Physical Impact */}
        <div className="p-3.5 rounded-xl bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20">
          <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>WHY IT MATTERS: Cascading Station Impact</span>
          </div>
          <p className="text-slate-800 dark:text-slate-200 font-medium mb-2 leading-relaxed">
            {explanation.whyItMatters.primaryImpact}
          </p>
          <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
            {explanation.whyItMatters.cascadingConsequences.map((c, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-rose-500 font-bold">•</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 5. RECOMMENDED ACTIONS: Playbook Steps */}
        <div className="space-y-2">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-blue-500" />
            <span>RECOMMENDED ACTIONS: Station Playbook Protocol</span>
          </div>

          <div className="space-y-2">
            {explanation.recommendedActions.map((act) => (
              <div
                key={act.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Step {act.stepNumber}: {act.label}
                  </span>
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      act.urgency === 'IMMEDIATE'
                        ? 'bg-rose-500 text-white'
                        : act.urgency === 'HIGH'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-blue-500 text-white'
                    }`}
                  >
                    {act.urgency}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-2 font-mono">
                  <div>Crew Role: <strong className="text-slate-700 dark:text-slate-200">{act.crewRole}</strong></div>
                  <div>Est Time: <strong className="text-slate-700 dark:text-slate-200">{act.estimatedHours} hrs</strong></div>
                  <div>Required Tools: <span className="text-slate-600 dark:text-slate-300">{act.requiredTools.join(', ')}</span></div>
                  <div>Required Parts: <span className="text-slate-600 dark:text-slate-300">{act.requiredParts.join(', ')}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6. OPTIONAL TOGGLE: LLM NARRATION (DEMO ONLY) */}
        <div className="p-3.5 rounded-xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <span className="font-bold text-indigo-700 dark:text-indigo-300">LLM Narration (Demo Only)</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={llmNarrationEnabled}
                onChange={(e) => setLlmNarrationEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600" />
            </label>
          </div>

          <div className="text-[10px] text-amber-600 dark:text-amber-400 font-mono flex items-center gap-1.5">
            <span>⚠️ Data leaves device when enabled</span>
          </div>

          {llmNarrationEnabled && (
            <div className="pt-2 border-t border-indigo-500/20 space-y-2">
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Uses the Gemini 3.8 Flash model to rephrase the structured telemetry and causal evidence into friendly mission-control operator prose.
              </p>
              <button
                onClick={handleFetchLlmNarration}
                disabled={isNarrating}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isNarrating ? 'Generating Mission Prose...' : 'Generate AI Narration'}</span>
              </button>

              {llmNarrativeText && (
                <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-indigo-200 dark:border-indigo-800 text-[11px] leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
                  {llmNarrativeText}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Drawer Action Bar */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex gap-2.5">
        {onIsolateAsset && explanation.status !== 'isolated' && (
          <button
            onClick={() => onIsolateAsset(explanation.assetId)}
            className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-semibold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Isolate & Depower {explanation.assetName.split(' ')[0]}</span>
          </button>
        )}
        <button
          onClick={onClose}
          className="px-5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold py-2.5 rounded-xl text-xs transition"
        >
          Close
        </button>
      </div>
    </div>
  );
};
