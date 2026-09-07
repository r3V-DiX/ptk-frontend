'use client';

import React from 'react';
import type { FirmwareEntropyPoint } from '../../types';

interface EntropyLegendSummaryProps {
  allPoints: FirmwareEntropyPoint[];
}

export function EntropyLegendSummary({ allPoints }: EntropyLegendSummaryProps) {
  const encryptedCount = allPoints.filter((p) => p.entropy >= 0.88).length;
  const codeTextCount = allPoints.filter((p) => p.entropy >= 0.5 && p.entropy < 0.88).length;
  const paddingCount = allPoints.filter((p) => p.entropy < 0.5).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono">
      <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
        <span className="size-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50 shrink-0" />
        <span className="text-[var(--text-secondary)]">Encrypted/Packed ($H \ge 0.88$):</span>
        <strong className="text-[var(--text-primary)] ml-auto">
          {encryptedCount} blocks
        </strong>
      </div>
      <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
        <span className="size-2.5 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50 shrink-0" />
        <span className="text-[var(--text-secondary)]">Code & Text ($0.5 \le H &lt; 0.88$):</span>
        <strong className="text-[var(--text-primary)] ml-auto">
          {codeTextCount} blocks
        </strong>
      </div>
      <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
        <span className="size-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 shrink-0" />
        <span className="text-[var(--text-secondary)]">Zero-Padding ($H &lt; 0.5$):</span>
        <strong className="text-[var(--text-primary)] ml-auto">
          {paddingCount} blocks
        </strong>
      </div>
    </div>
  );
}
