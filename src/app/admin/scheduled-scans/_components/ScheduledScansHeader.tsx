'use client';

import React from 'react';
import {
  CalendarClock,
  Wrench,
  SlidersHorizontal,
  RefreshCw,
  Radio,
  AlertTriangle,
  Server,
  Cpu,
  Layers,
  Clock,
  Activity,
  Cast,
} from 'lucide-react';
import { StatusIndicator } from './StatusIndicator';

export interface ScheduledScansHeaderProps {
  overdueSchedules: number;
  pausedSchedules: number;
  environment?: string;
  workerStatus: string;
  schedulerDepth: number;
  updatedString: string;
  beatStatus: string;
  beatSecondsAgo?: number | null;
  runtimeConfig?: {
    emergency_dispatch_paused?: boolean;
    pause_reason?: string | null;
  } | null;
  isWsLive: boolean;
  lastTickAt: Date | null;
  autoRefresh: boolean;
  setAutoRefresh: (val: boolean) => void;
  isFetching: boolean;
  isLoading: boolean;
  onOpenMaintenanceModal: () => void;
  onOpenRuntimeModal: () => void;
  onRefreshAll: () => void;
}

function formatHeartbeatLag(seconds?: number | null): string {
  if (seconds === null || seconds === undefined) return '';
  if (seconds < 60) return `(${seconds}s)`;
  if (seconds < 3600) return `(${Math.floor(seconds / 60)}m)`;
  return '(>1h)';
}

