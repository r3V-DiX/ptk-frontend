'use client';

import React, { useState } from "react";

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
