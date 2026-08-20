import React, { useState } from "react";
import { Button } from "./badges";

// ─────────────────────────────────────────────────────────────────────────────
// ALERTS & FEEDBACK
// ─────────────────────────────────────────────────────────────────────────────

type AlertVariant = 'error' | 'warning' | 'success' | 'info';

const ALERT_STYLES: Record<AlertVariant, { color: string; bg: string; border: string }> = {
  error:   { color: 'var(--sev-critical-text)',  bg: 'var(--sev-critical-bg)',  border: 'var(--sev-critical-border)'  },
  warning: { color: 'var(--warning-text)',        bg: 'var(--warning-dim)',       border: 'var(--warning-border)'       },
  success: { color: 'var(--success-text)',        bg: 'var(--success-dim)',       border: 'var(--success-border)'       },
  info:    { color: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)',     border: 'var(--accent-border)'        },
};

export function Alert({
  variant  = 'info',
  children,
  onDismiss,
}: {
  variant?:  AlertVariant;
  children:  React.ReactNode;
  onDismiss?: () => void;
}) {
  const s = ALERT_STYLES[variant];
  return (
    <div style={{
      display:      'flex',
      alignItems:   'flex-start',
      gap:          10,
      padding:      '10px 14px',
      borderRadius: 6,
      fontSize:     12,
      color:        s.color,
      background:   s.bg,
      border:       `1px solid ${s.border}`,
    }}>
      <span style={{ flex: 1, lineHeight: 1.5 }}>{children}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'inherit', opacity: 0.6, padding: 0, display: 'flex',
            flexShrink: 0,
          }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL
// ─────────────────────────────────────────────────────────────────────────────

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 480,
}: {
  open:      boolean;
  onClose:   () => void;
  title:     string;
  subtitle?: string;
  children:  React.ReactNode;
  footer?:   React.ReactNode;
  width?:    number;
}) {
  if (!open) return null;

  return (
    <div
      style={{
        position:       'fixed',
        inset:          0,
        zIndex:         100,
        background:     'var(--bg-overlay)',
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        padding:        16,
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background:   'var(--bg-card)',
        border:       '1px solid var(--border-default)',
        borderRadius: 'var(--radius-xl)',
        width:        '100%',
        maxWidth:     width,
        boxShadow:    'var(--shadow-xl)',
        display:      'flex',
        flexDirection: 'column',
        maxHeight:    '90vh',
      }}>
        {/* Header */}
        <div style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          padding:        '14px 18px',
          borderBottom:   '1px solid var(--border-subtle)',
          flexShrink:     0,
        }}>
          <div>
            <h3 style={{
              fontSize:      14,
              fontWeight:    600,
              color:         'var(--text-primary)',
              letterSpacing: '-0.02em',
              margin:        0,
            }}>
              {title}
            </h3>
            {subtitle && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border:     'none',
              cursor:     'pointer',
              color:      'var(--text-muted)',
              padding:    4,
              borderRadius: 4,
              display:    'flex',
              alignItems: 'center',
              transition: 'color 0.1s, background 0.1s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
              (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
              (e.currentTarget as HTMLElement).style.background = 'none';
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{
          padding:    '18px 18px',
          overflowY:  'auto',
          flex:       1,
          display:    'flex',
          flexDirection: 'column',
          gap:        14,
        }}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div style={{
            padding:     '12px 18px',
            borderTop:   '1px solid var(--border-subtle)',
            display:     'flex',
            justifyContent: 'flex-end',
            gap:         8,
            flexShrink:  0,
          }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRM DIALOG
// ─────────────────────────────────────────────────────────────────────────────

export function ConfirmDialog({
  open,
  onConfirm,
  onCancel,
  title,
  description,
  confirmLabel = 'Confirm',
  variant      = 'danger',
  loading,
}: {
  open:          boolean;
  onConfirm:     () => void;
  onCancel:      () => void;
  title:         string;
  description?:  string;
  confirmLabel?: string;
  variant?:      'danger' | 'primary';
  loading?:      boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      width={380}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {description && (
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
          {description}
        </p>
      )}
    </Modal>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?:        React.ReactNode;
  title:        string;
  description?: string;
  action?:      React.ReactNode;
}) {
  return (
    <div style={{
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      padding:        '48px 24px',
      gap:            12,
      textAlign:      'center',
    }}>
      {icon && (
        <div style={{
          width:          44,
          height:         44,
          borderRadius:   10,
          background:     'var(--bg-elevated)',
          border:         '1px solid var(--border-default)',
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
          color:          'var(--text-muted)',
          marginBottom:   4,
        }}>
          {icon}
        </div>
      )}
      <p style={{
        fontSize:      14,
        fontWeight:    500,
        color:         'var(--text-primary)',
        letterSpacing: '-0.02em',
        margin:        0,
      }}>
        {title}
      </p>
      {description && (
        <p style={{
          fontSize:  13,
          color:     'var(--text-muted)',
          maxWidth:  300,
          lineHeight: 1.6,
          margin:    0,
        }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </div>
  );
}

