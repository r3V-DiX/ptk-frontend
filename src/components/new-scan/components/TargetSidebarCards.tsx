// Path: src/components/new-scan/components/TargetSidebarCards.tsx
// Authoritative Pentoolkit V2 Scope Summary, Validation & Guidance Sidebar (Matching Reference Design)

'use client';

import React from 'react';
import {
  BarChart2,
  CheckCircle2,
  AlertCircle,
  Info,
} from 'lucide-react';
import type { TargetType } from './TargetStep';

interface TargetSidebarCardsProps {
  targetCount: number;
  assetTypeLabel: string;
  estimatedAssets: string;
  isValid: boolean;
}

export function TargetSidebarCards({
  targetCount,
  assetTypeLabel,
  estimatedAssets,
  isValid,
}: TargetSidebarCardsProps) {
  return (
    <div className="space-y-4 w-full">
      {/* ── 1. Scope Summary Card ─────────────────────────────────────── */}
      <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center shrink-0">
            <BarChart2 size={16} strokeWidth={2.2} />
          </div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
            Scope Summary
          </h3>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
            <span className="text-[var(--text-muted)] font-medium">Targets</span>
            <span className="font-mono font-bold text-sm text-[var(--text-primary)]">
              {targetCount}
            </span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
            <span className="text-[var(--text-muted)] font-medium">Asset Type</span>
            <span className="font-mono font-medium text-[var(--text-secondary)]">
              {targetCount > 0 ? assetTypeLabel : '—'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-[var(--text-muted)] font-medium">Estimated Assets</span>
            <span className="font-mono font-medium text-[var(--text-secondary)]">
              {targetCount > 0 ? estimatedAssets : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Validation Card ────────────────────────────────────────── */}
      <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold">
          {isValid ? (
            <>
              <CheckCircle2 size={16} className="text-emerald-500 stroke-[2.5]" />
              <span className="text-emerald-500">Validation Passed</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={16} className="text-[var(--text-muted)]" />
              <span className="text-[var(--text-primary)]">Validation</span>
            </>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0">
          {isValid
            ? `Scope validated: ${targetCount} target${targetCount > 1 ? 's' : ''} ready for scan profiling.`
            : 'Enter at least one target to continue.'}
        </p>
      </div>

      {/* ── 3. How It Works Guidance Card ─────────────────────────────── */}
      <div className="p-5 sm:p-6 rounded-3xl border border-indigo-500/20 bg-indigo-500/[0.03] shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
          <Info size={16} className="text-indigo-400" />
          <span>How it works</span>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
          Pentoolkit will discover and assess all in-scope assets based on the targets you provide.
        </p>
      </div>
    </div>
  );
}
