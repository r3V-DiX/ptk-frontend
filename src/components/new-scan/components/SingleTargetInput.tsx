// Path: src/components/new-scan/components/SingleTargetInput.tsx

import React, { useRef, useEffect } from 'react';
import { MONO } from '../shared';

interface SingleTargetInputProps {
  value:       string;
  onChange:    (v: string) => void;
  error:       string | null;
  onClear:     () => void;
  placeholder?: string;
  hint?:        string;
}

function detectTypeLabel(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.includes('/')) return 'CIDR';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return 'IP';
  return 'HOST';
}

export default function SingleTargetInput({ value, onChange, error, onClear, placeholder, hint }: SingleTargetInputProps) {
  const ref       = useRef<HTMLInputElement>(null);
  const typeLabel = detectTypeLabel(value);

  useEffect(() => { ref.current?.focus(); }, []);

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          display:         'flex',
          alignItems:      'center',
          border:          `1.5px solid ${error ? 'var(--danger-border)' : 'var(--border-strong)'}`,
          borderRadius:    2,
          backgroundColor: 'var(--bg-card)',
          transition:      'border-color .15s',
        }}
        onFocusCapture={e => { if (!error) e.currentTarget.style.borderColor = 'var(--accent-border)'; }}
        onBlurCapture={e  => { if (!error) e.currentTarget.style.borderColor = 'var(--border-strong)'; }}
      >
        <span style={{ padding: '0 16px', ...MONO, fontSize: 14, color: 'var(--accent)', userSelect: 'none', flexShrink: 0 }}>
          ▸
        </span>

        <input
          ref={ref}
          type="text"
          aria-label={placeholder ?? "Target — e.g. example.com"}
          value={value}
          onChange={e => { onChange(e.target.value); onClear(); }}
          placeholder={placeholder ?? "example.com · Domain/Subdomains"}
          style={{
            flex:            1,
            padding:         '16px 0',
            ...MONO,
            fontSize:        16,
            color:           'var(--text-primary)',
            backgroundColor: 'transparent',
            border:          'none',
            outline:         'none',
            // Responsive: shrink font slightly on mobile
            minWidth:        0,
          }}
        />

        {typeLabel && (
          <span style={{
            ...MONO,
            fontSize:        8,
            fontWeight:      700,
            padding:         '2px 8px',
            marginRight:     12,
            borderRadius:    2,
            border:          '1px solid var(--accent-border)',
            backgroundColor: 'var(--accent-dim)',
            color:           'var(--accent)',
            textTransform:   'uppercase',
            letterSpacing:   '0.12em',
            flexShrink:      0,
          }}>
            {typeLabel}
          </span>
        )}
      </div>

      {error && (
        <p style={{ ...MONO, fontSize: 10, color: 'var(--danger)', marginTop: 6 }}>{error}</p>
      )}
      {hint && !error && (
        <p style={{ ...MONO, fontSize: 10, color: 'var(--text-muted)', marginTop: 6 }}>{hint}</p>
      )}
    </div>
  );
}