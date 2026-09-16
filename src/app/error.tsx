'use client';

import { useEffect, useState } from 'react';
import { logger } from '@/lib/utils/logger';
import Link from 'next/link';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    logger.error('[RouteError]', error, { digest: error.digest });
  }, [error]);

  const handleCopyId = () => {
    if (error.digest) {
      navigator.clipboard.writeText(error.digest).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'var(--space-md, 16px)',
      backgroundColor: 'var(--bg-base, #0b0f19)',
      color: 'var(--text-primary, #f1f5f9)',
      fontFamily: 'var(--font-sans, system-ui, sans-serif)',
      padding: 'var(--space-lg, 24px)',
    }}>
      <span style={{ fontSize: 'var(--text-xl, 1.25rem)', fontWeight: 600 }}>Something went wrong</span>
      <p style={{ fontSize: 'var(--text-sm, 0.875rem)', color: 'var(--text-muted, #94a3b8)', margin: 0, textAlign: 'center' }}>
        {error.digest ? `Error ID: ${error.digest}` : 'An unexpected application error occurred.'}
      </p>
      <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={reset}
          style={{
            fontSize: 'var(--text-sm, 0.875rem)',
            padding: '8px 16px',
            border: '1px solid var(--border-default, #1f2937)',
            borderRadius: 'var(--radius-md, 6px)',
            background: 'var(--accent-primary, #3b82f6)',
            color: 'var(--text-inverse, #ffffff)',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Try again
        </button>
        {error.digest && (
          <button
            onClick={handleCopyId}
            style={{
              fontSize: 'var(--text-sm, 0.875rem)',
              padding: '8px 16px',
              border: '1px solid var(--border-default, #1f2937)',
              borderRadius: 'var(--radius-md, 6px)',
              background: 'var(--bg-card, #111827)',
              color: 'var(--text-primary, #f1f5f9)',
              cursor: 'pointer',
            }}
          >
            {copied ? 'Copied ID' : 'Copy Error ID'}
          </button>
        )}
        <Link
          href="/dashboard"
          style={{
            fontSize: 'var(--text-sm, 0.875rem)',
            padding: '8px 16px',
            border: '1px solid var(--border-default, #1f2937)',
            borderRadius: 'var(--radius-md, 6px)',
            background: 'var(--bg-card, #111827)',
            color: 'var(--text-primary, #f1f5f9)',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}

