'use client';
// Path: src/components/ui/ErrorRetryBanner.tsx
// Standardized reusable Error & Retry Banner for page-level and section-level
// error presentation. Premium, token-driven surface — soft tonal accents
// instead of neon gradients, smooth entrance motion, no raw hex.

import React, { useState } from 'react';
import { AlertTriangle, RefreshCw, Loader2, Check, Copy } from 'lucide-react';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';

export interface ErrorRetryBannerProps {
  error: unknown;
  title?: string;
  onRetry?: () => void | Promise<void>;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
  showRequestId?: boolean;
  actions?: React.ReactNode;
  variant?: 'error' | 'warning';
}

export function ErrorRetryBanner({
  error,
  title = 'Failed to load data',
  onRetry,
  retryLabel = 'Retry',
  compact = false,
  className = '',
  showRequestId = true,
  actions,
  variant = 'error',
}: ErrorRetryBannerProps) {
  const [retrying, setRetrying] = useState(false);
  const [copiedReqId, setCopiedReqId] = useState(false);

  if (!error) return null;

  const errorMessage = typeof error === 'string' ? error : extractApiError(error);
  const details = typeof error === 'object' && error !== null ? extractApiErrorDetails(error) : null;
  const requestId = details?.request_id;
  const statusCode = details?.status_code;

  const handleCopyRequestId = () => {
    if (!requestId || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(requestId).then(() => {
      setCopiedReqId(true);
      setTimeout(() => setCopiedReqId(false), 2000);
    }).catch(() => {});
  };

  const handleRetry = async () => {
    if (!onRetry || retrying) return;
    try {
      setRetrying(true);
      const result = onRetry();
      if (result instanceof Promise) {
        await result;
      }
    } finally {
      setRetrying(false);
    }
  };

  const accentColor = variant === 'warning' ? 'var(--sev-medium)' : 'var(--danger)';
  const iconBg = variant === 'warning' ? 'var(--sev-medium-bg)' : 'var(--danger-dim)';
  const iconText = variant === 'warning' ? 'var(--sev-medium-text)' : 'var(--danger-text)';

  if (compact) {
    return (
      <div
        role="alert"
        className={`ptk-modal-in relative overflow-hidden flex items-center gap-3 pl-4 pr-3.5 py-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-[var(--shadow-xs)] text-xs font-sans ${className}`}
      >
        <span className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: accentColor }} aria-hidden="true" />
        <span className="size-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: iconBg, color: iconText }}>
          <AlertTriangle size={13} strokeWidth={2} />
        </span>
        <span className="flex-1 min-w-0 leading-snug">
          {title !== 'Failed to load data' && (
            <span className="font-bold text-[var(--text-primary)] mr-1.5">{title}</span>
          )}
          <span className="text-[var(--text-secondary)] font-medium">{errorMessage}</span>
        </span>
        {actions}
        {onRetry && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-primary)] transition-all duration-150 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {retrying ? (
              <Loader2 size={12} className="animate-spin text-[var(--text-muted)]" />
            ) : (
              <RefreshCw size={12} className="text-[var(--text-muted)]" />
            )}
            <span>{retryLabel}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`ptk-modal-in relative overflow-hidden p-4 sm:p-5 pl-5 sm:pl-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`}
    >
      {/* Tonal accent — a quiet signal, not a neon glow */}
      <span className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: accentColor }} aria-hidden="true" />

      <div className="flex items-start gap-3.5 min-w-0">
        <div className="size-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 sm:mt-0" style={{ background: iconBg, color: iconText }}>
          <AlertTriangle size={17} strokeWidth={2} />
        </div>
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 tracking-tight">
              {title}
            </h4>
            {statusCode ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]">
                HTTP {statusCode}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed font-normal">
            {errorMessage}
          </p>
          {showRequestId && requestId ? (
            <button
              type="button"
              onClick={handleCopyRequestId}
              title="Click to copy full request ID"
              className="inline-flex items-center gap-1.5 mt-0.5 text-[10px] font-mono px-2 py-1 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-colors cursor-pointer"
            >
              {copiedReqId ? <Check size={10} /> : <Copy size={10} />}
              <span>{copiedReqId ? 'Copied' : `${requestId.length > 12 ? `${requestId.slice(0, 8)}…` : requestId}`}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        {actions}
        {onRetry && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-px shadow-[var(--shadow-xs)]"
          >
            {retrying ? (
              <Loader2 size={13} className="animate-spin text-[var(--text-muted)]" />
            ) : (
              <RefreshCw size={13} className="text-[var(--text-muted)]" />
            )}
            <span>{retrying ? 'Retrying…' : retryLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default ErrorRetryBanner;
