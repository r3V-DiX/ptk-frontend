'use client';

import React from 'react';
import { Layers, AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { MetricData } from './mockSecurityData';

interface SecurityMetricGridProps {
  metrics: MetricData;
}

export function SecurityMetricGrid({ metrics }: SecurityMetricGridProps) {
  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 lg:gap-2.5 mb-3.5">
      {/* Assets scanned */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Layers size={12} className="sm:size-[13px]" />
          </div>
        </div>
        <div>
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
            Assets scanned
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-sm sm:text-base lg:text-lg font-bold text-white tracking-tight">
              {metrics.assetsScanned}
            </span>
            <span className="text-[9px] sm:text-[10px] font-medium text-emerald-400">
              {metrics.assetsChange}
            </span>
          </div>
        </div>
      </div>

      {/* Findings */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <AlertTriangle size={12} className="sm:size-[13px]" />
          </div>
        </div>
        <div>
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
            Findings
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-sm sm:text-base lg:text-lg font-bold text-white tracking-tight">
              {metrics.findings}
            </span>
            <span className="text-[9px] sm:text-[10px] font-medium text-amber-400">
              {metrics.findingsChange}
            </span>
          </div>
        </div>
      </div>

      {/* Critical */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
            <ShieldAlert size={12} className="sm:size-[13px]" />
          </div>
        </div>
        <div>
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
            Critical
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-sm sm:text-base lg:text-lg font-bold text-white tracking-tight">
              {metrics.critical}
            </span>
            <span className="text-[9px] sm:text-[10px] font-medium text-emerald-400">
              {metrics.criticalChange}
            </span>
          </div>
        </div>
      </div>

      {/* Resolved */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle2 size={12} className="sm:size-[13px]" />
          </div>
        </div>
        <div>
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
            Resolved
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-sm sm:text-base lg:text-lg font-bold text-white tracking-tight">
              {metrics.resolved}
            </span>
            <span className="text-[9px] sm:text-[10px] font-medium text-emerald-400">
              {metrics.resolvedChange}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SecurityMetricGrid;
