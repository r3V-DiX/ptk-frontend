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
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <FolderArchive size={12} className="text-sky-400" /> Total Binaries
        </span>
        <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5">
          <CountUp target={overview?.total_assets ?? 0} />
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">across {overview?.distinct_orgs ?? 0} orgs</span>
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <Layers size={12} className="text-indigo-400" /> Total Audits
        </span>
        <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5">
          <CountUp target={overview?.total_audits ?? 0} />
        </div>
        <span className="text-[10px] text-emerald-400">{overview?.completed_audits ?? 0} passed</span>
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <Clock size={12} className="text-amber-400" /> In-Flight / Queue
        </span>
        <div className="text-xl font-bold text-amber-400 mt-1.5">
          <CountUp target={overview?.active_audits ?? 0} />
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">live celery workers</span>
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <AlertTriangle size={12} className="text-rose-400" /> Failed Audits
        </span>
        <div className="text-xl font-bold text-rose-400 mt-1.5">
          <CountUp target={overview?.failed_audits ?? 0} />
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">can retry / purge</span>
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <Key size={12} className="text-amber-400" /> Hardcoded Secrets
        </span>
        <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5">
          <CountUp target={overview?.total_secrets ?? 0} />
        </div>
        <span className="text-[10px] text-rose-400">{overview?.total_shadow_hashes ?? 0} root hashes</span>
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <Flame size={12} className="text-orange-400" /> Total CVEs
        </span>
        <div className="text-xl font-bold text-orange-400 mt-1.5">
          <CountUp target={overview?.total_cves ?? 0} />
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">{overview?.total_sbom_packages ?? 0} pkgs tracked</span>
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
          <HardDrive size={12} className="text-purple-400" /> Disk Footprint
        </span>
        <div className="text-xl font-bold text-purple-400 mt-1.5">
          {formatBytes(overview?.storage?.total_disk_bytes ?? 0)}
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">staging + workspaces</span>
      </div>
    </div>
  );
}
