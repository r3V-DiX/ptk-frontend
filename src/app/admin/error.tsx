'use client';

import { useEffect } from 'react';
import { logger } from '@/lib/utils/logger';
import { ShieldAlert, RefreshCw, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function AdminErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error('[AdminSectionError]', error, { digest: error.digest });
  }, [error]);

  return (
    <div className="w-full min-h-[400px] flex flex-col items-center justify-center p-8 rounded-2xl border border-rose-500/20 bg-[var(--bg-card)] text-center space-y-4">
      <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center">
        <ShieldAlert size={24} strokeWidth={2} />
      </div>
      <div className="space-y-1 max-w-md">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
          Platform Administration Error
        </h2>
        <p className="text-xs text-[var(--text-muted)] m-0">
          {error.message || 'An unexpected rendering error occurred in the Platform Admin portal.'}
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-[var(--text-muted)] pt-1 m-0">
            Reference ID: {error.digest}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-300 transition-colors cursor-pointer"
        >
          <RefreshCw size={14} />
          <span>Try Again</span>
        </button>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
