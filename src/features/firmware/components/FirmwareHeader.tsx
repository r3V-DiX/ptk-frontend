'use client';

import React from 'react';
import { Cpu, RefreshCw, Plus, ShieldCheck } from 'lucide-react';

import type { FirmwareAsset } from '../types';

interface FirmwareHeaderProps {
  onUploadClick: () => void;
  onRefresh?: () => void;
  loading?: boolean;
  assets?: FirmwareAsset[];
  error?: string | null;
  statusBadge?: {
    label: string;
    badgeClass: string;
    dotClass: string;
    title?: string;
  };
}

export function FirmwareHeader({
  onUploadClick,
  onRefresh,
  loading,
  assets,
  error,
  statusBadge,
}: FirmwareHeaderProps) {
  const resolveStatus = () => {
    if (statusBadge) return statusBadge;

    if (loading) {
      return {
        label: 'Loading...',
        badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]',
        dotClass: 'bg-indigo-500 animate-pulse',
        title: 'Loading firmware assets...',
      };
    }

    if (error) {
      return {
        label: 'Unavailable',
        badgeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
        dotClass: 'bg-rose-400 shadow-sm shadow-rose-400/50',
        title: error,
      };
    }

    if (assets !== undefined) {
      if (assets.length === 0) {
        return {
          label: 'No Assets',
          badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]',
          dotClass: 'bg-[var(--text-muted)]',
          title: 'No firmware binary assets registered in the vault',
        };
      }

      const auditedCount = assets.filter((a) => !!a.last_audit_id).length;
      const unscannedCount = assets.length - auditedCount;

      if (unscannedCount === 0) {
        return {
          label: 'Ready',
          badgeClass: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20',
          dotClass: 'bg-emerald-500 shadow-sm shadow-emerald-500/50',
          title: `${assets.length} firmware ${assets.length === 1 ? 'asset' : 'assets'} analyzed and ready`,
        };
      }

      if (auditedCount === 0) {
        return {
          label: `${assets.length} Unscanned`,
          badgeClass: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
          dotClass: 'bg-amber-400 shadow-sm shadow-amber-400/50',
          title: `${assets.length} firmware ${assets.length === 1 ? 'asset' : 'assets'} awaiting initial audit`,
        };
      }

      return {
        label: `${auditedCount}/${assets.length} Audited`,
        badgeClass: 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30',
        dotClass: 'bg-indigo-400 shadow-sm shadow-indigo-400/50',
        title: `${auditedCount} of ${assets.length} firmware assets audited`,
      };
    }

    // Default fallback if assets prop is omitted
    return {
      label: 'Ready',
      badgeClass: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20',
      dotClass: 'bg-emerald-500 shadow-sm shadow-emerald-500/50',
      title: 'Firmware analysis engine ready',
    };
  };

  const status = resolveStatus();

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
            <Cpu size={20} strokeWidth={2.4} />
          </div>
          <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
            Firmware Lab
          </h1>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shadow-2xs ${status.badgeClass}`}
            title={status.title}
          >
            <span className={`size-2 rounded-full ${status.dotClass}`} />
            {status.label}
          </span>
        </div>

        <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
          Scan firmware images, check exploit mitigations, detect secrets, and generate SBOM reports.
        </p>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh assets and metrics"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>
        )}
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
        >
          <Plus size={15} strokeWidth={2.5} />
          <span>Upload Firmware</span>
        </button>
      </div>
    </div>
  );
}

