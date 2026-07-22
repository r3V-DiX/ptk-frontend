'use client';

/**
 * Card primitives — consistent card containers.
 */

import React from 'react';

interface CardProps {
  children:   React.ReactNode;
  padding?:   string | number;
  style?:     React.CSSProperties;
  className?: string;
  onClick?:   () => void;
  hoverable?: boolean;
}

export function Card({ children, padding = 20, style, className, onClick, hoverable }: CardProps) {
  return (
    <div
      className={['ptk-card', hoverable ? 'ptk-card-hoverable' : '', className].filter(Boolean).join(' ')}
      onClick={onClick}
      style={{ padding, ...style }}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title:        string;
  description?: string;
  action?:      React.ReactNode;
  border?:      boolean;
}

export function CardHeader({ title, description, action, border = true }: CardHeaderProps) {
  return (
    <div style={{
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'space-between',
      padding:        border ? '12px 20px' : '0 0 12px',
      borderBottom:   border ? '1px solid var(--border-default)' : 'none',
      flexShrink:     0,
      gap:            12,
    }}>
      <div>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
          {title}
        </p>
        {description && (
          <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            {description}
          </p>
        )}
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
  );
}
