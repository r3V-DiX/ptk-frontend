'use client';

import React from 'react';
import { AlertTriangle, Play } from 'lucide-react';

export interface ScheduledScansEmergencyBannerProps {
  emergencyPaused?: boolean;
  pauseReason?: string | null;
  onConfigure: () => void;
  onResume: () => void;
}

export function ScheduledScansEmergencyBanner({
  emergencyPaused,
  pauseReason,
  onConfigure,
  onResume,
}: ScheduledScansEmergencyBannerProps) {
  if (!emergencyPaused) return null;

  return (
    <div className="w-full rounded-2xl border-2 border-rose-300 bg-rose-50 p-5 sm:p-6 shadow-sm space-y-3 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="size-11 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0 animate-pulse">
            <AlertTriangle size={24} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-rose-900 m-0">
                CRITICAL: Cluster-Wide Scheduler Dispatch Is Currently Paused
              </h3>
              <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 border border-rose-300">
                DISPATCH HALTED
              </span>
            </div>
            <p className="text-xs text-rose-800 font-mono m-0 mt-1">
              Reason: &ldquo;{pauseReason || 'Manual emergency maintenance hold'}&rdquo; • Recurring scans remain safely queued in database and will not fire until resumed.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={onConfigure}
            className="px-3.5 py-2 text-xs font-bold rounded-xl border border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200 transition-all cursor-pointer"
          >
            Configure
          </button>
          <button
            type="button"
            onClick={onResume}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Play size={13} fill="currentColor" />
            <span>Resume Dispatch</span>
          </button>
        </div>
      </div>
    </div>
  );
}
