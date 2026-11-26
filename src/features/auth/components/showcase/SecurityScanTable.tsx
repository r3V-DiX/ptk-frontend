'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import type { TargetRow } from './mockSecurityData';

interface SecurityScanTableProps {
  rows: TargetRow[];
  activeScanIndex: number;
}

export function SecurityScanTable({ rows, activeScanIndex }: SecurityScanTableProps) {
  return (
    <div className="rounded-xl bg-slate-900/50 border border-slate-800/80 overflow-hidden mb-3">
      {/* Table Header */}
      <div className="grid grid-cols-12 px-3 py-1.5 sm:py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800/80 bg-slate-900/60">
        <div className="col-span-4">Scan target</div>
        <div className="col-span-3">Type</div>
        <div className="col-span-2">Risk</div>
        <div className="col-span-2">Status</div>
        <div className="col-span-1 text-right">Updated</div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-slate-800/50">
        {rows.map((row, idx) => {
          const isRowScanning = idx === activeScanIndex;
          const TypeIcon = row.typeIcon;
          return (
            <div
              key={row.target}
              className={`grid grid-cols-12 items-center px-3 py-1.5 sm:py-2 text-xs transition-colors duration-200 ${
                isRowScanning ? 'bg-indigo-500/10' : 'hover:bg-slate-800/40'
              }`}
            >
              {/* Target */}
              <div className="col-span-4 flex items-center gap-1.5 overflow-hidden pr-1">
                <Globe size={12} className="text-indigo-400 shrink-0" />
                <span className="font-mono text-[11px] text-slate-200 truncate font-medium">
                  {row.target}
                </span>
              </div>

              {/* Type */}
              <div className="col-span-3 flex items-center gap-1 text-[11px] text-slate-300">
                <TypeIcon size={11} className="text-slate-400 shrink-0" />
                <span className="truncate">{row.type}</span>
              </div>

              {/* Risk */}
              <div className="col-span-2">
                <span
                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium border ${row.riskColor}`}
                >
                  {row.risk}
                </span>
              </div>

              {/* Status */}
              <div className="col-span-2 flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  {row.isPulsing && (
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${row.statusDot}`} />
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${row.statusDot}`} />
                </span>
                <span className="text-[11px] text-slate-300 font-medium">
                  {row.status}
                </span>
              </div>

              {/* Updated */}
              <div className="col-span-1 text-right text-[10px] text-slate-400 font-mono">
                {row.updated}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SecurityScanTable;
