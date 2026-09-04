'use client';

import React from 'react';
import { Cpu, UploadSimple, ShieldWarning, ArrowsClockwise } from '@phosphor-icons/react';

interface FirmwareHeaderProps {
  onUploadClick: () => void;
  onRefresh?: () => void;
  loading?: boolean;
}

export function FirmwareHeader({ onUploadClick, onRefresh, loading }: FirmwareHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
          <Cpu size={22} weight="duotone" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">IoT & Firmware Security Lab</h1>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Static & SBOM Engine
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Static binary analysis, block entropy mapping, exploit mitigations audit, and automated SBOM generation.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={loading}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors disabled:opacity-50"
            title="Refresh assets and metrics"
          >
            <ArrowsClockwise size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        )}
        <button
          onClick={onUploadClick}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-medium rounded-lg shadow-sm hover:shadow transition-all"
        >
          <UploadSimple size={18} weight="bold" />
          <span>Upload Firmware</span>
        </button>
      </div>
    </div>
  );
}
