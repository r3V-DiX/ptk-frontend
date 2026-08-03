'use client';

// Shared UI primitives for the register page

import { useState, useEffect, useRef } from 'react';
import { Shield, Check } from 'lucide-react';

// ── AuthInput ─────────────────────────────────────────────────────────────────

export function AuthInput({
  label, type = 'text', placeholder, value, onChange,
  autoFocus, disabled, autoComplete,
}: {
  label?: string; type?: string; placeholder?: string;
  value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoFocus?: boolean; disabled?: boolean; autoComplete?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      {label && (
        <label style={{
          display: 'block', fontSize: 11, fontWeight: 500,
          color: 'var(--text-secondary)', marginBottom: 4,
          fontFamily: 'var(--font-sans)',
        }}>
          {label}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
        disabled={disabled}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%',
          height: 44,
          padding: '0 12px',
          fontSize: 14,
          fontFamily: 'var(--font-sans)',
          color: 'var(--text-primary)',
          background: 'var(--bg-primary)',
          border: `1px solid ${focused ? 'var(--accent-primary)' : 'var(--border-default)'}`,
          borderRadius: 'var(--radius-md)',
          outline: 'none',
          boxShadow: focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
          transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
          opacity: disabled ? 0.5 : 1,
          boxSizing: 'border-box',
        }}
      />
    </div>
  );
}

// ── Google SVG ────────────────────────────────────────────────────────────────

export function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

// ── OrDivider ─────────────────────────────────────────────────────────────────

export function OrDivider() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
      <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
        or
      </span>
      <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
    </div>
  );
}

// ── OTP boxes ─────────────────────────────────────────────────────────────────

export function OtpBoxes({ value, onChange, disabled }: {
  value: string[]; onChange: (v: string[]) => void; disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { refs.current[0]?.focus(); }, []);

  const handleChange = (i: number, v: string) => {
    const digit = v.replace(/\D/g, '').slice(-1);
    const next = [...value]; next[i] = digit; onChange(next);
    if (digit && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      const next = [...value]; next[i - 1] = ''; onChange(next);
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowLeft'  && i > 0) refs.current[i - 1]?.focus();
    else if   (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = Array(6).fill('');
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    onChange(next);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{
        fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)',
        fontFamily: 'var(--font-sans)', display: 'block',
      }}>
        Verification code
      </label>
      <div onPaste={handlePaste} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
        {value.map((digit, i) => (
          <input
            key={i}
            ref={el => { refs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            disabled={disabled}
            style={{
              width: '100%',
              paddingTop: 14,
              paddingBottom: 14,
              minWidth: 0,
              textAlign: 'center',
              fontSize: 20,
              fontWeight: 700,
              lineHeight: 1,
              borderRadius: 'var(--radius-md)',
              outline: 'none',
              fontFamily: 'var(--font-mono)',
              border: `1px solid ${digit ? 'var(--accent-primary)' : 'var(--border-default)'}`,
              backgroundColor: digit ? 'var(--accent-subtle)' : 'var(--bg-primary)',
              color: digit ? 'var(--accent-primary-text)' : 'var(--text-primary)',
              transition: 'all var(--transition-fast)',
              opacity: disabled ? 0.6 : 1,
              boxSizing: 'border-box',
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Left branded panel ────────────────────────────────────────────────────────

export function LeftPanel() {
  const bullets = [
    'No credit card required',
    'Free plan, no scan limits',
    'AI analysis on every scan',
  ];
  return (
    <div style={{
      flexBasis:     '420px',
      flexShrink:    0,
      background: [
        'radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)',
        'linear-gradient(135deg, var(--accent-secondary) 0%, var(--accent-primary-hover) 100%)',
      ].join(', '),
      backgroundSize: '24px 24px, 100% 100%',
      display:       'flex',
      flexDirection: 'column',
      justifyContent:'space-between',
      padding:       '40px 36px',
      position:      'relative',
      overflow:      'hidden',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: 'rgba(255,255,255,0.15)',
          border: '1px solid rgba(255,255,255,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#ffffff', flexShrink: 0,
        }}>
          <Shield size={18} />
        </div>
        <span style={{
          fontSize: 13, fontWeight: 700, color: '#ffffff',
          letterSpacing: '0.06em', fontFamily: 'var(--font-sans)',
        }}>
          PENTOOLKIT
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <h2 style={{
          fontSize: 28, fontWeight: 700, color: '#ffffff',
          letterSpacing: '-0.03em', lineHeight: 1.25,
          margin: 0, fontFamily: 'var(--font-sans)',
        }}>
          Up and scanning in minutes.
        </h2>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {bullets.map(b => (
            <li key={b} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 20, height: 20, borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Check size={11} color="#ffffff" strokeWidth={2.5} />
              </div>
              <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontFamily: 'var(--font-sans)', minWidth: 0 }}>
                {b}
              </span>
            </li>
          ))}
        </ul>

        <div style={{
          background:   'rgba(255,255,255,0.10)',
          border:       '1px solid rgba(255,255,255,0.20)',
          borderRadius: 12,
          padding:      '16px 18px',
        }}>
          <p style={{
            fontFamily: 'var(--font-mono)', color: '#ffffff',
            fontSize: 13, margin: '0 0 10px', letterSpacing: '-0.01em',
          }}>
            api.example.com
          </p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {[
              { label: 'CRITICAL', bg: 'rgba(220,38,38,0.35)',  border: 'rgba(220,38,38,0.5)'  },
              { label: 'HIGH',     bg: 'rgba(234,88,12,0.35)',  border: 'rgba(234,88,12,0.5)'  },
              { label: 'MEDIUM',   bg: 'rgba(217,119,6,0.35)',  border: 'rgba(217,119,6,0.5)'  },
            ].map(pill => (
              <span key={pill.label} style={{
                fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-sans)',
                letterSpacing: '0.05em', color: '#ffffff',
                background: pill.bg, border: `1px solid ${pill.border}`,
                borderRadius: 4, padding: '2px 7px',
              }}>
                {pill.label}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(74,222,128,0.9)', flexShrink: 0 }} />
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-sans)', margin: 0 }}>
              AI analysis ready
            </p>
          </div>
        </div>
      </div>

      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', fontFamily: 'var(--font-sans)', margin: 0 }}>
        A product by Rivedix Technology Solutions
      </p>
    </div>
  );
}

// ── Style constants ───────────────────────────────────────────────────────────

export const textBtnStyle: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  fontSize: 13, color: 'var(--text-muted)',
  fontFamily: 'var(--font-sans)', padding: 0,
};

export const googleBtnStyle: React.CSSProperties = {
  width: '100%', height: 44,
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  fontSize: 14, fontWeight: 500, fontFamily: 'var(--font-sans)',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-default)',
  background: 'var(--bg-card)',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  transition: 'background var(--transition-fast), border-color var(--transition-fast)',
};
