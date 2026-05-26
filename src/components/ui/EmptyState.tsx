import React from 'react';
import Link from 'next/link';

interface Action {
  label: string;
  href?: string;
  onClick?: () => void;
  primary?: boolean;
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actions?: Action[];
  compact?: boolean;  // smaller padding for inline use (filter results)
}

export function EmptyState({ icon, title, description, actions, compact }: EmptyStateProps) {
  const pad = compact ? '32px 24px' : '56px 24px';

  return (
    <div style={{
      display:       'flex',
      flexDirection: 'column',
      alignItems:    'center',
      justifyContent:'center',
      padding:       pad,
      gap:           10,
      textAlign:     'center',
    }}>
      <div style={{
        width:           48,
        height:          48,
        borderRadius:    'var(--radius-md)',
        border:          '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-elevated)',
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        color:           'var(--text-muted)',
        flexShrink:      0,
      }}>
        {icon}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 300 }}>
        <p style={{
          margin:        0,
          fontSize:      14,
          fontWeight:    600,
          color:         'var(--text-primary)',
          fontFamily:    'var(--font-sans)',
          letterSpacing: '-0.01em',
        }}>
          {title}
        </p>
        {description && (
          <p style={{
            margin:     0,
            fontSize:   12,
            color:      'var(--text-muted)',
            fontFamily: 'var(--font-sans)',
            lineHeight: 1.6,
          }}>
            {description}
          </p>
        )}
      </div>

      {actions && actions.length > 0 && (
        <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {actions.map((a, i) => {
            const style: React.CSSProperties = a.primary ? {
              display:         'inline-flex',
              alignItems:      'center',
              gap:             6,
              padding:         '7px 16px',
              fontSize:        12,
              fontWeight:      600,
              color:           'var(--text-inverse)',
              backgroundColor: 'var(--accent-primary)',
              border:          '1px solid var(--accent-primary)',
              borderRadius:    'var(--radius-sm)',
              textDecoration:  'none',
              cursor:          'pointer',
              fontFamily:      'var(--font-sans)',
            } : {
              display:         'inline-flex',
              alignItems:      'center',
              gap:             6,
              padding:         '7px 16px',
              fontSize:        12,
              fontWeight:      500,
              color:           'var(--text-secondary)',
              backgroundColor: 'transparent',
              border:          '1px solid var(--border-default)',
              borderRadius:    'var(--radius-sm)',
              textDecoration:  'none',
              cursor:          'pointer',
              fontFamily:      'var(--font-sans)',
            };

            if (a.href) {
              return <Link key={i} href={a.href} style={style}>{a.label}</Link>;
            }
            return (
              <button key={i} onClick={a.onClick} style={{ ...style, outline: 'none' }}>
                {a.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
