'use client';
// src/components/ui/ConfirmDialog.tsx

import React, { useEffect } from 'react';
import { useFocusTrap } from '@/hooks/use-focus-trap';

interface Props {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  variant?: 'danger' | 'warning' | 'info';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open, title, message, detail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  variant,
  loading = false,
  onConfirm, onCancel,
}: Props) {
  const resolvedVariant = variant ?? (danger ? 'danger' : 'info');
  const trapRef = useFocusTrap(open);
  const titleId = 'confirm-dialog-title';

  const CFG = {
    danger: {
      iconColor: 'var(--sev-high-text)',
      bg: 'var(--sev-high-bg)',
      border: 'var(--sev-high-border)',
      btnBg: 'var(--sev-high-text)',
      btnColor: 'var(--text-inverse)',
      btnBorder: 'var(--sev-high-text)',
    },
    warning: {
      iconColor: 'var(--sev-medium-text)',
      bg: 'var(--sev-medium-bg)',
      border: 'var(--sev-medium-border)',
      btnBg: 'var(--sev-medium-bg)',
      btnColor: 'var(--sev-medium-text)',
      btnBorder: 'var(--sev-medium-border)',
    },
    info: {
      iconColor: 'var(--accent-primary)',
      bg: 'var(--accent-primary-muted)',
      border: 'var(--accent-primary)',
      btnBg: 'var(--accent-primary)',
      btnColor: 'var(--text-inverse)',
      btnBorder: 'var(--accent-primary)',
    },
  };

  const cfg = CFG[resolvedVariant];

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        backgroundColor: 'rgba(0,0,0,0.65)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(3px)',
      }}>
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 420,
          backgroundColor: 'var(--bg-card)',
          border: `1px solid ${cfg.border}`,
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          boxShadow: `0 24px 48px rgba(0,0,0,0.5)`,
          animation: 'slideUp 0.15s ease',
          fontFamily: 'var(--font-sans)',
        }}>
        {/* Colored accent bar at top */}
        <div style={{ height: 3, backgroundColor: cfg.iconColor }} />

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 14,
          padding: '20px 22px 18px',
          borderBottom: `1px solid ${cfg.border}`,
          backgroundColor: cfg.bg,
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-card)',
            border: `1px solid ${cfg.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, fontWeight: 700,
            color: cfg.iconColor, flexShrink: 0,
          }}>
            {resolvedVariant === 'danger' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            ) : resolvedVariant === 'warning' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            )}
          </div>
          <div>
            <span id={titleId} style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: 3, fontFamily: 'var(--font-sans)' }}>
              {title}
            </span>
            <span style={{ fontSize: 10, fontWeight: 600, color: cfg.iconColor, textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-sans)' }}>
              {resolvedVariant === 'danger' ? 'Permanent action' : resolvedVariant === 'warning' ? 'Confirm to proceed' : 'Confirm action'}
            </span>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 22px' }}>
          <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', marginBottom: detail ? 12 : 0, fontFamily: 'var(--font-sans)' }}>
            {message}
          </p>
          {detail && (
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '10px 12px',
              backgroundColor: cfg.bg,
              border: `1px solid ${cfg.border}`,
              borderRadius: 'var(--radius-sm)',
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cfg.iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>
              </svg>
              <p style={{ fontSize: 11, lineHeight: 1.6, color: cfg.iconColor, fontWeight: 600, margin: 0, fontFamily: 'var(--font-sans)' }}>
                {detail}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex', justifyContent: 'flex-end', gap: 8,
          padding: '14px 22px 20px',
        }}>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: '9px 20px', fontSize: 12, fontWeight: 600,
              color: 'var(--text-muted)', backgroundColor: 'transparent',
              border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1,
              transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => {
              if (!loading) {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
              }
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
              (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
            }}>
            {cancelLabel}
          </button>

          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '9px 22px', fontSize: 12, fontWeight: 700,
              color: cfg.btnColor,
              backgroundColor: cfg.btnBg,
              border: `1px solid ${cfg.btnBorder}`,
              borderRadius: 'var(--radius-sm)',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1,
              transition: 'all 0.15s',
              letterSpacing: '0.04em',
              fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => {
              if (!loading) {
                (e.currentTarget as HTMLElement).style.opacity = '0.85';
              }
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.opacity = '1';
            }}>
            {loading && (
              <span style={{
                width: 12, height: 12, borderRadius: '50%',
                border: '1.5px solid currentColor', borderTopColor: 'transparent',
                animation: 'spin 0.7s linear infinite', display: 'inline-block',
              }} />
            )}
            {loading ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin    { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
