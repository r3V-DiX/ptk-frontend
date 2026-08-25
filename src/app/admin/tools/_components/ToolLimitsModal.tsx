// Path: src/app/admin/tools/_components/ToolLimitsModal.tsx
// Authoritative Pentoolkit V2 Tool Runtime Limits Configuration Modal

'use client';

import React from 'react';
import { Sliders, X, Loader2 } from 'lucide-react';
import type { PlatformToolConfig } from '@/features/platform-admin/types';

interface ToolLimitsModalProps {
  tool: PlatformToolConfig;
  maxConcurrent: number;
  timeoutSeconds: number;
  loading: boolean;
  onMaxConcurrentChange: (v: number) => void;
  onTimeoutSecondsChange: (v: number) => void;
  onSave: () => void;
  onClose: () => void;
}

export function ToolLimitsModal({
  tool,
  maxConcurrent,
  timeoutSeconds,
  loading,
  onMaxConcurrentChange,
  onTimeoutSecondsChange,
  onSave,
  onClose,
}: ToolLimitsModalProps) {
  const toolId = tool.tool_id || (tool as any).name;

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md transition-all duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 shadow-xs">
              <Sliders size={22} strokeWidth={2.2} />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] m-0">
                Configure Execution Limits
              </h3>
              <span className="font-mono text-xs text-[var(--text-muted)] block">
                Engine: <strong className="text-[var(--text-secondary)]">{tool.display_name || toolId}</strong> ({toolId})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Inputs */}
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] space-y-2">
            <label htmlFor="modal-max-concurrent" className="block text-xs font-bold text-[var(--text-primary)]">
              Max Concurrent Instances ({maxConcurrent} Parallel Workers)
            </label>
            <input
              id="modal-max-concurrent"
              type="number"
              min={1}
              max={50}
              value={maxConcurrent}
              onChange={(e) => onMaxConcurrentChange(parseInt(e.target.value) || 1)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Maximum parallel containers dispatched across the Celery worker fleet for this scanner.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] space-y-2">
            <label htmlFor="modal-timeout-seconds" className="block text-xs font-bold text-[var(--text-primary)]">
              Execution Timeout ({timeoutSeconds} Seconds / {Math.round(timeoutSeconds / 60)} Mins)
            </label>
            <input
              id="modal-timeout-seconds"
              type="number"
              min={10}
              max={7200}
              step={30}
              value={timeoutSeconds}
              onChange={(e) => onTimeoutSecondsChange(parseInt(e.target.value) || 300)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Maximum permissible duration before scanner process is gracefully terminated by the orchestrator.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-6 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-xs cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              'Save Configuration'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
