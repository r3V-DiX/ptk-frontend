'use client';
// src/features/scans/components/RescanChoiceModal.tsx
// Modal presented when a user initiates a rescan on a target that belongs to another workspace profile.
// Prevents accidental cross-tenant quota attribution and gives explicit choice:
// 1. Switch profile to the scan's workspace and run there (consolidates history + uses owner quota)
// 2. Run new scan in current active workspace (uses active profile quota + separate history)

import React, { useEffect } from 'react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  X,
  RefreshCw,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

interface Props {
  open: boolean;
  scanTarget: string;
  scanOrgName: string;
  activeOrgName: string;
  loading?: boolean;
  onClose: () => void;
  onRescanInScanOrg: () => void;
  onRescanInActiveOrg: () => void;
}

export default function RescanChoiceModal({
  open,
  scanTarget,
  scanOrgName,
  activeOrgName,
  loading = false,
  onClose,
  onRescanInScanOrg,
  onRescanInActiveOrg,
}: Props) {
  const trapRef = useFocusTrap(open);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose, loading]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      onClick={() => {
        if (!loading) onClose();
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md transition-all duration-200"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rescan-choice-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col transition-all transform duration-200 animate-in fade-in zoom-in-95 p-6 sm:p-7 space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl flex items-center justify-center shrink-0 border bg-indigo-500/10 text-indigo-400 border-indigo-500/20">
              <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
            </div>
            <div>
              <h2
                id="rescan-choice-title"
                className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] m-0"
              >
                Run New Scan
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono">
                {scanTarget}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Notice Context Banner */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 flex items-start gap-3">
          <AlertCircle size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
            This target was originally scanned under{' '}
            <strong className="text-[var(--text-primary)] font-semibold">{scanOrgName}</strong>,
            but your current active profile is{' '}
            <strong className="text-[var(--text-primary)] font-semibold">{activeOrgName}</strong>.
            Choose how you would like to run this rescan:
          </div>
        </div>

        {/* Option Choices */}
        <div className="space-y-3">
          {/* Option 1: Recommended - Switch and Rescan */}
          <div
            onClick={() => {
              if (!loading) onRescanInScanOrg();
            }}
            className={`group relative p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/5 hover:bg-indigo-500/10 hover:border-indigo-500/50 transition-all cursor-pointer flex flex-col gap-2.5 ${
              loading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400 bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 rounded-md">
                  <Sparkles size={12} />
                  Recommended
                </span>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Uses <strong className="text-[var(--text-secondary)]">{scanOrgName}</strong> quota
                </span>
              </div>
              <ArrowRight
                size={16}
                className="text-indigo-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
              />
            </div>

            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                Switch & Rescan in {scanOrgName}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1 leading-normal">
                Switches your active workspace to {scanOrgName}, keeps scan history consolidated,
                and attributes scan quota to the original profile.
              </div>
            </div>
          </div>

          {/* Option 2: Rescan in Active Org */}
          <div
            onClick={() => {
              if (!loading) onRescanInActiveOrg();
            }}
            className={`group relative p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition-all cursor-pointer flex flex-col gap-2.5 ${
              loading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Uses <strong className="text-[var(--text-secondary)]">{activeOrgName}</strong> quota
              </span>
              <ArrowRight
                size={16}
                className="text-[var(--text-muted)] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
              />
            </div>

            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                Rescan in {activeOrgName}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1 leading-normal">
                Runs a brand new scan under {activeOrgName}. Quota is deducted from {activeOrgName},
                and the existing scan in {scanOrgName} remains untouched.
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
