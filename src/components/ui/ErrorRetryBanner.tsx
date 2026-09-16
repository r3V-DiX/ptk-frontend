'use client';
// Path: src/components/ui/ErrorRetryBanner.tsx
// Standardized reusable Error & Retry Banner for page-level and section-level error presentation

import React, { useState } from 'react';
import { AlertTriangle, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';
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

  if (compact) {
    return (
      <div
        role="alert"
        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-300 text-xs font-sans ${className}`}
      >
        <AlertTriangle size={14} className="text-rose-400 shrink-0" />
        <span className="flex-1 truncate">{errorMessage}</span>
        {onRetry && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:text-rose-100 transition-colors bg-transparent border-none cursor-pointer disabled:opacity-50 shrink-0"
          >
            {retrying ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <RefreshCw size={12} />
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
      className={`p-4 sm:p-5 rounded-2xl border border-rose-500/25 bg-gradient-to-br from-rose-500/10 via-[var(--bg-elevated)] to-[var(--bg-card)] shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="size-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
          <AlertCircle size={18} />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
              {title}
            </h4>
            {statusCode ? (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold">
                HTTP {statusCode}
              </span>
            ) : null}
            {showRequestId && requestId ? (
              <button
                type="button"
                onClick={handleCopyRequestId}
                title="Click to copy full request ID"
                className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] border border-[var(--border-default)] transition-colors cursor-pointer"
              >
                <span>{copiedReqId ? 'Copied!' : `Req ID: ${requestId.length > 12 ? `${requestId.slice(0, 8)}...` : requestId}`}</span>
              </button>
            ) : null}
          </div>
          <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed font-normal">
            {errorMessage}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        {actions}
        {onRetry && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {retrying ? (
              <Loader2 size={13} className="animate-spin text-rose-400" />
            ) : (
              <RefreshCw size={13} className="text-rose-400" />
            )}
            <span>{retrying ? 'Retrying...' : retryLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default ErrorRetryBanner;
