'use client';

import React, { useState } from "react";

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

