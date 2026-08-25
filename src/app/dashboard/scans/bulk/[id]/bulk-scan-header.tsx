'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-header.tsx
// Authoritative Pentoolkit V2 Bulk Scan Header (Modern Telemetry UI)

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layers3,
  FileText,
  Target,
  Ban,
  RefreshCw,
  Wrench,
} from 'lucide-react';

export function StatusIndicator({
  status,
}: {
  status: 'completed' | 'running' | 'queued' | 'failed' | 'cancelled' | string;
}) {
  const s = (status || '').toLowerCase();

  if (s === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
        Completed
      </span>
    );
  }

  if (s === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
        Running
      </span>
    );
  }

  if (s === 'queued') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-sky-400 shadow-sm shadow-sky-400/50" />
        Queued
      </span>
    );
  }

  if (s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Failed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] shadow-2xs">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
    </span>
  );
}

interface BulkScanHeaderProps {
  bulkId: string;
  status: string;
  totalTargets: number;
  completedTargets: number;
  failedTargets: number;
  runningCount: number;
  findingsCount: number;
  tools: string[];
  isActive: boolean;
  completedPct: number;
  startedAt?: string | null;
  completedAt?: string | null;
  isFetching?: boolean;
  onRefresh?: () => void;
  onCancelClick: () => void;
}

export function BulkScanHeader({
  bulkId,
  status,
  totalTargets,
  tools,
  isActive,
  isFetching,
  onRefresh,
  onCancelClick,
}: BulkScanHeaderProps) {
  const router = useRouter();

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col gap-6">
      {/* Top row: Title + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Layers3 size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[30px] font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3.5 flex-wrap">
                <span>Bulk Scan Execution</span>
                <StatusIndicator status={status} />
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-[14.5px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-3 pt-0.5">
            <span className="text-[var(--text-secondary)] font-semibold">{bulkId}</span>
            <span>·</span>
            <span>{totalTargets} Target{totalTargets !== 1 ? 's' : ''}</span>
            <span>·</span>
            <span>{tools.length} Scanner{tools.length !== 1 ? 's' : ''}</span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 flex-wrap self-start lg:self-auto shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
              title="Refresh telemetry"
            >
              <RefreshCw
                size={15}
                strokeWidth={2.4}
                className={isFetching ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
              />
              <span>Refresh</span>
            </button>
          )}

          {status === 'completed' && (
            <button
              type="button"
              onClick={() => router.push(`/dashboard/scans/bulk/${bulkId}/report`)}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
            >
              <FileText size={15} strokeWidth={2.2} />
              <span>View Report</span>
            </button>
          )}

          <Link
            href="/dashboard/targets"
            className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] shadow-2xs transition-all no-underline"
          >
            <Target size={15} strokeWidth={2.2} />
            <span>View Targets</span>
          </Link>

          {isActive && (
            <button
              type="button"
              onClick={onCancelClick}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all shadow-2xs cursor-pointer"
            >
              <Ban size={15} strokeWidth={2.2} />
              <span>Cancel Scan</span>
            </button>
          )}
        </div>
      </div>

      {/* Tool Chips Row */}
      {tools.length > 0 && (
        <div className="flex items-center gap-2.5 pt-4 border-t border-[var(--border-subtle)] flex-wrap">
          <span className="text-[13px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5 mr-1">
            <Wrench size={14} className="text-indigo-400" />
            Active Tools:
          </span>
          {tools.map((t) => (
            <span
              key={t}
              className="px-3 py-1 rounded-lg text-xs sm:text-[13px] font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shadow-2xs"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
