'use client';

import React from 'react';
import {
  Trash2,
  AlertTriangle,
  Loader2,
  Lock,
  Cpu,
  FileCode,
  ShieldAlert,
  HardDrive,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { FirmwareModalWrapper } from './FirmwareModalWrapper';

interface FirmwareConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isPending?: boolean;
  title?: string;
  description?: string;
  itemName?: string;
  itemSubtitle?: string;
  architecture?: string;
  fileSize?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  consequences?: string[];
  error?: string | null;
}

const DEFAULT_CONSEQUENCES = [
  'Permanent rootfs extraction sandbox purge from NVMe storage',
  'Removes all CVE vulnerability mappings & SBOM package records',
  'Deletes checksec binary exploit mitigation benchmarks (PIE, NX, RELRO, Canaries)',
  'Clears all extracted entropy profiles & secret entropy hashes',
];

export function FirmwareConfirmModal({
  open,
  onClose,
  onConfirm,
  isPending = false,
  title = 'Delete Firmware Binary & Audits',
  description = 'Permanently delete this firmware image from the secure vault. All associated rootfs workspaces, checksec mitigations, CVE SBOM records, and compliance evaluation findings will also be purged.',
  itemName,
  itemSubtitle,
  architecture,
  fileSize,
  confirmLabel = 'Delete Permanently',
  cancelLabel = 'Cancel',
  variant = 'danger',
  consequences = DEFAULT_CONSEQUENCES,
  error,
}: FirmwareConfirmModalProps) {
  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  return (
    <FirmwareModalWrapper
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Irreversible Cryptographic & Storage Action"
      badgeLabel={isDanger ? 'Destructive Action' : isWarning ? 'Confirmation Required' : 'Action Notice'}
      badgeVariant={variant}
      icon={
        isDanger ? (
          <Trash2 size={22} strokeWidth={2} />
        ) : (
          <AlertTriangle size={22} strokeWidth={2} />
        )
      }
      isPending={isPending}
      maxWidth="lg"
    >
      {/* ── 1. Target Asset Information Card ───────────────────────── */}
      {itemName && (
        <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <FileCode size={12} className="text-rose-400" />
              <span>Target Firmware Image</span>
            </span>
            {architecture && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                {architecture}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <HardDrive size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-mono font-bold text-sm text-[var(--text-primary)] truncate" title={itemName}>
                {itemName}
              </div>
              {itemSubtitle && (
                <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {itemSubtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── 2. Warning Description Box ─────────────────────────────── */}
      <div
        className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
          isDanger
            ? 'bg-rose-500/10 border-rose-500/25 text-rose-300'
            : isWarning
            ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
            : 'bg-indigo-500/10 border-indigo-500/25 text-indigo-300'
        }`}
      >
        <ShieldAlert size={18} className="shrink-0 mt-0.5 text-rose-400" />
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
          {description}
        </p>
      </div>

      {/* ── Optional Error Banner ───────────────────────────────────── */}
      {error && (
        <div className="p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
          <AlertTriangle size={16} className="text-rose-400 shrink-0" />
          <span className="font-semibold leading-relaxed">{error}</span>
        </div>
      )}

      {/* ── 3. Structured Consequences Checklist ────────────────────── */}
      {consequences && consequences.length > 0 && (
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 space-y-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
            What will be permanently purged:
          </span>
          <div className="space-y-1.5">
            {consequences.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                <span className="text-rose-400 font-bold leading-tight mt-0.5">•</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 4. Action Buttons ───────────────────────────────────────── */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="px-5 py-2.5 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl text-white transition-all shadow-md cursor-pointer disabled:opacity-50 ${
              isDanger
                ? 'bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-red-500 shadow-rose-600/30'
                : 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/30'
            }`}
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Purging Binary &amp; Data...</span>
              </>
            ) : (
              <>
                <Trash2 size={14} strokeWidth={2.4} />
                <span>{confirmLabel}</span>
              </>
            )}
          </button>
        </div>

        {/* Audit & Security Log Notice */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)] text-center pt-1">
          <Lock size={12} className="text-[var(--text-muted)]" />
          <span>Action is recorded in tenant audit logs for compliance tracking.</span>
        </div>
      </div>
    </FirmwareModalWrapper>
  );
}
