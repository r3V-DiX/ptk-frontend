'use client';
// src/components/ui/RouteErrorFallback.tsx
// Shared fallback UI for Next.js route-segment `error.tsx` boundaries.
// Each segment (dashboard, admin, firmware, etc.) previously hand-wrote an
// identical card with its own icon/copy — this centralizes the markup so
// segments only declare their icon, title, and fallback copy.

import { useEffect } from 'react';
import Link from 'next/link';
import { RefreshCw, ArrowLeft, type LucideIcon } from 'lucide-react';
import { logger } from '@/lib/utils/logger';
import { isTechnicalOrUnsafeMessage } from '@/lib/utils/api-error';

export interface RouteErrorFallbackProps {
  error: Error & { digest?: string };
  reset: () => void;
  icon: LucideIcon;
  title: string;
  /** Shown when the thrown error has no safe, user-facing message. */
  fallbackMessage: string;
  /** Tag used in the console/log line, e.g. "DashboardSegmentError". */
  logTag: string;
  /** When provided, renders a secondary "go back" link next to Try Again. */
  homeHref?: string;
  homeLabel?: string;
  minHeight?: string;
}

export function RouteErrorFallback({
  error,
  reset,
  icon: Icon,
  title,
  fallbackMessage,
  logTag,
  homeHref,
  homeLabel,
  minHeight = '400px',
}: RouteErrorFallbackProps) {
  useEffect(() => {
    logger.error(`[${logTag}]`, error, { digest: error.digest });
  }, [error, logTag]);

  // Render errors can surface raw JS/stack-trace text — never show that
  // directly to the user; fall back to the section's safe, friendly copy.
  const safeMessage =
    error.message && !isTechnicalOrUnsafeMessage(error.message) ? error.message : fallbackMessage;

  return (
    <div
      className="ptk-modal-in w-full flex flex-col items-center justify-center p-10 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center gap-5 shadow-[var(--shadow-card)]"
      style={{ minHeight }}
    >
      <div className="size-13 rounded-2xl bg-[var(--danger-dim)] text-[var(--danger-text)] border border-[var(--danger-border)] flex items-center justify-center">
        <Icon size={26} strokeWidth={1.75} />
      </div>
      <div className="space-y-1.5 max-w-md">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0 tracking-tight">{title}</h2>
        <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">{safeMessage}</p>
        {error.digest && (
          <p className="text-[11px] font-mono text-[var(--text-muted)] pt-1 m-0 opacity-80">
            Reference ID: {error.digest}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-xs font-bold text-[var(--text-inverse)] transition-all duration-150 cursor-pointer shadow-[var(--shadow-sm)] hover:-translate-y-px"
        >
          <RefreshCw size={14} />
          <span>Try Again</span>
        </button>
        {homeHref && (
          <Link
            href={homeHref}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] transition-all duration-150"
          >
            <ArrowLeft size={14} />
            <span>{homeLabel}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export default RouteErrorFallback;
