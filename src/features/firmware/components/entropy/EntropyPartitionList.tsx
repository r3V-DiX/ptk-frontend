'use client';

import React from 'react';
import { Layers, Info, ChevronRight } from 'lucide-react';
import type { FirmwarePartition } from '../../types';
import { formatHumanBytes, getPartitionColor, getPartitionIcon } from './entropyUtils';

interface EntropyPartitionListProps {
  partitions: FirmwarePartition[];
  hoveredPartition: FirmwarePartition | null;
  setHoveredPartition: (p: FirmwarePartition | null) => void;
  activePartitionFilter: FirmwarePartition | null;
  onFocusPartition: (p: FirmwarePartition) => void;
}

export function EntropyPartitionList({
  partitions,
  setHoveredPartition,
  activePartitionFilter,
  onFocusPartition,
}: EntropyPartitionListProps) {
  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-indigo-400" />
          <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
            Detected Partitions & Filesystem Zones ({partitions.length})
          </h4>
        </div>
        <span className="text-xs font-mono text-[var(--text-muted)]">
          Click any zone to focus on the entropy chart
        </span>
      </div>

      {partitions.length === 0 ? (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-mono text-[var(--text-muted)] flex items-center gap-2">
          <Info size={14} className="text-indigo-400 shrink-0" />
          <span>Single continuous binary payload detected. No multi-partition headers discovered.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {partitions.map((part, pIdx) => {
            const colors = getPartitionColor(part.type);
            const IconComp = getPartitionIcon(part.type);
            const isSelected = activePartitionFilter?.offset === part.offset;

            return (
              <div
                key={pIdx}
                onMouseEnter={() => setHoveredPartition(part)}
                onMouseLeave={() => setHoveredPartition(null)}
                onClick={() => onFocusPartition(part)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-indigo-500/10 border-indigo-500 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/40'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-card)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${colors.badge}`}>
                      {part.type || 'Partition'}
                    </span>
                    <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                      {part.size_human || formatHumanBytes(part.size || 0)}
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${colors.bg} ${colors.text}`}>
                      <IconComp size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate font-sans">
                        {part.name}
                      </div>
                      <div className="text-[11px] font-mono text-indigo-400 mt-0.5">
                        {part.hex_offset} <span className="text-[var(--text-muted)]">({part.offset.toLocaleString()} B)</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed font-sans m-0">
                    {part.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)] text-[11px] font-mono">
                  <span className="text-[var(--text-muted)] text-[10px]">
                    Zone #{pIdx + 1}
                  </span>
                  <span className="text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1">
                    Focus on Chart <ChevronRight size={12} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
