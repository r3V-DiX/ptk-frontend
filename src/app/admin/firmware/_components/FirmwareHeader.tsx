// Path: src/app/admin/firmware/_components/FirmwareHeader.tsx
'use client';

import React from 'react';
import {
  Cpu,
  RefreshCw,
  Trash2,
  Radio,
  Server,
  Layers,
  Clock,
  Activity,
  Cast,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface FirmwareHeaderProps {
  autoRefresh: boolean;
  setAutoRefresh: (val: boolean) => void;
  onRefresh: () => void;
  onOpenJanitor: () => void;
  loading: boolean;
  totalAudits?: number;
  activeAudits?: number;
  failedAudits?: number;
  isLive?: boolean;
}

export function FirmwareHeader({
  autoRefresh,
  setAutoRefresh,
  onRefresh,
  onOpenJanitor,
  loading,
  totalAudits = 0,
  activeAudits = 0,
  failedAudits = 0,
  isLive = false,
}: FirmwareHeaderProps) {
  const isDegraded = failedAudits > 0 && activeAudits === 0;
  const isHealthy = failedAudits === 0;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Title, Status, and Telemetry Info Panel (6 cols on lg) */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-start gap-4">
              <div className="size-13 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-500 shadow-xs flex items-center justify-center shrink-0 mt-0.5">
                <Cpu size={28} strokeWidth={2.2} />
              </div>

              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0 leading-tight">
                    Firmware &amp; IoT Security Lab
                  </h1>
                </div>
                <div>
                  {isHealthy ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                      <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                      Fleet Nominal
                    </span>
                  ) : isDegraded ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30 shadow-2xs">
                      <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                      {failedAudits} Failed Audits
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-500 border border-indigo-500/30 shadow-2xs">
                      <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50 animate-pulse" />
                      {activeAudits} Active Audits
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Telemetry Detail Grid Card */}
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 sm:p-4 text-xs font-mono">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Server size={14} className="text-indigo-500 shrink-0" />
                  <span>Engine:</span>
                </span>
                <span className="font-bold text-slate-800 truncate text-right" title="Binwalk / Sasquatch v2">
                  Binwalk / Sasquatch
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Activity size={14} className="text-amber-500 shrink-0" />
                  <span>Workers:</span>
                </span>
                <span className="font-bold text-slate-800 truncate text-right" title="scans.firmware queue">
                  scans.firmware
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Zap size={14} className="text-emerald-500 shrink-0" />
                  <span>Active Backlog:</span>
                </span>
                <span className="font-bold text-slate-800 flex items-center gap-1.5 truncate max-w-[150px] justify-end">
                  <span
                    className={`size-2 rounded-full shrink-0 inline-block ${
                      activeAudits > 0 ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'
                    }`}
                  />
                  <span>{activeAudits} running</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Layers size={14} className="text-blue-500 shrink-0" />
                  <span>Processed:</span>
                </span>
                <span className="font-bold text-slate-800 text-right">
                  {totalAudits.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] sm:col-span-2 pt-1 border-t border-slate-200/80 min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Clock size={14} className="text-purple-500 shrink-0" />
                  <span>Audit Telemetry:</span>
                </span>
                <span className="font-semibold text-slate-700 truncate text-right">
                  {failedAudits > 0 ? `${failedAudits} failures logged` : 'Nominal execution rate'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Controls & Actions Panel (6 cols on lg) */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between space-y-4 pt-2 lg:pt-0 lg:pl-4 lg:border-l lg:border-slate-200/80">
          <div>
            <h3 className="text-base font-bold text-slate-900 m-0">
              Controls &amp; Actions
            </h3>
            <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 leading-relaxed">
              Orchestrate firmware extraction routines, monitor live execution, and reclaim disk space.
            </p>
          </div>

          {/* Action Buttons Matrix Grid - 2 cols on mobile, 3 on md, 2 on lg, 3 on xl */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
            {/* Storage Janitor Action Button */}
            <button
              type="button"
              onClick={onOpenJanitor}
              className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 text-xs font-bold rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 transition-all shadow-2xs cursor-pointer text-center min-w-0"
              title="Reclaim cluster disk space by clearing orphaned unpacked firmware workspaces"
            >
              <Trash2 size={14} strokeWidth={2.2} className="text-rose-700 shrink-0" />
              <span className="truncate">Storage Janitor</span>
            </button>

            {/* Active Lab Audits Indicator */}
            <div
              className={`w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl border text-xs font-bold shadow-2xs text-center min-w-0 ${
                activeAudits > 0
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                  : 'border-slate-300 bg-slate-50 text-slate-800'
              }`}
              title={`${activeAudits} firmware binary audits in flight`}
            >
              <Zap size={14} strokeWidth={2.2} className={activeAudits > 0 ? 'text-indigo-600 shrink-0 animate-pulse' : 'text-slate-400 shrink-0'} />
              <span className="truncate">{activeAudits > 0 ? `${activeAudits} Active` : 'Queue Idle'}</span>
            </div>

            {/* Failed Audits Badge */}
            <div
              className={`w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl border text-xs font-bold shadow-2xs text-center min-w-0 ${
                failedAudits > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-900'
              }`}
              title={`${failedAudits} audits failed / aborted`}
            >
              {failedAudits > 0 ? (
                <>
                  <AlertTriangle size={14} strokeWidth={2.2} className="text-amber-600 shrink-0" />
                  <span className="truncate">{failedAudits} Degraded</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} strokeWidth={2.2} className="text-emerald-600 shrink-0" />
                  <span className="truncate">0 Failures</span>
                </>
              )}
            </div>

            {/* Live WebSocket Stream Badge */}
            {isLive ? (
              <div
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold shadow-2xs cursor-default text-center min-w-0"
                title="Live WebSocket stream active"
              >
                <Cast size={14} className="text-emerald-600 shrink-0" />
                <span className="truncate">Live Stream</span>
              </div>
            ) : (
              <div
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-default text-center min-w-0"
                title="WebSocket stream inactive, polling mode active"
              >
                <Cast size={14} className="text-slate-500 shrink-0" />
                <span className="truncate">Stream Offline</span>
              </div>
            )}

            {/* Auto-poll Toggle Box */}
            <label className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-2.5 sm:px-3 py-2.5 border border-slate-300 rounded-xl shadow-2xs hover:bg-slate-50 transition-colors text-center select-none min-w-0">
              <input
                id="admin-firmware-autopoll"
                name="autopoll"
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer shrink-0"
              />
              <span className="flex items-center gap-1.5 truncate">
                <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse shrink-0' : 'text-slate-400 shrink-0'} />
                <span className="truncate">Auto-poll ({isLive ? '60s' : '12s'})</span>
              </span>
            </label>

            {/* Poll Now Action Button */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50 text-center min-w-0"
            >
              <RefreshCw
                size={14}
                strokeWidth={2.4}
                className={loading ? 'animate-spin text-white shrink-0' : 'text-white shrink-0'}
              />
              <span className="truncate">{loading ? 'Polling…' : 'Poll Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

