'use client';
// src/features/targets/components/OwnershipErrorDialog.tsx
// Animated, centered error dialog shown on verification failure.

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldX, X, ArrowLeftRight, RefreshCw } from 'lucide-react';

interface Props {
  isOpen: boolean;
  error: string;
  challengeType: 'DNS_TXT' | 'HTTP_WELL_KNOWN';
  onDismiss: () => void;
  onSwitchMethod?: () => void;
  onRetry?: () => void;
}

function hint(error: string, type: 'DNS_TXT' | 'HTTP_WELL_KNOWN'): { title: string; body: string } {
  const m = error.toLowerCase();
  if (type === 'DNS_TXT') {
    if (m.includes('does not exist') || m.includes('nxdomain') || m.includes('no matching'))
      return {
        title: 'Record not found yet',
        body: 'DNS propagation takes 5–15 minutes after you add a record — sometimes up to 2 hours depending on your provider. Wait a few minutes, then try again. Do not keep clicking verify repeatedly as each attempt is counted.',
      };
    if (m.includes('expired') || m.includes('exhausted'))
      return {
        title: 'Challenge expired or exhausted',
        body: 'This challenge has either expired or used all 10 verification attempts. Click "Regenerate challenge" in the panel to get a fresh one.',
      };
  }
  if (type === 'HTTP_WELL_KNOWN') {
    if (m.includes('not found') || m.includes('404'))
      return {
        title: 'Verification file not accessible',
        body: 'The file was not found at the expected HTTPS path. Make sure the file exists, is publicly reachable, and your server returns HTTP 200 (not a redirect).',
      };
    if (m.includes('redirect'))
      return {
        title: 'URL is redirecting',
        body: 'Verification requires a direct HTTP 200 response. Your server is returning a redirect. Serve the file directly without any redirect chain.',
      };
  }
  return {
    title: 'Verification check failed',
    body: 'Check that the record or file is correctly in place and accessible, then try again. If the problem persists, switching to the other verification method may be easier.',
  };
}

export function OwnershipErrorDialog({ isOpen, error, challengeType, onDismiss, onSwitchMethod, onRetry }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Add/remove class on <body> so CSS can blur the entire shell including
  // fixed topnav + sidebar (which have their own backdrop-filter layers).
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('ptk-dialog-open');
    } else {
      document.body.classList.remove('ptk-dialog-open');
    }
    return () => { document.body.classList.remove('ptk-dialog-open'); };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const { title, body } = hint(error, challengeType);
  const altMethod = challengeType === 'DNS_TXT' ? 'HTTP File' : 'DNS TXT Record';

  return createPortal(
    <div className="ptk-error-dialog-portal" style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-gate, 950)' as never, pointerEvents: 'auto' }}>
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verification failed"
      onClick={(e) => { if (e.target === e.currentTarget) onDismiss(); }}
      style={{
        position: 'fixed', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px 16px',
        animation: 'ptk-fade-in 0.22s ease',
      }}
    >
      <div
        style={{
          width: '100%', maxWidth: 500,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg, 12px)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.3), 0 4px 16px rgba(0,0,0,0.15)',
          animation: 'ptk-dialog-in 0.32s cubic-bezier(0.16,1,0.3,1)',
          overflow: 'hidden',
        }}
      >
        {/* Top accent bar */}
        <div style={{ height: 3, background: 'var(--sev-high-text)' }} />

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 20px 14px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'var(--sev-high-bg)',
              border: '1px solid var(--sev-high-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <ShieldX size={16} style={{ color: 'var(--sev-high-text)' }} aria-hidden="true" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                Verification Failed
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                {title}
              </div>
            </div>
          </div>
          <button
            onClick={onDismiss}
            aria-label="Close dialog"
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', padding: 6,
              display: 'flex', alignItems: 'center', borderRadius: 'var(--radius-sm)',
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Technical error in code style */}
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 11,
            color: 'var(--text-muted)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 12px',
            wordBreak: 'break-word',
            lineHeight: 1.55,
          }}>
            {error}
          </div>

          {/* Human-readable explanation */}
          <p style={{
            fontSize: 13, color: 'var(--text-secondary)',
            lineHeight: 1.65, margin: 0,
            padding: '12px 14px',
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-sm)',
            borderLeft: '3px solid var(--sev-medium-text)',
          }}>
            {body}
          </p>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8,
          padding: '14px 20px',
          borderTop: '1px solid var(--border-default)',
          background: 'var(--bg-elevated)',
        }}>
          {onSwitchMethod && (
            <button
              onClick={() => { onSwitchMethod(); onDismiss(); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 13px',
                background: 'none',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)',
                fontWeight: 500,
              }}
            >
              <ArrowLeftRight size={12} aria-hidden="true" />
              Switch to {altMethod}
            </button>
          )}
          {onRetry && (
            <button
              onClick={() => { onRetry(); onDismiss(); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 13px',
                background: 'none',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)',
                fontWeight: 500,
              }}
            >
              <RefreshCw size={12} aria-hidden="true" />
              Try again
            </button>
          )}
          <button
            onClick={onDismiss}
            style={{
              padding: '7px 18px',
              background: 'var(--accent-primary)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer', fontSize: 12, fontWeight: 600,
              letterSpacing: '0.01em',
            }}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
    </div>,
    document.body
  );
}
