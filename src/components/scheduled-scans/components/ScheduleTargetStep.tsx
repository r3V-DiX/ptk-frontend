'use client';

import React, { useRef, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  label: string;
  setLabel: (v: string) => void;
  target: string;
  setTarget: (v: string) => void;
  error: string | null;
  setError: (v: string | null) => void;
}

export default function ScheduleTargetStep({ label, setLabel, target, setTarget, error, setError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '0 48px',
    }}>
      <div style={{ width: '100%', maxWidth: 520 }}>
        <h2 style={{
          fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600,
          color: 'var(--text-primary)', marginBottom: 6,
        }}>
          Which target?
        </h2>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)',
          lineHeight: 1.6, marginBottom: 32,
        }}>
          Enter the domain, IP address, or CIDR range to scan on schedule.
        </p>

        {/* Target input */}
        <div style={{ marginBottom: 20 }}>
          <label style={{
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
          }}>
            Target
          </label>
          <input
            ref={inputRef}
            type="text"
            value={target}
            onChange={e => { setTarget(e.target.value); setError(null); }}
            placeholder="example.com"
            style={{
              width: '100%', padding: '10px 14px', boxSizing: 'border-box',
              fontFamily: 'var(--font-mono)', fontSize: 14,
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-input)',
              border: `1px solid ${error ? 'var(--danger)' : 'var(--border-default)'}`,
              borderRadius: 'var(--radius-sm)', outline: 'none',
              transition: 'border-color var(--transition-fast)',
            }}
            onFocus={e => { if (!error) e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
            onBlur={e => { if (!error) e.currentTarget.style.borderColor = 'var(--border-default)'; }}
          />
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, marginTop: 6,
            }}>
              <AlertCircle size={12} color="var(--danger)" />
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)' }}>
                {error}
              </span>
            </div>
          )}
        </div>

        {/* Label input */}
        <div>
          <label style={{
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
          }}>
            Label <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
          </label>
          <input
            type="text"
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="e.g. Production API gateway"
            style={{
              width: '100%', padding: '10px 14px', boxSizing: 'border-box',
              fontFamily: 'var(--font-sans)', fontSize: 13,
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)', outline: 'none',
              transition: 'border-color var(--transition-fast)',
            }}
            onFocus={e => (e.currentTarget.style.borderColor = 'var(--border-focus)')}
            onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
          />
        </div>
      </div>
    </div>
  );
}
