// Path: src/components/new-scan/components/TargetSidebarCards.tsx
// Authoritative Pentoolkit V2 Scope Intelligence & Pre-Flight Validation Sidebar

'use client';

import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Info,
  Crosshair,
  Layers,
  Lock,
  Globe,
  Radio,
} from 'lucide-react';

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
    <div className="w-full flex flex-col gap-4 text-[var(--text-primary)]">
      {/* ── Unified Scope Intelligence & Readiness Card ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-2xs flex flex-col gap-4">
        {/* Header with Live Status Pill */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-primary-text)] shrink-0 shadow-2xs">
              <Crosshair size={16} />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 leading-tight">
                Scope Intelligence
              </h3>
              <span className="text-[11px] text-[var(--text-muted)] font-normal">
                Pre-flight readiness
              </span>
            </div>
          </div>

          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border flex items-center gap-1.5 ${
              isValid
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]'
            }`}
          >
            {isValid ? (
              <>
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Scope Validated</span>
              </>
            ) : (
              <>
                <span className="size-1.5 rounded-full bg-[var(--text-muted)]" />
                <span>Awaiting Target</span>
              </>
            )}
          </span>
        </div>

        {/* Scope Telemetry Metrics */}
        <div className="flex flex-col divide-y divide-[var(--border-subtle)] text-xs">
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[var(--text-secondary)] font-medium">Target Count</span>
            <span className="font-mono font-bold text-[var(--text-primary)]">
              {targetCount}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[var(--text-secondary)] font-medium">Detected Asset Type</span>
            <span className="font-mono font-semibold text-[var(--accent-primary-text)]">
              {targetCount > 0 ? assetTypeLabel : '—'}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[var(--text-secondary)] font-medium">Estimated Coverage</span>
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {targetCount > 0 ? estimatedAssets : '—'}
            </span>
          </div>
        </div>

        {/* Pre-flight Guidance State Banner */}
        <div
          className={`p-3.5 rounded-xl border flex items-start gap-2.5 transition-all ${
            isValid
              ? 'bg-[var(--bg-elevated)] border-[var(--accent-border)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
          }`}
        >
          {isValid ? (
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <Info size={16} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="m-0 font-medium text-[var(--text-primary)] leading-snug">
              {isValid ? 'Ready for scan profiling' : 'Target input required'}
            </p>
            <p className="m-0 mt-1 text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {isValid
                ? `Valid ${assetTypeLabel.toLowerCase()} scope. Proceed to Step 2 to configure scan depth and automated detection tools.`
                : 'Enter a domain, IP address, CIDR subnet, or web URL on the left to unlock scan profiles.'}
            </p>
          </div>
        </div>

        {/* Security & Scope Boundaries */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Assessment Boundaries
          </span>
          <div className="flex flex-col gap-1.5 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-2">
              <Lock size={12} className="text-[var(--accent-primary)] shrink-0" />
              <span className="text-[11px]">Strict in-scope assessment only</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe size={12} className="text-[var(--accent-primary)] shrink-0" />
              <span className="text-[11px]">Non-destructive discovery by default</span>
            </div>
            <div className="flex items-center gap-2">
              <Radio size={12} className="text-[var(--accent-primary)] shrink-0" />
              <span className="text-[11px]">Real-time audit logging &amp; telemetry</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
