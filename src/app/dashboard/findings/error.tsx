'use client';

import { useEffect } from 'react';
import { logger } from '@/lib/utils/logger';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function FindingsErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error('[FindingsSectionError]', error, { digest: error.digest });
  }, [error]);

  return (
    <div className="w-full min-h-[400px] flex flex-col items-center justify-center p-8 rounded-2xl border border-rose-500/20 bg-[var(--bg-card)] text-center space-y-4">
      <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center">
        <AlertTriangle size={24} strokeWidth={2} />
      </div>
      <div className="space-y-1 max-w-md">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
          Failed to load Findings section
        </h2>
        <p className="text-xs text-[var(--text-muted)] m-0">
          {error.message || 'An unexpected rendering error occurred while loading findings data.'}
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-[var(--text-muted)] pt-1 m-0">
            Reference ID: {error.digest}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-300 transition-colors cursor-pointer"
      >
        <RefreshCw size={14} />
        <span>Try Again</span>
      </button>
    </div>
  );
}
