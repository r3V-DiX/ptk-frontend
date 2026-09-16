'use client';

import { useEffect } from 'react';
import { logger } from '@/lib/utils/logger';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error('[GlobalRootError]', error, { digest: error.digest });
  }, [error]);

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-base, #0b0f19)',
          color: 'var(--text-primary, #f1f5f9)',
          fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
          padding: '24px',
        }}
      >
        <div style={{
          maxWidth: '480px',
          width: '100%',
          textAlign: 'center',
          background: 'var(--bg-card, #111827)',
          border: '1px solid var(--border-default, #1f2937)',
          borderRadius: 'var(--radius-lg, 16px)',
          padding: '32px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #f1f5f9)' }}>
            Application Error
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted, #94a3b8)', marginBottom: '24px', lineHeight: 1.5 }}>
            {error.digest ? `Error ID: ${error.digest}` : 'A critical root-level error occurred.'}
          </p>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => reset()}
              style={{
                padding: '10px 20px',
                fontSize: '0.875rem',
                fontWeight: 600,
                backgroundColor: 'var(--accent-primary, #3b82f6)',
                color: 'var(--text-inverse, #ffffff)',
                border: 'none',
                borderRadius: 'var(--radius-md, 8px)',
                cursor: 'pointer',
              }}
            >
              Try Again
            </button>
            <button
              onClick={() => {
                if (typeof window !== 'undefined') window.location.href = '/dashboard';
              }}
              style={{
                padding: '10px 20px',
                fontSize: '0.875rem',
                fontWeight: 600,
                backgroundColor: 'var(--bg-elevated, #1f2937)',
                color: 'var(--text-primary, #f1f5f9)',
                border: '1px solid var(--border-default, #374151)',
                borderRadius: 'var(--radius-md, 8px)',
                cursor: 'pointer',
              }}
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
