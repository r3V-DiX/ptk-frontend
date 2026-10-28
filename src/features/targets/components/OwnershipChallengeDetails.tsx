'use client';
// src/features/targets/components/OwnershipChallengeDetails.tsx
// Right-column metadata card: attempts dot row, expiry countdown, switch method link.

import React, { useState, useEffect } from 'react';
import { ArrowLeftRight } from 'lucide-react';

interface Props {
  challenge_type: string;
  attempts: number;
  max_attempts: number;
  expires_at: string;
  created_at: string;
  created_by?: string | null;
  onSwitchMethod: () => void;
  switchDisabled?: boolean;
}

function relativeExpiry(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'expired';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'in less than a minute';
  if (mins < 60) return `in ${mins} minute${mins !== 1 ? 's' : ''}`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `in ${hrs} hour${hrs !== 1 ? 's' : ''}`;
  const days = Math.floor(hrs / 24);
  return `in ${days} day${days !== 1 ? 's' : ''}`;
}

export function OwnershipChallengeDetails({ challenge_type, attempts, max_attempts, expires_at, created_at, created_by, onSwitchMethod, switchDisabled }: Props) {
  const [expiry, setExpiry] = useState(() => relativeExpiry(expires_at));

  useEffect(() => {
    setExpiry(relativeExpiry(expires_at));
    const id = setInterval(() => setExpiry(relativeExpiry(expires_at)), 60000);
    return () => clearInterval(id);
  }, [expires_at]);

  const methodLabel = challenge_type === 'DNS_TXT' ? 'DNS TXT Record' : 'HTTP File';
  const otherLabel  = challenge_type === 'DNS_TXT' ? 'HTTP File' : 'DNS TXT Record';

  const card: React.CSSProperties = {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  };

  const row: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 3 };
  const label: React.CSSProperties = { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 600 };
  const value: React.CSSProperties = { fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 };

  return (
    <div style={card}>
      <div style={row}>
        <span style={label}>Method</span>
        <span style={value}>{methodLabel}</span>
      </div>

      <div style={row}>
        <span style={label}>Attempts used</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          {Array.from({ length: max_attempts }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              style={{
                width: 8, height: 8, borderRadius: '50%',
                background: i < attempts ? 'var(--accent-primary)' : 'var(--border-default)',
              }}
            />
          ))}
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 2 }}>
            {attempts} of {max_attempts}
          </span>
        </div>
      </div>

      <div style={row}>
        <span style={label}>Expires</span>
        <span style={{ ...value, color: expiry === 'expired' ? 'var(--sev-high-text)' : 'var(--text-primary)' }}>
          {expiry}
        </span>
      </div>

      <div style={row}>
        <span style={label}>Created</span>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          {new Date(created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
          {created_by && <span style={{ color: 'var(--text-muted)' }}> · {created_by}</span>}
        </span>
      </div>

      <button
        onClick={onSwitchMethod}
        disabled={switchDisabled}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-elevated)]"
        style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: switchDisabled ? 'not-allowed' : 'pointer', color: 'var(--accent-primary-text)', fontSize: 12, padding: 0, marginTop: 2, opacity: switchDisabled ? 0.5 : 1 }}
      >
        <ArrowLeftRight aria-hidden="true" size={12} />
        Switch to {otherLabel}
      </button>
    </div>
  );
}
