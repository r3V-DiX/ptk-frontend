// Path: src/app/admin/firmware/_components/FirmwareSystemTab.tsx
'use client';

import React from 'react';
import { Terminal, CheckCircle2, AlertTriangle, Database, Server, Trash2 } from 'lucide-react';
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
  return (
    <div className="space-y-6">
      {/* Extractor Tool Health Matrix */}
      <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Terminal size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Host Extraction & Analysis Binaries
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Status of host system utilities required by the firmware unpack pipeline.
              </p>
            </div>
          </div>

          {systemStatus?.extractors?.all_ready ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 size={13} /> All Extractors Active
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
              <AlertTriangle size={13} /> Partial Dependencies
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
          {['binwalk', 'unsquashfs', 'sasquatch', 'ubi_reader', 'jefferson', 'cramfsck', 'checksec', 'trivy', '7z', 'cpio', 'tar'].map(
            (tool) => {
              const isAvail = systemStatus?.extractors?.available?.includes(tool);
              return (
                <div
                  key={tool}
                  className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                    isAvail
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-500/5 border-zinc-500/20 text-zinc-400'
                  }`}
                >
                  <span className="font-mono text-xs font-bold">{tool}</span>
                  <span className="text-[10px] uppercase font-semibold">
                    {isAvail ? 'Available' : 'Missing / Fallback'}
                  </span>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Storage Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-3">
          <div className="flex items-center gap-2.5 text-[var(--text-primary)] font-bold text-sm">
            <Database size={17} className="text-purple-400" />
            Persistent Storage Root (`/tmp/ptk_firmware/storage`)
          </div>
          <div className="text-2xl font-black text-purple-400 font-mono">
            {formatBytes(systemStatus?.storage?.storage_used_bytes ?? 0)}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Holds persistent customer-uploaded firmware binaries and chunk staging fragments (.chunks).
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-3">
          <div className="flex items-center gap-2.5 text-[var(--text-primary)] font-bold text-sm">
            <Server size={17} className="text-indigo-400" />
            Ephemeral Extraction Workspaces (`/tmp/ptk_firmware/workspaces`)
          </div>
          <div className="text-2xl font-black text-indigo-400 font-mono">
            {formatBytes(systemStatus?.storage?.workspace_used_bytes ?? 0)}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Raw unpacked SquashFS/UBI root filesystems. Retained for 24h before automatic workspace janitor purge.
          </p>
        </div>
      </div>

      {/* Retention Policies & Janitor Trigger Console */}
      <div className="p-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2">
              <Trash2 size={16} /> Storage Reclaim & Lifecycle Maintenance Console
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Enforces TTL policies across all tenant directories. Purges expired rootfs workspaces older than 24h,
              prunes abandoned chunk upload fragments, and deletes unindexed disk orphans.
            </p>
          </div>

          <button
            onClick={onOpenJanitor}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 transition-colors shadow-sm shrink-0"
          >
            Trigger Janitor Cycle
          </button>
        </div>
      </div>
    </div>
  );
}
