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
    logger.error('[GlobalRootError]', error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{
        margin: 0,
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#090d16',
        color: '#f1f5f9',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '24px',
      }}>
        <div style={{
          maxWidth: '480px',
          textAlign: 'center',
          background: '#0f172a',
          border: '1px solid #27354f',
          borderRadius: '12px',
          padding: '32px',
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px' }}>Application Error</h2>
          <p style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '20px' }}>
            {error.digest ? `Error ID: ${error.digest}` : 'A critical root-level error occurred.'}
          </p>
          <button
            onClick={() => reset()}
            style={{
              padding: '8px 20px',
              fontSize: '0.875rem',
              fontWeight: 600,
              backgroundColor: '#3b82f6',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            Refresh Application
          </button>
        </div>
      </body>
    </html>
  );
}
