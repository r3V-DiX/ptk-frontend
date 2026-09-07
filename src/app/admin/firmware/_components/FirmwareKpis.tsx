// Path: src/app/admin/firmware/_components/FirmwareKpis.tsx
'use client';

import React from 'react';
import {
  FolderArchive,
  Layers,
  Clock,
  AlertTriangle,
  Key,
  Flame,
  HardDrive,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import type { PlatformFirmwareOverview } from '@/features/platform-admin/types';

interface FirmwareKpisProps {
  overview?: PlatformFirmwareOverview;
  formatBytes: (bytes: number) => string;
}

export function FirmwareKpis({ overview, formatBytes }: FirmwareKpisProps) {
  const totalAudits = overview?.total_audits ?? 0;
  const completedAudits = overview?.completed_audits ?? 0;
  const activeAudits = overview?.active_audits ?? 0;
  const failedAudits = overview?.failed_audits ?? 0;

  const successRate = totalAudits > 0 ? Math.round((completedAudits / totalAudits) * 100) : 100;
  const diskBytes = overview?.storage?.total_disk_bytes ?? 0;
  const dbBytes = overview?.storage?.db_recorded_bytes ?? 0;

  return (
    <section aria-labelledby="firmware-telemetry-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="firmware-telemetry-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Cluster Execution Telemetry &amp; Operational Metrics
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Fleet Execution Matrix
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. Assets & Organizations Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <FolderArchive size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Firmware Binaries</span>
                <span className="text-[11px] text-[var(--text-muted)]">Global asset catalog</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {overview?.distinct_orgs ?? 0} Orgs
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                <CountUp target={overview?.total_assets ?? 0} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Avg Security: <strong className="text-emerald-400">{overview?.average_security_score ?? 100}%</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50"
                style={{ width: `${Math.min(100, Math.max(8, (overview?.total_assets ?? 0) > 0 ? 100 : 0))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Avg Risk: <strong className="text-amber-400">{overview?.average_risk_score ?? 0}</strong></span>
            <span className="text-emerald-500 font-bold">● Multi-Tenant Active</span>
          </div>
        </div>

        {/* 2. Audit Execution & Worker Queue Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                <Layers size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Audit Pipeline</span>
                <span className="text-[11px] text-[var(--text-muted)]">Worker fleet runs</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {successRate}% Passed
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                <CountUp target={totalAudits} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                In-Flight: <strong className="text-amber-400">{activeAudits}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  failedAudits > 0
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                    : 'bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50'
                }`}
                style={{ width: `${Math.min(100, Math.max(5, successRate))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Completed: <strong className="text-emerald-400">{completedAudits}</strong></span>
            <span>Failed: <strong className={failedAudits > 0 ? 'text-rose-400' : 'text-[var(--text-muted)]'}>{failedAudits}</strong></span>
          </div>
        </div>

        {/* 3. High-Impact Findings & Secrets Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                <Key size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Hardcoded Secrets</span>
                <span className="text-[11px] text-[var(--text-muted)]">Leaked keys &amp; hashes</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {overview?.total_cves ?? 0} CVEs
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums">
                <CountUp target={overview?.total_secrets ?? 0} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Shadow Hashes: <strong className="text-rose-400">{overview?.total_shadow_hashes ?? 0}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-rose-500 shadow-sm shadow-amber-500/50"
                style={{ width: `${Math.min(100, Math.max(10, ((overview?.total_secrets ?? 0) / 50) * 100))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Private Keys: <strong className="text-rose-400">{overview?.total_private_keys ?? 0}</strong></span>
            <span>Total Findings: <strong className="text-[var(--text-secondary)]">{overview?.total_findings ?? 0}</strong></span>
          </div>
        </div>

        {/* 4. Storage & Filesystem Footprint Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                <HardDrive size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Storage Footprint</span>
                <span className="text-[11px] text-[var(--text-muted)]">Disk consumption</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
              {overview?.total_sbom_packages ?? 0} Packages
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-purple-400 tabular-nums">
                {formatBytes(diskBytes)}
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                DB Blobs: <strong className="text-[var(--text-secondary)]">{formatBytes(dbBytes)}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500 shadow-sm shadow-purple-500/50 w-full"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Staging: <strong className="text-[var(--text-secondary)]">{formatBytes(overview?.storage?.storage_size_bytes ?? 0)}</strong></span>
            <span>Workspaces: <strong className="text-[var(--text-secondary)]">{formatBytes(overview?.storage?.workspace_size_bytes ?? 0)}</strong></span>
          </div>
        </div>
      </div>
    </section>
  );
}

