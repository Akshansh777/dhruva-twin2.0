import React from 'react';
import { StationProfile } from '../config';
import { Activity, ShieldCheck, Sun, Moon, Compass, RefreshCw, Radio } from 'lucide-react';
import { ProvenanceBadge } from './ProvenanceBadge';

interface HeaderProps {
  profile: StationProfile;
  isLightMode: boolean;
  onToggleTheme: () => void;
  onReset: () => void;
  isWeatherStale?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  isLightMode,
  onToggleTheme,
  onReset,
  isWeatherStale = false,
}) => {
  return (
    <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 flex items-center justify-between z-30 select-none">
      <div className="flex items-center gap-3">
        <div className="bg-blue-600 text-white p-2 rounded-xl flex items-center justify-center shadow-sm">
          <Activity className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black text-sm tracking-wide text-slate-900 dark:text-slate-100 font-mono">
              DHRUVA-TWIN
            </span>
            <span className="text-[10px] bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-semibold border border-blue-300 dark:border-blue-800">
              EDGE DIGITAL TWIN
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-2">
            <span>{profile.name} ({profile.code})</span>
            <span>•</span>
            <span>{profile.lat.toFixed(3)}°N, {profile.lon.toFixed(3)}°E</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Live Open-Meteo Uplink Status */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
          <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
          <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
            Open-Meteo Live Link:
          </span>
          <ProvenanceBadge provenance="REAL" quality={isWeatherStale ? 'STALE' : 'GOOD'} showQuality />
        </div>

        {/* Reset Engine Button */}
        <button
          onClick={onReset}
          title="Reset Engine State"
          className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          title="Toggle Light / Dark Mode"
          className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          {isLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
