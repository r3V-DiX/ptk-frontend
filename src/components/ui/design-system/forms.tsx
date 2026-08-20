'use client';

import React, { useState } from "react";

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

