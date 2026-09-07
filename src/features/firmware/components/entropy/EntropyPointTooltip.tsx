'use client';

import React from 'react';
import type { FirmwareEntropyPoint, FirmwarePartition } from '../../types';
import { formatHexAddress, formatHumanBytes } from './entropyUtils';

interface EntropyPointTooltipProps {
  hoveredPoint: FirmwareEntropyPoint | null;
  matchedPartition: FirmwarePartition | null;
}

export function EntropyPointTooltip({
  hoveredPoint,
  matchedPartition,
}: EntropyPointTooltipProps) {
  if (!hoveredPoint) return null;

  return (
    <div className="absolute top-4 right-4 p-3.5 bg-[var(--bg-card)]/95 backdrop-blur-md border border-indigo-500/40 rounded-xl shadow-xl text-xs font-mono space-y-2 pointer-events-none z-10 min-w-56">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] pb-1.5">
        <span className="text-[10px] text-[var(--text-muted)] font-bold">MEMORY ADDRESS</span>
        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">
          {formatHumanBytes(hoveredPoint.offset)}
        </span>
      </div>

      <div>
        <div className="text-sm font-bold text-indigo-400 font-mono">
          {formatHexAddress(hoveredPoint.offset)}
        </div>
        <div className="text-[10px] text-[var(--text-muted)] font-mono">
          DEC: {hoveredPoint.offset.toLocaleString()} bytes
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-[var(--text-secondary)]">Shannon Entropy:</span>
        <span
          className={`font-bold font-mono px-1.5 py-0.5 rounded text-[11px] ${
            hoveredPoint.entropy >= 0.88
              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              : hoveredPoint.entropy >= 0.5
              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
          }`}
        >
          H = {hoveredPoint.entropy.toFixed(3)}
        </span>
      </div>

      {matchedPartition && (
        <div className="pt-1.5 border-t border-[var(--border-default)] text-[11px] space-y-0.5">
          <div className="text-[var(--text-muted)] text-[10px]">CORRELATED PARTITION</div>
          <div className="font-bold text-[var(--text-primary)] font-sans">{matchedPartition.name}</div>
          <div className="text-[10px] text-[var(--text-secondary)]">
            Range: {matchedPartition.hex_offset} –{' '}
            {formatHexAddress(matchedPartition.offset + (matchedPartition.size || 0))}
          </div>
        </div>
      )}

      {!matchedPartition && (
        <div className="text-[11px] text-[var(--text-secondary)] font-sans pt-1">
          {hoveredPoint.annotation || 'Binary Payload Section'}
        </div>
      )}
    </div>
  );
}