export function ScheduledScansHeader({
  overdueSchedules,
  pausedSchedules,
  environment = 'production',
  workerStatus,
  schedulerDepth,
  updatedString,
  beatStatus,
  beatSecondsAgo,
  runtimeConfig,
  isWsLive,
  lastTickAt,
  autoRefresh,
  setAutoRefresh,
  isFetching,
  isLoading,
  onOpenMaintenanceModal,
  onOpenRuntimeModal,
  onRefreshAll,
}: ScheduledScansHeaderProps) {
  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Title, Status, and Telemetry Info Panel (6 cols on lg) */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-start gap-4">
              <div className="size-13 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-500 shadow-xs flex items-center justify-center shrink-0 mt-0.5">
                <CalendarClock size={28} strokeWidth={2.2} />
              </div>

              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0 leading-tight">
                    Scheduled Scan Fleet &amp; Cron Dispatcher
                  </h1>
                </div>
                <div>
                  <StatusIndicator status={overdueSchedules > 0 ? 'warning' : pausedSchedules > 0 ? 'warning' : 'healthy'} />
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
                  <span>Environment:</span>
                </span>
                <span className="font-bold text-slate-800 lowercase truncate max-w-[140px] text-right" title={environment}>
                  {environment}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Activity size={14} className="text-amber-500 shrink-0" />
                  <span>Scheduler:</span>
                </span>
                <span className="font-bold text-slate-800 truncate text-right" title="Celery Beat Scheduler">
                  Celery Beat
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Cpu size={14} className="text-emerald-500 shrink-0" />
                  <span>Worker:</span>
                </span>
                <span className="font-bold text-slate-800 flex items-center gap-1.5 truncate max-w-[150px] justify-end" title={workerStatus}>
                  <span className="size-2 rounded-full bg-emerald-500 shrink-0 inline-block" />
                  <span className="truncate">{workerStatus}</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Layers size={14} className="text-blue-500 shrink-0" />
                  <span>Queue Depth:</span>
                </span>
                <span className="font-bold text-slate-800 text-right">
                  {schedulerDepth.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] sm:col-span-2 pt-1 border-t border-slate-200/80 min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                  <Clock size={14} className="text-purple-500 shrink-0" />
                  <span>Updated:</span>
                </span>
                <span className="font-semibold text-slate-700 truncate text-right" title={updatedString}>
                  {updatedString}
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
              Manage the scan fleet, control scheduler behavior, and monitor live execution telemetry.
            </p>
          </div>

          {/* Action Buttons Matrix Grid - 2 cols on mobile, 3 on md, 2 on lg, 3 on xl */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
            {/* Beat Daemon Health Badge Button */}
            {beatStatus === 'HEALTHY' && (
              <button
                type="button"
                onClick={onOpenMaintenanceModal}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold shadow-2xs cursor-pointer hover:bg-emerald-100 transition-all text-center min-w-0"
                title={`Celery Beat daemon is active. Click for Fleet Controls & Diagnostics. ${beatSecondsAgo !== null && beatSecondsAgo !== undefined ? `Last tick: ${beatSecondsAgo}s ago` : ''}`}
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="truncate">Beat: Online {formatHeartbeatLag(beatSecondsAgo)}</span>
              </button>
            )}
            {beatStatus === 'DEGRADED' && (
              <button
                type="button"
                onClick={onOpenMaintenanceModal}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold shadow-2xs cursor-pointer hover:bg-amber-100 transition-all text-center min-w-0"
                title={`Heartbeat delayed (${beatSecondsAgo ?? '?'}s). Click for Fleet Controls & Diagnostics.`}
              >
                <AlertTriangle className="size-3.5 text-amber-600 shrink-0" />
                <span className="truncate">Beat: Delayed {formatHeartbeatLag(beatSecondsAgo)}</span>
              </button>
            )}
            {(beatStatus === 'OFFLINE' || beatStatus === 'UNKNOWN') && (
              <button
                type="button"
                onClick={onOpenMaintenanceModal}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-bold shadow-2xs cursor-pointer hover:bg-rose-100 transition-all animate-pulse text-center min-w-0"
                title="Celery Beat has missed heartbeats. Click for Fleet Controls & Diagnostics."
              >
                <span className="size-2 rounded-full bg-rose-500 shrink-0" />
                <span className="truncate">Beat: Offline</span>
              </button>
            )}

            {/* Fleet Controls Action Button */}
            <button
              type="button"
              onClick={onOpenMaintenanceModal}
              className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 text-xs font-bold rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition-all shadow-2xs cursor-pointer text-center min-w-0"
            >
              <Wrench size={14} strokeWidth={2.2} className="text-amber-700 shrink-0" />
              <span className="truncate">Fleet Controls</span>
            </button>

            {/* Scalability Runtime Controls Action Button */}
            <button
              type="button"
              onClick={onOpenRuntimeModal}
              className={`w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 text-xs font-bold rounded-xl border transition-all shadow-2xs cursor-pointer text-center min-w-0 ${
                runtimeConfig?.emergency_dispatch_paused
                  ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 animate-pulse'
                  : 'border-cyan-300 bg-cyan-50 hover:bg-cyan-100 text-cyan-900'
              }`}
            >
              <SlidersHorizontal size={14} strokeWidth={2.2} className={runtimeConfig?.emergency_dispatch_paused ? 'text-rose-600 shrink-0' : 'text-cyan-700 shrink-0'} />
              <span className="truncate">Scalability Controls</span>
              {runtimeConfig?.emergency_dispatch_paused && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-200 text-rose-900 shrink-0">
                  PAUSED
                </span>
              )}
            </button>

            {/* Live WebSocket Stream Badge Button */}
            {isWsLive ? (
              <div
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold shadow-2xs cursor-default text-center min-w-0"
                title={lastTickAt ? `Live WebSocket Connected (Last Tick: ${lastTickAt.toLocaleTimeString()})` : 'Live WebSocket Connected'}
              >
                <Cast size={14} className="text-emerald-600 shrink-0" />
                <span className="truncate">Live Stream</span>
              </div>
            ) : (
              <div
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-default text-center min-w-0"
                title="WebSocket disconnected, polling fallback active"
              >
                <Cast size={14} className="text-slate-500 shrink-0" />
                <span className="truncate">Stream Offline</span>
              </div>
            )}

            {/* Auto-poll Toggle Box */}
            <label className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-2.5 sm:px-3 py-2.5 border border-slate-300 rounded-xl shadow-2xs hover:bg-slate-50 transition-colors text-center select-none min-w-0">
              <input
                id="admin-scheduled-autopoll"
                name="autopoll"
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer shrink-0"
              />
              <span className="flex items-center gap-1.5 truncate">
                <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse shrink-0' : 'text-slate-400 shrink-0'} />
                <span className="truncate">Auto-poll ({isWsLive ? '60s' : '15s'})</span>
              </span>
            </label>

            {/* Poll Now Action Button (High-contrast Indigo primary button matching design) */}
            <button
              type="button"
              onClick={onRefreshAll}
              disabled={isFetching}
              className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50 text-center min-w-0"
            >
              <RefreshCw
                size={14}
                strokeWidth={2.4}
                className={isFetching || isLoading ? 'animate-spin text-white shrink-0' : 'text-white shrink-0'}
              />
              <span className="truncate">{isFetching ? 'Polling…' : 'Poll Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
