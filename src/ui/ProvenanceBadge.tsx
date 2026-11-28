import React from 'react';
import { Provenance, Quality } from '../engine/schema';

interface ProvenanceBadgeProps {
  provenance: Provenance;
  quality?: Quality;
  size?: 'xs' | 'sm';
  showQuality?: boolean;
}

export const ProvenanceBadge: React.FC<ProvenanceBadgeProps> = ({
  provenance,
  quality = 'GOOD',
  size = 'xs',
  showQuality = false,
}) => {
  const getProvenanceClasses = () => {
    switch (provenance) {
      case 'REAL':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      case 'SIMULATED':
        return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30';
      case 'UPLOADED':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30';
    }
  };

  const getDotColor = () => {
    if (quality === 'STALE') return 'bg-amber-400';
    if (quality === 'DEGRADED') return 'bg-orange-400';
    if (quality === 'BAD') return 'bg-rose-500';
    switch (provenance) {
      case 'REAL':
        return 'bg-emerald-500';
      case 'SIMULATED':
        return 'bg-indigo-500';
      case 'UPLOADED':
        return 'bg-amber-500';
    }
  };

  const pad = size === 'xs' ? 'px-1.5 py-0.2 text-[9px]' : 'px-2 py-0.5 text-[10px]';

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono font-bold uppercase rounded-md border tracking-wider select-none ${pad} ${getProvenanceClasses()}`}
      title={`Provenance: ${provenance} • Signal Quality: ${quality}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${getDotColor()} animate-pulse`} />
      <span>{provenance}</span>
      {showQuality && quality !== 'GOOD' && (
        <span className="text-[8px] opacity-75 font-normal">({quality})</span>
      )}
    </span>
  );
};
