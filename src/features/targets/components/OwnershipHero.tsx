'use client';
// src/features/targets/components/OwnershipHero.tsx
// Full-width status hero for the Ownership tab.
// Three variants: unverified | pending | verified

import React from 'react';
import { ShieldCheck, ShieldAlert, Clock, Trash2 } from 'lucide-react';

interface Props {
  status: 'unverified' | 'pending' | 'verified';
  hostname: string;
  methodName?: string;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
  lastCheckedAt?: Date | null;
  onRevoke?: () => void;
  revoking?: boolean;
}

function secondsAgo(d: Date): string {
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 10) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  return `${Math.floor(secs / 60)}m ago`;
}

export function OwnershipHero({ status, hostname, methodName, verifiedAt, verifiedBy, lastCheckedAt, onRevoke, revoking }: Props) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (status !== 'pending' || !lastCheckedAt) return;
    const id = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(id);
  }, [status, lastCheckedAt]);
  void tick; // consumed to force re-render for "last checked" label

  const base: React.CSSProperties = {
    width: '100%',
    borderRadius: 'var(--radius-md)',
    padding: '14px 20px',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  };

  if (status === 'verified') {
    return (
      <div role="status" aria-live="polite" style={{ ...base, background: 'var(--status-success-bg)', border: '1px solid rgba(34,197,94,0.30)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck aria-hidden="true" size={18} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--status-success)' }}>
              Ownership Verified
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{hostname}</span>
              {methodName && <span style={{ marginLeft: 8 }}>· {methodName.replace(/_/g, ' ')}</span>}
              {verifiedAt && <span style={{ marginLeft: 8 }}>· {new Date(verifiedAt).toLocaleDateString()}</span>}
              {verifiedBy && <span style={{ marginLeft: 8 }}>· by {verifiedBy}</span>}
            </div>
          </div>
        </div>
        {onRevoke && (
          <button
            onClick={onRevoke}
            disabled={revoking}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]"
            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: revoking ? 'not-allowed' : 'pointer', color: 'var(--text-muted)', fontSize: 11, flexShrink: 0 }}
          >
            <Trash2 aria-hidden="true" size={11} /> Revoke
          </button>
        )}
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div role="status" aria-live="polite" style={{ ...base, background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Clock aria-hidden="true" size={16} style={{ color: 'var(--sev-medium-text)', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--sev-medium-text)' }}>
              Verification in progress — {methodName ?? 'challenge active'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{hostname}</span>
              {lastCheckedAt && (
                <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>
                  · Last checked: {secondsAgo(lastCheckedAt)}
                </span>
              )}
              {!lastCheckedAt && <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>· Auto-checks every 5 s</span>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // unverified
  return (
    <div role="status" aria-live="polite" style={{ ...base, background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <ShieldAlert aria-hidden="true" size={18} style={{ color: 'var(--sev-high-text)', flexShrink: 0, marginTop: 1 }} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--sev-high-text)' }}>
            Unverified — scans are blocked
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
            Verify ownership of <strong style={{ fontFamily: 'var(--font-mono)' }}>{hostname}</strong> to unlock scans, scheduling, and full attack-surface analysis.
          </div>
        </div>
      </div>
    </div>
  );
}
