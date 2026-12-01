'use client';

import React from 'react';
import { Cpu, RefreshCw, Plus, ShieldCheck } from 'lucide-react';

import type { FirmwareAsset } from '../types';
import { StatusBadge, type StatusKind } from '@/components/ui/status/StatusBadge';

interface FirmwareHeaderProps {
  onUploadClick: () => void;
  onRefresh?: () => void;
  loading?: boolean;
  assets?: FirmwareAsset[];
  error?: string | null;
  statusBadge?: {
    label: string;
    kind: StatusKind;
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
  const resolveStatus = (): NonNullable<FirmwareHeaderProps['statusBadge']> => {
    if (statusBadge) return statusBadge;

    if (loading) {
      return {
        label: 'Loading...',
        kind: 'running',
        title: 'Loading firmware assets...',
      };
    }

    if (error) {
      return {
        label: 'Unavailable',
        kind: 'failed',
        title: error,
      };
    }

    if (assets !== undefined) {
      if (assets.length === 0) {
        return {
          label: 'No Assets',
          kind: 'pending',
          title: 'No firmware binary assets registered in the vault',
        };
      }

      const auditedCount = assets.filter((a) => !!a.last_audit_id).length;
      const unscannedCount = assets.length - auditedCount;

      if (unscannedCount === 0) {
        return {
          label: 'Ready',
          kind: 'completed',
          title: `${assets.length} firmware ${assets.length === 1 ? 'asset' : 'assets'} analyzed and ready`,
        };
      }

      if (auditedCount === 0) {
        return {
          label: `${assets.length} Unscanned`,
          kind: 'warning',
          title: `${assets.length} firmware ${assets.length === 1 ? 'asset' : 'assets'} awaiting initial audit`,
        };
      }

      return {
        label: `${auditedCount}/${assets.length} Audited`,
        kind: 'pending',
        title: `${auditedCount} of ${assets.length} firmware assets audited`,
      };
    }

    // Default fallback if assets prop is omitted
    return {
      label: 'Ready',
      kind: 'completed',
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

          <span title={status.title}>
            <StatusBadge kind={status.kind} label={status.label} />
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

