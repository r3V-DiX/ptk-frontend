// src/components/ui/design-system.tsx
// Shared component library — used by all dashboard pages
// Professional Inter/Indigo theme — Linear / Vercel aesthetic

'use client';

import React, { useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// TYPOGRAPHY & LAYOUT
// ─────────────────────────────────────────────────────────────────────────────

export function PageHeader({
  title,
  subtitle,
  actions,
  count,
}: {
  title:     string;
  subtitle?: string;
  actions?:  React.ReactNode;
  count?:    number;
}) {
  return (
    <div style={{
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'space-between',
      gap:            16,
      padding:        '16px 20px',
      borderBottom:   '1px solid var(--border-subtle)',
      flexShrink:     0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{
              fontSize:      15,
              fontWeight:    600,
              color:         'var(--text-primary)',
              letterSpacing: '-0.02em',
              margin:        0,
              lineHeight:    1.3,
            }}>
              {title}
            </h1>
            {count !== undefined && (
              <span style={{
                fontSize:   11,
                fontWeight: 500,
                color:      'var(--text-muted)',
                background: 'var(--bg-hover)',
                border:     '1px solid var(--border-subtle)',
                padding:    '1px 7px',
                borderRadius: 20,
              }}>
                {count}
              </span>
            )}
          </div>
          {subtitle && (
            <p style={{
              fontSize:  12,
              color:     'var(--text-muted)',
              margin:    '2px 0 0',
              lineHeight: 1.4,
            }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {actions}
        </div>
      )}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title:        string;
  description?: string;
  actions?:     React.ReactNode;
}) {
  return (
    <div style={{
      display:        'flex',
      alignItems:     'flex-start',
      justifyContent: 'space-between',
      gap:            12,
      marginBottom:   14,
    }}>
      <div>
        <h2 style={{
          fontSize:      13,
          fontWeight:    600,
          color:         'var(--text-primary)',
          letterSpacing: '-0.01em',
          margin:        0,
        }}>
          {title}
        </h2>
        {description && (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          {actions}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD
// ─────────────────────────────────────────────────────────────────────────────

export function Card({
  children,
  padding = '16px 20px',
  style,
}: {
  children:  React.ReactNode;
  padding?:  string | number;
  style?:    React.CSSProperties;
}) {
  return (
    <div style={{
      background:   'var(--bg-card)',
      border:       '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)',
      boxShadow:    'var(--shadow-card)',
      padding,
      ...style,
    }}>
      {children}
    </div>
  );
}

export function CardSection({
  title,
  children,
  style,
}: {
  title?:    string;
  children:  React.ReactNode;
  style?:    React.CSSProperties;
}) {
  return (
    <div style={{ ...style }}>
      {title && (
        <p style={{
          fontSize:      10,
          fontWeight:    600,
          color:         'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          margin:        '0 0 10px',
          padding:       '0 0 8px',
          borderBottom:  '1px solid var(--border-subtle)',
        }}>
          {title}
        </p>
      )}
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BUTTONS
// ─────────────────────────────────────────────────────────────────────────────

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type BtnSize    = 'sm' | 'md' | 'lg';

const BTN_STYLES: Record<BtnVariant, {
  background: string; color: string; border: string;
  hoverBg: string; hoverColor: string; hoverBorder: string;
}> = {
  primary: {
    background:  'var(--accent-primary)',
    color:       '#ffffff',
    border:      '1px solid var(--accent-primary)',
    hoverBg:     'var(--accent-primary-hover)',
    hoverColor:  '#ffffff',
    hoverBorder: '1px solid var(--accent-primary-hover)',
  },
  secondary: {
    background:  'var(--bg-elevated)',
    color:       'var(--text-primary)',
    border:      '1px solid var(--border-strong)',
    hoverBg:     'var(--bg-hover)',
    hoverColor:  'var(--text-primary)',
    hoverBorder: '1px solid var(--border-strong)',
  },
  ghost: {
    background:  'transparent',
    color:       'var(--text-secondary)',
    border:      '1px solid transparent',
    hoverBg:     'var(--bg-hover)',
    hoverColor:  'var(--text-primary)',
    hoverBorder: '1px solid var(--border-default)',
  },
  danger: {
    background:  'var(--sev-critical-bg)',
    color:       'var(--sev-critical-text)',
    border:      '1px solid var(--sev-critical-border)',
    hoverBg:     'var(--danger-dim)',
    hoverColor:  'var(--sev-critical-text)',
    hoverBorder: '1px solid var(--sev-critical-border)',
  },
  success: {
    background:  'var(--status-success)',
    color:       '#ffffff',
    border:      '1px solid var(--status-success)',
    hoverBg:     'var(--status-success)',
    hoverColor:  '#ffffff',
    hoverBorder: '1px solid var(--status-success)',
  },
};

const BTN_SIZES: Record<BtnSize, { height: number; padding: string; fontSize: number; gap: number }> = {
  sm: { height: 28, padding: '0 10px', fontSize: 12, gap: 5  },
  md: { height: 32, padding: '0 14px', fontSize: 13, gap: 6  },
  lg: { height: 38, padding: '0 18px', fontSize: 14, gap: 8  },
};

export function Button({
  children,
  variant  = 'secondary',
  size     = 'md',
  onClick,
  disabled,
  loading,
  icon,
  style,
  type     = 'button',
}: {
  children:  React.ReactNode;
  variant?:  BtnVariant;
  size?:     BtnSize;
  onClick?:  () => void;
  disabled?: boolean;
  loading?:  boolean;
  icon?:     React.ReactNode;
  style?:    React.CSSProperties;
  type?:     'button' | 'submit' | 'reset';
}) {
  const [hovered, setHovered] = useState(false);
  const v = BTN_STYLES[variant];
  const s = BTN_SIZES[size];
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      style={{
        display:        'inline-flex',
        alignItems:     'center',
        justifyContent: 'center',
        gap:            s.gap,
        height:         s.height,
        padding:        s.padding,
        fontSize:       s.fontSize,
        fontWeight:     500,
        fontFamily:     'var(--font-sans)',
        letterSpacing:  '-0.01em',
        borderRadius:   'var(--radius-md)',
        cursor:         isDisabled ? 'not-allowed' : 'pointer',
        opacity:        isDisabled ? 0.5 : 1,
        transition:     'background 0.1s, color 0.1s, border-color 0.1s, opacity 0.1s',
        background:     hovered && !isDisabled ? v.hoverBg    : v.background,
        color:          hovered && !isDisabled ? v.hoverColor  : v.color,
        border:         hovered && !isDisabled ? v.hoverBorder : v.border,
        whiteSpace:     'nowrap',
        ...style,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {loading ? <Spinner size={12} /> : icon}
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FORM ELEMENTS
// ─────────────────────────────────────────────────────────────────────────────

const LABEL_STYLE: React.CSSProperties = {
  display:       'block',
  fontSize:      11,
  fontWeight:    500,
  color:         'var(--text-secondary)',
  marginBottom:  4,
  letterSpacing: '-0.01em',
};

const BASE_INPUT: React.CSSProperties = {
  width:        '100%',
  height:       34,
  padding:      '0 10px',
  fontSize:     13,
  fontWeight:   400,
  fontFamily:   'var(--font-sans)',
  letterSpacing:'-0.01em',
  color:        'var(--text-primary)',
  background:   'var(--bg-primary)',
  border:       '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
  outline:      'none',
  transition:   'border-color var(--transition-fast), box-shadow var(--transition-fast)',
  boxSizing:    'border-box',
};

export function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={LABEL_STYLE}>
      {children}
      {required && <span style={{ color: 'var(--danger)', marginLeft: 3 }}>*</span>}
    </label>
  );
}

export function FieldNote({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0' }}>
      {children}
    </p>
  );
}

export function Input({
  label,
  required,
  note,
  error,
  mono,
  style,
  ...rest
}: {
  label?:    string;
  required?: boolean;
  note?:     string;
  error?:    string;
  mono?:     boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const [focused, setFocused] = useState(false);

  return (
    <div>
      {label && <FieldLabel required={required}>{label}</FieldLabel>}
      <input
        {...rest}
        style={{
          ...BASE_INPUT,
          borderColor: error ? 'var(--sev-critical-border)' : focused ? 'var(--accent-primary)' : 'var(--border-default)',
          boxShadow:   focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
          fontFamily:  mono ? 'var(--font-mono)' : 'var(--font-sans)',
          ...style,
        }}
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={e =>  { setFocused(false); rest.onBlur?.(e); }}
      />
      {error && <p style={{ fontSize: 11, color: 'var(--danger)', margin: '3px 0 0' }}>{error}</p>}
      {note && !error && <FieldNote>{note}</FieldNote>}
    </div>
  );
}

export function Textarea({
  label,
  required,
  note,
  error,
  mono,
  rows = 4,
  style,
  ...rest
}: {
  label?:    string;
  required?: boolean;
  note?:     string;
  error?:    string;
  mono?:     boolean;
  rows?:     number;
} & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [focused, setFocused] = useState(false);

  return (
    <div>
      {label && <FieldLabel required={required}>{label}</FieldLabel>}
      <textarea
        {...rest}
        rows={rows}
        style={{
          ...BASE_INPUT,
          height:      'auto',
          padding:     '8px 10px',
          resize:      'vertical',
          lineHeight:  1.6,
          borderColor: error ? 'var(--sev-critical-border)' : focused ? 'var(--accent-primary)' : 'var(--border-default)',
          boxShadow:   focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
          fontFamily:  mono ? 'var(--font-mono)' : 'var(--font-sans)',
          fontSize:    mono ? 12 : 13,
          ...style,
        }}
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={e =>  { setFocused(false); rest.onBlur?.(e); }}
      />
      {error && <p style={{ fontSize: 11, color: 'var(--danger)', margin: '3px 0 0' }}>{error}</p>}
      {note && !error && <FieldNote>{note}</FieldNote>}
    </div>
  );
}

export function Select({
  label,
  required,
  note,
  error,
  children,
  style,
  ...rest
}: {
  label?:    string;
  required?: boolean;
  note?:     string;
  error?:    string;
  children:  React.ReactNode;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const [focused, setFocused] = useState(false);

  return (
    <div>
      {label && <FieldLabel required={required}>{label}</FieldLabel>}
      <select
        {...rest}
        style={{
          ...BASE_INPUT,
          cursor:      'pointer',
          appearance:  'none',
          borderColor: error ? 'var(--sev-critical-border)' : focused ? 'var(--accent-primary)' : 'var(--border-default)',
          boxShadow:   focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
          ...style,
        }}
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={e =>  { setFocused(false); rest.onBlur?.(e); }}
      >
        {children}
      </select>
      {error && <p style={{ fontSize: 11, color: 'var(--danger)', margin: '3px 0 0' }}>{error}</p>}
      {note && !error && <FieldNote>{note}</FieldNote>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FORM LAYOUT HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function FormSection({
  title,
  children,
}: {
  title?:   string;
  children: React.ReactNode;
}) {
  return (
    <Card style={{ marginBottom: 12 }}>
      {title && (
        <p style={{
          fontSize:      10,
          fontWeight:    600,
          color:         'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          margin:        '0 0 14px',
          paddingBottom: 10,
          borderBottom:  '1px solid var(--border-subtle)',
        }}>
          {title}
        </p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {children}
      </div>
    </Card>
  );
}

export function FormGrid({
  cols = 2,
  children,
}: {
  cols?:    number;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap:                 12,
    }}>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BADGES
// ─────────────────────────────────────────────────────────────────────────────

type SevLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

const SEV_VARS: Record<SevLevel, { color: string; bg: string; border: string }> = {
  critical: { color: 'var(--sev-critical-text, var(--sev-critical))', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
  high:     { color: 'var(--sev-high-text,     var(--sev-high))',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
  medium:   { color: 'var(--sev-medium-text,   var(--sev-medium))',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
  low:      { color: 'var(--sev-low-text,      var(--sev-low))',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
  info:     { color: 'var(--sev-info-text,     var(--sev-info))',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)'     },
};

export function SeverityBadge({ severity }: { severity: string }) {
  const sev = severity?.toLowerCase() as SevLevel;
  const s = SEV_VARS[sev] ?? SEV_VARS.info;
  const label = sev ? sev.charAt(0).toUpperCase() + sev.slice(1) : 'Info';

  return (
    <span style={{
      display:      'inline-flex',
      alignItems:   'center',
      gap:          4,
      padding:      '2px 8px',
      borderRadius: 4,
      fontSize:     11,
      fontWeight:   500,
      color:        s.color,
      background:   s.bg,
      border:       `1px solid ${s.border}`,
      whiteSpace:   'nowrap',
    }}>
      <span style={{
        width:        5,
        height:       5,
        borderRadius: '50%',
        background:   `var(--sev-${sev}, var(--sev-info))`,
        flexShrink:   0,
      }} />
      {label}
    </span>
  );
}

type StatusKey = 'scoping' | 'active' | 'review' | 'delivered' | 'archived'
               | 'open' | 'fixed' | 'accepted_risk' | 'false_positive'
               | 'not_started' | 'draft';

const STATUS_VARS: Record<string, { color: string; bg: string; border: string }> = {
  scoping:        { color: 'var(--status-scoping-color)',   bg: 'var(--status-scoping-bg)',   border: 'var(--status-scoping-border)'   },
  active:         { color: 'var(--status-active-color)',    bg: 'var(--status-active-bg)',    border: 'var(--status-active-border)'    },
  review:         { color: 'var(--status-review-color)',    bg: 'var(--status-review-bg)',    border: 'var(--status-review-border)'    },
  delivered:      { color: 'var(--status-delivered-color)', bg: 'var(--status-delivered-bg)', border: 'var(--status-delivered-border)' },
  archived:       { color: 'var(--status-archived-color)',  bg: 'var(--status-archived-bg)',  border: 'var(--status-archived-border)'  },
  open:           { color: 'var(--sev-critical-text, var(--sev-critical))', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
  fixed:          { color: 'var(--success-text, var(--success))', bg: 'var(--success-dim)', border: 'var(--success-border)' },
  accepted_risk:  { color: 'var(--warning-text, var(--warning))', bg: 'var(--warning-dim)', border: 'var(--warning-border)' },
  false_positive: { color: 'var(--text-muted)', bg: 'var(--bg-hover)', border: 'var(--border-default)' },
  not_started:    { color: 'var(--text-muted)', bg: 'var(--bg-hover)', border: 'var(--border-default)' },
  draft:          { color: 'var(--warning-text, var(--warning))', bg: 'var(--warning-dim)', border: 'var(--warning-border)' },
};

export function StatusBadge({ status }: { status: string }) {
  const key = status?.toLowerCase().replace(' ', '_');
  const s = STATUS_VARS[key] ?? STATUS_VARS.scoping;
  const label = status ? status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '—';

  return (
    <span style={{
      display:       'inline-flex',
      alignItems:    'center',
      padding:       '2px 8px',
      borderRadius:  4,
      fontSize:      11,
      fontWeight:    500,
      color:         s.color,
      background:    s.bg,
      border:        `1px solid ${s.border}`,
      whiteSpace:    'nowrap',
      letterSpacing: '0.01em',
    }}>
      {label}
    </span>
  );
}

export function MonoBadge({ children, color = 'accent' }: { children: React.ReactNode; color?: 'accent' | 'muted' }) {
  return (
    <span style={{
      display:     'inline-flex',
      padding:     '2px 7px',
      borderRadius: 4,
      fontSize:    11,
      fontWeight:  500,
      fontFamily:  'var(--font-mono)',
      color:       color === 'accent' ? 'var(--accent-text, var(--accent))' : 'var(--text-muted)',
      background:  color === 'accent' ? 'var(--accent-dim)' : 'var(--bg-hover)',
      border:      `1px solid ${color === 'accent' ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
    }}>
      {children}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LOADING STATES
// ─────────────────────────────────────────────────────────────────────────────

export function Spinner({
  size  = 14,
  color = 'var(--accent-primary)',
}: {
  size?:  number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={{ animation: 'dspin 0.75s linear infinite', flexShrink: 0 }}
    >
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--border-strong)" strokeWidth="2" />
      <path d="M8 2a6 6 0 016 6" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <style>{`@keyframes dspin { to { transform: rotate(360deg) } }`}</style>
    </svg>
  );
}

export function Skeleton({
  width  = '100%',
  height = 14,
  radius = 6,
  style,
}: {
  width?:  string | number;
  height?: number;
  radius?: number;
  style?:  React.CSSProperties;
}) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} height={12} />
      ))}
    </div>
  );
}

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
// TABLE
// ─────────────────────────────────────────────────────────────────────────────

export function Table({
  children,
  style,
}: {
  children: React.ReactNode;
  style?:   React.CSSProperties;
}) {
  return (
    <div style={{
      background:   'var(--bg-card)',
      border:       '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)',
      overflow:     'hidden',
      ...style,
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        {children}
      </table>
    </div>
  );
}

export function Th({
  children,
  align = 'left',
  style,
}: {
  children?:  React.ReactNode;
  align?:    'left' | 'right' | 'center';
  style?:    React.CSSProperties;
}) {
  return (
    <th style={{
      padding:         '9px 14px',
      fontSize:        11,
      fontWeight:      500,
      color:           'var(--text-muted)',
      textAlign:       align,
      borderBottom:    '1px solid var(--border-default)',
      background:      'var(--bg-secondary)',
      whiteSpace:      'nowrap',
      letterSpacing:   '-0.01em',
      ...style,
    }}>
      {children}
    </th>
  );
}

export function Td({
  children,
  align = 'left',
  style,
}: {
  children?:  React.ReactNode;
  align?:    'left' | 'right' | 'center';
  style?:    React.CSSProperties;
}) {
  return (
    <td style={{
      padding:      '10px 14px',
      fontSize:     13,
      color:        'var(--text-primary)',
      textAlign:    align,
      borderBottom: '1px solid var(--border-default)',
      verticalAlign:'middle',
      ...style,
    }}>
      {children}
    </td>
  );
}

export function TRow({
  children,
  onClick,
  style,
}: {
  children:  React.ReactNode;
  onClick?:  () => void;
  style?:    React.CSSProperties;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <tr
      onClick={onClick}
      style={{
        cursor:     onClick ? 'pointer' : 'default',
        background: hovered && onClick ? 'var(--bg-hover)' : 'transparent',
        transition: 'background 0.1s',
        ...style,
      }}
      onMouseEnter={() => onClick && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
    </tr>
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

// ─────────────────────────────────────────────────────────────────────────────
// BREADCRUMB
// ─────────────────────────────────────────────────────────────────────────────

export function Breadcrumb({ items }: {
  items: { label: string; href?: string }[];
}) {
  return (
    <div style={{
      display:    'flex',
      alignItems: 'center',
      gap:        6,
      fontSize:   12,
      color:      'var(--text-muted)',
      marginBottom: 16,
    }}>
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M3.5 2l3 3-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          {item.href ? (
            <a href={item.href} style={{
              color:          'var(--text-muted)',
              textDecoration: 'none',
              transition:     'color 0.1s',
            }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              {item.label}
            </a>
          ) : (
            <span style={{ color: i === items.length - 1 ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: i === items.length - 1 ? 500 : 400 }}>
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DIVIDER
// ─────────────────────────────────────────────────────────────────────────────

export function Divider({ style }: { style?: React.CSSProperties }) {
  return (
    <div style={{
      height:     1,
      background: 'var(--border-subtle)',
      ...style,
    }} />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────────────────────────────────────

export function StatCard({
  label,
  value,
  color,
  bg,
  border,
}: {
  label:   string;
  value:   number | string;
  color?:  string;
  bg?:     string;
  border?: string;
}) {
  const hasCount = typeof value === 'number' && value > 0;
  return (
    <div style={{
      background:   bg ?? (hasCount ? undefined : 'var(--bg-card)'),
      border:       `1px solid ${border ?? 'var(--border-default)'}`,
      borderRadius: 'var(--radius-lg)',
      boxShadow:    'var(--shadow-card)',
      padding:      '14px 16px',
      textAlign:    'center',
    }}>
      <p style={{
        margin:        0,
        fontSize:      22,
        fontWeight:    600,
        color:         color ?? 'var(--text-primary)',
        letterSpacing: '-0.03em',
        lineHeight:    1,
      }}>
        {value}
      </p>
      <p style={{
        margin:        '5px 0 0',
        fontSize:      10,
        fontWeight:    500,
        color:         color ?? 'var(--text-muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
      }}>
        {label}
      </p>
    </div>
  );
}