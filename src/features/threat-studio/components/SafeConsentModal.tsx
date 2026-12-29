'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, X, AlertTriangle } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { parseApiError } from '../api/parseApiError';
import type { ParsedApiError } from '../types/threatStudio';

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
  const isRateLimitThreat =
    threat?.cwe_id === 'CWE-770' ||
    threat?.cwe_id === 'CWE-400' ||
    threat?.cwe_id === 'CWE-799' ||
    threat?.title?.toLowerCase().includes('rate limit');

  const [environment, setEnvironment] = useState('staging');
  const [toolTier, setToolTier] = useState(isRateLimitThreat ? 'active_probe' : 'safe_read');
  const [rateLimitRps, setRateLimitRps] = useState(5);
  const [apiError, setApiError] = useState<ParsedApiError | null>(null);
  const [localSubmitting, setLocalSubmitting] = useState(false);

  useEffect(() => {
    setApiError(null);
    if (isRateLimitThreat) {
      setToolTier('active_probe');
    } else {
      setToolTier('safe_read');
    }
  }, [threat?.id, isRateLimitThreat]);

  if (!threat) return null;

  const isBusy = isSubmitting || localSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    setLocalSubmitting(true);
    try {
      await onConfirm({
        threatId: threat.id,
        environment,
        tool_tier: toolTier,
        rate_limit_rps: rateLimitRps,
      });
      onClose();
    } catch (err) {
      setApiError(parseApiError(err));
    } finally {
      setLocalSubmitting(false);
    }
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

        {apiError && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] p-3 text-xs text-[var(--sev-critical-text)] space-y-1"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="size-4 shrink-0 text-[var(--sev-critical-dot)]" />
              <span>
                {apiError.code === 'VERIFICATION_DISABLED'
                  ? 'Active Verification Disabled'
                  : apiError.code === 'HTTP_403' || apiError.code === 'FORBIDDEN'
                  ? 'Access Denied'
                  : apiError.code === 'HTTP_409' || apiError.code === 'CONFLICT'
                  ? 'Verification In Progress'
                  : apiError.code === 'RATE_LIMITED'
                  ? 'Rate Limit Exceeded'
                  : apiError.code === 'HTTP_404' || apiError.code === 'NOT_FOUND'
                  ? 'Target or Threat Not Found'
                  : apiError.code}
              </span>
            </div>
            <p className="leading-relaxed">{apiError.message}</p>
            {apiError.retryAfter && (
              <p className="font-mono text-[11px] opacity-80 pt-1">
                Rate limit active: please wait {apiError.retryAfter}s before retrying.
              </p>
            )}
            {apiError.code === 'VERIFICATION_DISABLED' && (
              <p className="font-mono text-[11px] opacity-80 pt-1">
                Active verification is currently disabled in backend configuration. Set{' '}
                <code className="font-bold text-[var(--text-primary)]">THREAT_STUDIO_VERIFICATION_ENABLED=true</code>{' '}
                in backend environment.
              </p>
            )}
          </div>
        )}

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
              <option value="safe_read">Safe Read-Only Probes (GET / HEAD)</option>
              <option value="active_probe">Active Non-Destructive Probes (GET / POST / PUT)</option>
            </select>
            {isRateLimitThreat && toolTier === 'safe_read' && (
              <div className="mt-1.5 flex items-start gap-1.5 rounded-md border border-[var(--sev-medium-border)] bg-[var(--sev-medium-bg)] p-2 text-[11px] text-[var(--sev-medium-text)]">
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-[var(--sev-medium-dot)]" />
                <span>
                  <strong>Notice:</strong> Rate limiting verification ({threat.cwe_id || 'CWE-770'}) requires <strong>Active Non-Destructive Probes</strong> for burst testing. Running under Safe Read-Only will return inconclusive.
                </span>
              </div>
            )}
            <p className="mt-1 text-[11px] text-[var(--text-muted)] leading-normal">
              {toolTier === 'safe_read'
                ? 'Safe Read-Only probes query safe methods (GET, HEAD). Mutating methods (POST, PUT) are skipped to prevent state changes.'
                : 'Active Non-Destructive probes safely test POST/PUT endpoints using bounded synthetic requests.'}
            </p>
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
            <button type="button" onClick={onClose} disabled={isBusy} className={TS_BUTTONS.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={isBusy} className={TS_BUTTONS.primary}>
              {isBusy ? 'Dispatching...' : 'Approve & Run Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
