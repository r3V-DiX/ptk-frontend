import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  SlidersHorizontal,
  X,
  Timer,
  Gauge,
  Layers3,
  RotateCcw,
  RefreshCw,
  Check,
} from 'lucide-react';

export interface ScheduledScansRuntimeModalProps {
  open: boolean;
  onClose: () => void;
  formEmergencyPaused: boolean;
  setFormEmergencyPaused: (val: boolean) => void;
  formPauseReason: string;
  setFormPauseReason: (val: string) => void;
  formJitterEnabled: boolean;
  setFormJitterEnabled: (val: boolean) => void;
  formJitterMaxSeconds: number;
  setFormJitterMaxSeconds: (val: number) => void;
  formJitterOverdueThreshold: number;
  setFormJitterOverdueThreshold: (val: number) => void;
  formFairShareEnabled: boolean;
  setFormFairShareEnabled: (val: boolean) => void;
  formTierFree: number;
  setFormTierFree: (val: number) => void;
  formTierPro: number;
  setFormTierPro: (val: number) => void;
  formTierEnterprise: number;
  setFormTierEnterprise: (val: number) => void;
  formBatchSize: number;
  setFormBatchSize: (val: number) => void;
  onReset: () => void;
  onSave: () => void;
  isResetting: boolean;
  isSaving: boolean;
}

export function ScheduledScansRuntimeModal({
  open,
  onClose,
  formEmergencyPaused,
  setFormEmergencyPaused,
  formPauseReason,
  setFormPauseReason,
  formJitterEnabled,
  setFormJitterEnabled,
  formJitterMaxSeconds,
  setFormJitterMaxSeconds,
  formJitterOverdueThreshold,
  setFormJitterOverdueThreshold,
  formFairShareEnabled,
  setFormFairShareEnabled,
  formTierFree,
  setFormTierFree,
  formTierPro,
  setFormTierPro,
  formTierEnterprise,
  setFormTierEnterprise,
  formBatchSize,
  setFormBatchSize,
  onReset,
  onSave,
  isResetting,
  isSaving,
}: ScheduledScansRuntimeModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dynamic Runtime Scalability Controls"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col max-h-[min(88vh,780px)] animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="p-6 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-elevated)]/50">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 flex items-center justify-center shadow-xs">
              <SlidersHorizontal size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)] m-0">
                Dynamic Runtime Scalability Controls
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-mono m-0 mt-0.5">
                Live tuning for execution jitter, multi-tenant fair share, and cluster-wide emergency switches
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Section 1: Global Emergency Dispatch Pause Switch */}
          <div className={`p-4 rounded-xl border transition-all ${
            formEmergencyPaused
              ? 'border-rose-300 bg-rose-50'
              : 'border-[var(--border-default)] bg-[var(--bg-elevated)]/30'
          }`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    Global Emergency Dispatch Pause
                  </span>
                  {formEmergencyPaused ? (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-200 text-rose-900 border border-rose-300">
                      HALTED
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0 mt-1 leading-relaxed">
                  Halts recurring scan dispatches cluster-wide during worker maintenance or incident response without deleting schedules. Celery Beat continues heartbeat monitoring.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  checked={formEmergencyPaused}
                  onChange={(e) => setFormEmergencyPaused(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-500"></div>
              </label>
            </div>

            {formEmergencyPaused && (
              <div className="mt-4 pt-3 border-t border-rose-200">
                <label className="block text-xs font-semibold text-rose-800 mb-1">
                  Maintenance Hold Reason (Displayed to cluster admins):
                </label>
                <input
                  type="text"
                  value={formPauseReason}
                  onChange={(e) => setFormPauseReason(e.target.value)}
                  placeholder="e.g. Worker node scaling maintenance or upstream API outage..."
                  className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-rose-300 bg-[var(--bg-card)] text-[var(--text-primary)] focus:outline-none focus:border-rose-500"
                />
              </div>
            )}
          </div>

          {/* Section 2: Top-of-the-Hour Anti-Thundering Herd & Jitter Engine */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer size={16} className="text-amber-600" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  Top-of-the-Hour Anti-Thundering Herd Jitter
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={formJitterEnabled}
                  onChange={(e) => setFormJitterEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
              Smooths execution spikes by distributing batch tasks deterministically across a countdown window.
            </p>

            {formJitterEnabled && (
              <div className="space-y-4 pt-2">
                {/* Jitter Window Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)] font-semibold">Max Jitter Window:</span>
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
                      {formJitterMaxSeconds} seconds ({Math.round((formJitterMaxSeconds / 60) * 10) / 10} min)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="300"
                    step="15"
                    value={formJitterMaxSeconds}
                    onChange={(e) => setFormJitterMaxSeconds(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)] mt-1">
                    <span>0s (Instant)</span>
                    <span>60s</span>
                    <span>180s (Default)</span>
                    <span>300s (Max)</span>
                  </div>
                </div>

                {/* Overdue Threshold Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)] font-semibold">Overdue Lag Bypass Threshold:</span>
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
                      {formJitterOverdueThreshold} seconds
                    </span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="180"
                    step="15"
                    value={formJitterOverdueThreshold}
                    onChange={(e) => setFormJitterOverdueThreshold(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <span className="text-[10px] text-[var(--text-muted)] block mt-1">
                    Schedules lagging by more than this duration skip jitter and fire immediately.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Multi-Tenant Fair-Share Concurrency Limiter */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gauge size={16} className="text-emerald-600" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  Multi-Tenant Fair-Share Concurrency Limiter
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={formFairShareEnabled}
                  onChange={(e) => setFormFairShareEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
              Prevents noisy neighbors from exhausting scanner worker capacity by limiting concurrent running scheduled scans per organization tier.
            </p>

            {formFairShareEnabled && (
              <div className="space-y-4 pt-2">
                {/* Free Tier */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)] font-semibold">Free Tier Limit:</span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {formTierFree} concurrent scans
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="15"
                    step="1"
                    value={formTierFree}
                    onChange={(e) => setFormTierFree(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {/* Pro Tier */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)] font-semibold">Pro Tier Limit:</span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {formTierPro} concurrent scans
                    </span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="30"
                    step="1"
                    value={formTierPro}
                    onChange={(e) => setFormTierPro(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {/* Enterprise Tier */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)] font-semibold">Enterprise Tier Limit:</span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {formTierEnterprise} concurrent scans
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={formTierEnterprise}
                    onChange={(e) => setFormTierEnterprise(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Dispatch Keyset Batch Limit */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers3 size={16} className="text-cyan-700" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  Beat Keyset Query Limit
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-300">
                {formBatchSize} schedules / tick
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
              Maximum schedules claimed in a single Beat tick before enqueuing background drain workers.
            </p>
            <input
              type="range"
              min="50"
              max="1000"
              step="50"
              value={formBatchSize}
              onChange={(e) => setFormBatchSize(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex items-center justify-between">
          <button
            type="button"
            onClick={onReset}
            disabled={isResetting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw size={13} />
            <span>Reset to Defaults</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <RefreshCw size={13} className="animate-spin" />
              ) : (
                <Check size={13} />
              )}
              <span>Apply Configuration</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
