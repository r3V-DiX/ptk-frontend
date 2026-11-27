'use client';

import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

interface SafeConsentModalProps {
  threat: { id: string; title: string; cwe_id?: string } | null;
  onClose: () => void;
  onConfirm: (payload: {
    threatId: string;
    environment: string;
    tool_tier: string;
    rate_limit_rps: number;
  }) => Promise<void>;
  isSubmitting: boolean;
}

export function SafeConsentModal({
  threat,
  onClose,
  onConfirm,
  isSubmitting,
}: SafeConsentModalProps) {
  const [environment, setEnvironment] = useState('staging');
  const [toolTier, setToolTier] = useState('safe_read');
  const [rateLimitRps, setRateLimitRps] = useState(5);

  if (!threat) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm({
      threatId: threat.id,
      environment,
      tool_tier: toolTier,
      rate_limit_rps: rateLimitRps,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`${TS_SURFACES.modal} w-full max-w-md p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-[var(--accent-primary-text)]" />
            <h2 className={TS_TYPOGRAPHY.cardHeader}>Authorize Pentest Verification</h2>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="size-4" />
          </button>
        </div>

        <div className={`${TS_SURFACES.elevated} p-3 text-xs text-[var(--text-secondary)]`}>
          <div className="font-semibold text-[var(--text-primary)]">{threat.title}</div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
            CWE: {threat.cwe_id || 'N/A'} · Enforces ScopeValidator &amp; NetworkEgressGuard
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Target Environment</label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className={`${TS_SURFACES.select} w-full`}
            >
              <option value="staging">Staging / Pre-Prod</option>
              <option value="dev">Development</option>
              <option value="production">Production (Rate-Limited)</option>
            </select>
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Tool Tier</label>
            <select
              value={toolTier}
              onChange={(e) => setToolTier(e.target.value)}
              className={`${TS_SURFACES.select} w-full`}
            >
              <option value="safe_read">Safe Read-Only Probes</option>
              <option value="active_probe">Active Non-Destructive Probes</option>
            </select>
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>
              Rate Limit (Requests / Sec): <span className={TS_TYPOGRAPHY.monoMetric}>{rateLimitRps}</span>
            </label>
            <input
              type="range"
              min={1}
              max={20}
              value={rateLimitRps}
              onChange={(e) => setRateLimitRps(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={TS_BUTTONS.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={TS_BUTTONS.primary}>
              {isSubmitting ? 'Dispatching...' : 'Approve & Run Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
