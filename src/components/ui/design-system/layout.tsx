'use client';

import React, { useState } from "react";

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

