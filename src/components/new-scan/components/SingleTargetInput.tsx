// Path: src/components/new-scan/components/SingleTargetInput.tsx

import React, { useRef, useEffect } from 'react';
import { MONO } from '../shared';

interface SingleTargetInputProps {
  value: string;
  onChange: (v: string) => void;
  error: string | null;
  onClear: () => void;
  placeholder?: string;
  hint?: string;
}

function cleanTargetInput(raw: string): string {
  let cleaned = raw.trim();
  // Strip protocol if present
  if (cleaned.startsWith('https://')) cleaned = cleaned.replace('https://', '');
  else if (cleaned.startsWith('http://')) cleaned = cleaned.replace('http://', '');
  // Strip trailing slashes and common web paths if user pasted a full URL
  if (cleaned.includes('/') && !cleaned.includes('/')) {
    cleaned = cleaned.split('/')[0];
  }
  return cleaned;
}

function detectTypeLabel(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.includes('/')) return 'CIDR';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return 'IP';
  return 'HOST';
}

export default function SingleTargetInput({
  value,
  onChange,
  error,
  onClear,
  placeholder,
  hint,
}: SingleTargetInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const typeLabel = detectTypeLabel(value);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (text.startsWith('http://') || text.startsWith('https://')) {
      e.preventDefault();
      const cleaned = cleanTargetInput(text);
      onChange(cleaned);
      onClear();
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          border: `1px solid ${error ? 'var(--sev-high-border)' : 'var(--border-default)'}`,
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-card)',
          transition: 'all var(--transition-fast)',
          boxShadow: error ? '0 0 0 3px var(--sev-high-bg)' : 'none',
        }}
        onFocusCapture={(e) => {
          if (!error) {
            e.currentTarget.style.borderColor = 'var(--accent-primary)';
            e.currentTarget.style.boxShadow = '0 0 0 3px var(--accent-subtle)';
          }
        }}
        onBlurCapture={(e) => {
          if (!error) {
            e.currentTarget.style.borderColor = 'var(--border-default)';
            e.currentTarget.style.boxShadow = 'none';
          }
        }}
      >
        <span
          style={{
            padding: '0 16px',
            ...MONO,
            fontSize: 14,
            color: 'var(--accent-primary)',
            userSelect: 'none',
            flexShrink: 0,
          }}
        >
          ▸
        </span>

        <input
          ref={ref}
          type="text"
          aria-label={placeholder ?? 'Target — e.g. example.com'}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            onClear();
          }}
          onPaste={handlePaste}
          placeholder={placeholder ?? 'example.com · Domain, IP, or CIDR'}
          style={{
            flex: 1,
            padding: '14px 0',
            ...MONO,
            fontSize: 15,
            color: 'var(--text-primary)',
            backgroundColor: 'transparent',
            border: 'none',
            outline: 'none',
            minWidth: 0,
          }}
        />

        {typeLabel && (
          <span
            style={{
              ...MONO,
              fontSize: 10,
              fontWeight: 700,
              padding: '3px 8px',
              marginRight: 12,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--accent-border)',
              backgroundColor: 'var(--accent-subtle)',
              color: 'var(--accent-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              flexShrink: 0,
            }}
          >
            {typeLabel}
          </span>
        )}
      </div>

      {error && (
        <p style={{ ...MONO, fontSize: 11, color: 'var(--sev-high-text)', marginTop: 8 }}>
          {error}
        </p>
      )}
      {hint && !error && (
        <p style={{ ...MONO, fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
          {hint}
        </p>
      )}
    </div>
  );
}