'use client';
// src/features/targets/components/OwnershipHero.tsx
// Full-width status banner for the Ownership tab.
// Three variants: unverified | pending | verified

import React from 'react';
import { ShieldCheck, ShieldAlert, Trash2, RotateCw } from 'lucide-react';
import { safeText } from '../intelligence/safe-text';
import { useButtonFx } from './useOwnershipMotion';
import type { CssVars } from './useOwnershipMotion';
import './ownership-panel.css';

interface Props {
  status: 'unverified' | 'pending' | 'verified';
  hostname: string;
  methodName?: string;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
  lastCheckedAt?: Date | null;
  onRevoke?: () => void;
  revoking?: boolean;
  onRecheck?: () => void;
  rechecking?: boolean;
}

function secondsAgo(d: Date): string {
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 10) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  return `${Math.floor(secs / 60)}m ago`;
}

/** Clock whose hands keep moving while a challenge is pending. */
function ClockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path className="ovp-hand-m" d="M12 12V6.5" />
      <path className="ovp-hand-h" d="M12 12l3.2 2" />
    </svg>
  );
}

export function OwnershipHero({
  status,
  hostname,
  methodName,
  verifiedAt,
  verifiedBy,
  lastCheckedAt,
  onRevoke,
  revoking,
  onRecheck,
  rechecking,
}: Props) {
  const [tick, setTick] = React.useState(0);
  const revokeFx = useButtonFx<HTMLButtonElement>();
  React.useEffect(() => {
    if (status !== 'pending' || !lastCheckedAt) return;
    const id = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(id);
  }, [status, lastCheckedAt]);
  void tick; // consumed to force re-render for "last checked" label

  const host = safeText(hostname);
  const rise: CssVars = { '--i': 0 };
  const tone = status === 'verified' ? 'success' : status === 'pending' ? 'warning' : 'danger';

  let icon: React.ReactNode;
  let title: React.ReactNode;
  let sub: React.ReactNode;

  if (status === 'verified') {
    icon = <ShieldCheck aria-hidden="true" />;
    title = 'Ownership Verified';
    sub = (
      <>
        <span className="ovp-mono">{host}</span>
        {methodName && <> · {methodName.replace(/_/g, ' ')}</>}
        {verifiedAt && <> · {new Date(verifiedAt).toLocaleDateString()}</>}
        {verifiedBy && <> · by {safeText(verifiedBy)}</>}
      </>
    );
  } else if (status === 'pending') {
    icon = <ClockIcon />;
    title = `Verification in progress — ${methodName ?? 'challenge active'}`;
    sub = (
      <>
        <span className="ovp-mono">{host}</span>
        <span className="ovp-banner-sub-muted">
          {lastCheckedAt
            ? <> · <span key={lastCheckedAt.getTime()} className="ovp-fadein">Last checked: {secondsAgo(lastCheckedAt)}</span></>
            : ' · Auto-checks every 5 s'}
        </span>
      </>
    );
  } else {
    icon = <ShieldAlert aria-hidden="true" />;
    title = 'Unverified — scans are blocked';
    sub = (
      <>
        Verify ownership of <strong className="ovp-mono">{host}</strong> to unlock scans, scheduling, and full attack-surface analysis.
      </>
    );
  }

  return (
    <div className="ovp-banner ovp-rise" style={rise} data-tone={tone} data-live={status === 'pending'} role="status" aria-live="polite">
      <div className="ovp-banner-main">
        <span className="ovp-banner-icon">{icon}</span>
        <div>
          <h2 className="ovp-banner-title">{title}</h2>
          <p className="ovp-banner-sub">{sub}</p>
        </div>
      </div>
      {status === 'verified' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onRecheck && (
            <button
              type="button"
              className="ovp-btn-ghost ovp-rp"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              onClick={onRecheck}
              disabled={rechecking || revoking}
              title="Re-check live DNS/HTTP record to ensure ownership is still active"
            >
              <RotateCw aria-hidden="true" size={12} className={rechecking ? "ovp-spin" : ""} />
              {rechecking ? "Checking..." : "Re-check"}
            </button>
          )}
          {onRevoke && (
            <button type="button" className="ovp-btn-ghost ovp-btn-danger ovp-rp" onClick={onRevoke} disabled={revoking || rechecking} {...revokeFx}>
              <Trash2 aria-hidden="true" size={12} /> Revoke
            </button>
          )}
        </div>
      )}
      {status === 'pending' && <span className="ovp-banner-bar" aria-hidden="true" />}
    </div>
  );
}
