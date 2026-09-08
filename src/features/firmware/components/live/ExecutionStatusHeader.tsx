'use client';

import React from 'react';
import {
  Server,
  Loader2,
  Clock,
  Zap,
  Sparkles,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import type { FirmwareAudit } from '../../types';
import { STAGES, getStageStatus } from './liveExecutionUtils';

interface ExecutionStatusHeaderProps {
  audit: FirmwareAudit | null;
  isStreaming: boolean;
  elapsedSeconds: number;
  progress: number;
  currentStageName: string;
  connectionMode?: 'ws' | 'sse' | 'polling' | 'idle';
}

export function ExecutionStatusHeader({
  audit,
  isStreaming,
  elapsedSeconds,
  progress,
  currentStageName,
  connectionMode = 'ws',
}: ExecutionStatusHeaderProps) {
  const isCompleted = audit?.status === 'completed';
  const isFailed = audit?.status === 'failed';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-sm space-y-6">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 shadow-2xs">
              <Server size={12} className="text-indigo-400" />
              <span>CELERY QUEUE: scans.firmware</span>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border shadow-2xs ${
                isCompleted
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                  : isFailed
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                  : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25'
              }`}
            >
              <span className="relative flex size-2">
                {!isCompleted && !isFailed && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full size-2 ${
                    isCompleted ? 'bg-emerald-400' : isFailed ? 'bg-rose-400' : 'bg-cyan-400'
                  }`}
                />
              </span>
              <span>
                {isCompleted
                  ? 'AUDIT COMPLETE'
                  : isFailed
                  ? 'AUDIT FAILED'
                  : connectionMode === 'ws'
                  ? 'WEBSOCKET (LIVE)'
                  : connectionMode === 'sse'
                  ? 'SSE (LIVE)'
                  : isStreaming
                  ? 'LIVE STREAM'
                  : 'POLLING (FALLBACK)'}
              </span>
            </div>

            <span className="text-xs font-mono text-[var(--text-muted)]">
              Status: <strong className="uppercase text-indigo-400 font-bold">{audit?.status || 'RUNNING'}</strong>
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3">
            <span>{currentStageName}</span>
            {!isCompleted && !isFailed && (
              <Loader2 size={20} className="animate-spin text-indigo-400 shrink-0" />
            )}
          </h2>

          <p className="text-xs text-[var(--text-muted)] font-mono m-0 flex items-center gap-2 flex-wrap">
            <span>Audit ID: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.id}</strong></span>
            <span>•</span>
            <span>Asset: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.asset_id}</strong></span>
            <span>•</span>
            <span>Sandbox Isolation: <strong className="text-emerald-400 font-semibold">Active</strong></span>
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 flex-wrap">
          <div className="flex items-center gap-3 bg-[var(--bg-elevated)] px-4 py-2.5 rounded-xl border border-[var(--border-default)] shadow-2xs">
            <Clock
              size={16}
              className={isCompleted ? 'text-emerald-400' : 'text-indigo-400 animate-spin'}
              style={{ animationDuration: '6s' }}
            />
            <div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">Elapsed Time</span>
              <span className="text-sm font-mono font-bold text-[var(--text-primary)] tabular-nums">
                {audit?.duration_seconds ? `${audit.duration_seconds.toFixed(1)}s` : `${elapsedSeconds}s`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-[var(--bg-elevated)] px-4 py-2.5 rounded-xl border border-[var(--border-default)] shadow-2xs">
            <Zap size={16} className="text-cyan-400" />
            <div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">Pipeline Progress</span>
              <span className="text-sm font-mono font-bold text-indigo-400 tabular-nums">
                {progress}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[var(--text-secondary)] font-semibold flex items-center gap-1.5">
            <Sparkles size={13} className="text-indigo-400" />
            Automated Decompilation &amp; Security Probing Engine
          </span>
          <span className="text-indigo-400 font-bold text-sm font-mono">{progress}% Complete</span>
        </div>

        <div className="h-3 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-400 transition-all duration-500 shadow-sm shadow-indigo-500/50 relative"
            style={{ width: `${Math.max(5, progress)}%` }}
          >
            <div className="absolute inset-0 bg-white/20 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Visual Stage Pipeline Ribbon */}
      <div className="pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 text-[11px] font-mono scrollbar-thin">
          {STAGES.map((s, idx) => {
            const status = getStageStatus(s, audit, progress);
            const isLast = idx === STAGES.length - 1;
            return (
              <React.Fragment key={s.id}>
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border shrink-0 transition-all ${
                    status === 'completed'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 font-bold shadow-2xs'
                      : status === 'active'
                      ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40 ring-2 ring-indigo-500/20 font-bold animate-pulse shadow-md'
                      : 'bg-[var(--bg-elevated)]/50 text-[var(--text-muted)] border-[var(--border-subtle)] opacity-70'
                  }`}
                >
                  {status === 'completed' ? (
                    <CheckCircle2 size={13} className="text-emerald-400" />
                  ) : status === 'active' ? (
                    <Loader2 size={13} className="animate-spin text-indigo-400" />
                  ) : (
                    <span className="size-2 rounded-full bg-[var(--text-muted)]/40" />
                  )}
                  <span>{s.shortName}</span>
                </div>
                {!isLast && (
                  <ChevronRight size={14} className="text-[var(--text-muted)]/40 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
