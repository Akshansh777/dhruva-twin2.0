import React from 'react';
import { StationProfile } from '../config';
import { ProvenanceBadge } from './ProvenanceBadge';

interface ConsoleBottomBarProps {
  profile: StationProfile;
  simTimestamp: number;
  timeAcceleration: number;
}

export const ConsoleBottomBar: React.FC<ConsoleBottomBarProps> = ({
  profile,
  simTimestamp,
  timeAcceleration,
}) => {
  const simDate = new Date(simTimestamp);
  const formattedUtc = simDate.toUTCString().replace('GMT', 'UTC');

  return (
    <footer className="h-8 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 z-30 select-none">
      <div className="flex items-center gap-4">
        <span>MISSION DAY: {profile.missionDay}</span>
        <span>CREW: {profile.crewCount}</span>
        <span>COORDS: {profile.lat.toFixed(3)}°, {profile.lon.toFixed(3)}°</span>
        <span>ELEV: {profile.elevationM}m</span>
        <span className="hidden md:inline">SIM TIME: {formattedUtc}</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>EDGE WORKER STREAM: SYNCHRONIZED ({timeAcceleration}x)</span>
        </span>
      </div>
    </footer>
  );
};
