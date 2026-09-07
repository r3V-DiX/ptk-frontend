// Path: src/app/admin/firmware/_components/FirmwareSystemTab.tsx
'use client';

import React from 'react';
import { Terminal, CheckCircle2, AlertTriangle, Database, Server, Trash2, HardDrive, Cpu, ShieldCheck } from 'lucide-react';
import type { PlatformFirmwareSystemStatus } from '@/features/platform-admin/types';

interface FirmwareSystemTabProps {
  systemStatus?: PlatformFirmwareSystemStatus;
  formatBytes: (bytes: number) => string;
  onOpenJanitor: () => void;
}

export function FirmwareSystemTab({
  systemStatus,
  formatBytes,
  onOpenJanitor,
}: FirmwareSystemTabProps) {
  const toolDefinitions = [
    { key: 'binwalk', label: 'binwalk' },
    { key: 'unsquashfs', label: 'unsquashfs' },
    { key: 'sasquatch', label: 'sasquatch' },
    { key: 'ubi_reader', label: 'ubi_reader' },
    { key: 'jefferson', label: 'jefferson' },
    { key: 'cramfs', label: 'cramfsck', aliases: ['cramfs', 'cramfsck'] },
    { key: 'checksec', label: 'checksec' },
    { key: 'trivy', label: 'trivy' },
    { key: 'sevenzip', label: '7z', aliases: ['7z', 'sevenzip'] },
    { key: 'cpio', label: 'cpio' },
    { key: 'tar', label: 'tar' },
  ];

  const checkIsAvailable = (tool: { key: string; label: string; aliases?: string[] }) => {
    const availList = systemStatus?.extractors?.available || [];
    if (availList.includes(tool.key) || availList.includes(tool.label)) return true;
    if (tool.aliases?.some(a => availList.includes(a))) return true;
    const rawCap = systemStatus?.extractors as unknown as Record<string, unknown> | undefined;
    if (rawCap?.[`${tool.key}_available`] === true) return true;
    return false;
  };

  const availableCount = toolDefinitions.filter(checkIsAvailable).length;

  const freeStorageBytes = systemStatus?.storage?.volume_free_bytes ?? 0;
  const totalStorageVolBytes = systemStatus?.storage?.volume_total_bytes ?? 0;
  const usedStorageVolBytes = Math.max(0, totalStorageVolBytes - freeStorageBytes);
  const volPct = totalStorageVolBytes > 0 ? Math.round((usedStorageVolBytes / totalStorageVolBytes) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* ── 1. Host Extraction & Analysis Engine (System Health Section Style) ── */}
      <section aria-labelledby="extractors-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="extractors-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500" />
            Host Extraction &amp; Analysis Tool Matrix
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
            Binary Unpacking Engine
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <Terminal size={18} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Native Extractor Subsystems</h3>
                <span className="text-xs text-[var(--text-muted)] font-mono">
                  {availableCount} of {toolDefinitions.length} utilities verified on host path
                </span>
              </div>
            </div>

            {availableCount === toolDefinitions.length ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
                <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                All Extractors Operational
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                Partial Fallbacks Active ({availableCount}/{toolDefinitions.length})
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {toolDefinitions.map((tool) => {
              const isAvail = checkIsAvailable(tool);
              return (
                <div
                  key={tool.key}
                  className={`p-3 rounded-xl border flex flex-col justify-between gap-1.5 transition-all ${
                    isAvail
                      ? 'bg-[var(--bg-elevated)]/60 border-[var(--border-subtle)] hover:border-emerald-500/40'
                      : 'bg-rose-500/5 border-rose-500/20 hover:border-rose-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{tool.label}</span>
                    <span className={`size-2 rounded-full ${isAvail ? 'bg-emerald-400 shadow-xs shadow-emerald-400/50' : 'bg-rose-400'}`} />
                  </div>
                  <span className={`text-[10px] font-mono font-semibold uppercase ${isAvail ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isAvail ? 'Online' : 'Missing'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 2. Storage Volumes & Filesystem Telemetry ──────────────────────── */}
      <section aria-labelledby="storage-volumes-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="storage-volumes-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-purple-500" />
            Storage Volumes &amp; Filesystem Utilization
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
            Physical Storage Partition
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Host Volume Capacity Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                  <HardDrive size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Volume Capacity</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Partition disk pool</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                {totalStorageVolBytes > 0 ? formatBytes(totalStorageVolBytes) : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {volPct}%
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Free: <strong className="text-emerald-400">{formatBytes(freeStorageBytes)}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500 shadow-sm shadow-purple-500/50"
                  style={{ width: `${Math.min(100, Math.max(5, volPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Status</span>
              <span className="text-emerald-400 font-bold">● Storage Volume Mounted</span>
            </div>
          </div>

          {/* Persistent Binary Storage Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Database size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Storage Blobs</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Persistent raw uploads</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                /tmp/storage
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-indigo-400 tabular-nums mb-1">
                {formatBytes(systemStatus?.storage?.storage_used_bytes ?? 0)}
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0">
                Retains encrypted/compressed binary images and resumable chunk staging fragments.
              </p>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Path Integrity</span>
              <span className="text-emerald-400 font-semibold">Verified</span>
            </div>
          </div>

          {/* Ephemeral Extraction Workspaces Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <Server size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Workspaces</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Unpacked RootFS trees</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                24h TTL
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-cyan-400 tabular-nums mb-1">
                {formatBytes(systemStatus?.storage?.workspace_used_bytes ?? 0)}
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0">
                Ephemeral unpacked file systems for ELF checksec, secret scans, and interactive triage.
              </p>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Auto-Prune</span>
              <span className="text-indigo-400 font-semibold">Active</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Retention Policies & Janitor Trigger Console ────────────────── */}
      <div className="p-5 sm:p-6 rounded-2xl border border-rose-500/20 bg-rose-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-2xs">
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2 m-0">
            <Trash2 size={16} /> Storage Reclaim &amp; Lifecycle Janitor Console
          </h4>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0">
            Enforces TTL policies across all tenant directories. Purges expired rootfs workspaces older than 24h,
            prunes abandoned chunk upload fragments, and deletes unindexed disk orphans.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenJanitor}
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 transition-all shadow-md shadow-rose-500/20 shrink-0 cursor-pointer"
        >
          Run Janitor Cycle
        </button>
      </div>
    </div>
  );
}

