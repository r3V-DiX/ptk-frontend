'use client';
// src/features/targets/components/OwnershipChallengeDetails.tsx
// Details strip: method, attempts dots, expiry countdown, created date, switch-method action.

import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, CalendarDays, Hourglass, ListTree } from 'lucide-react';
import { safeText } from '../intelligence/safe-text';
import { useButtonFx, useSpotlight } from './useOwnershipMotion';
import type { CssVars } from './useOwnershipMotion';
import './ownership-panel.css';

interface Props {
  challenge_type: string;
  attempts: number;
  max_attempts: number;
  expires_at: string;
  created_at: string;
  created_by?: string | null;
  onSwitchMethod: () => void;
  switchDisabled?: boolean;
  onExpired?: () => void;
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

export function OwnershipChallengeDetails({ challenge_type, attempts, max_attempts, expires_at, created_at, created_by, onSwitchMethod, switchDisabled, onExpired }: Props) {
  const [expiry, setExpiry] = useState(() => relativeExpiry(expires_at));
  const spot = useSpotlight<HTMLElement>();
  const swapFx = useButtonFx<HTMLButtonElement>(true);

  useEffect(() => {
    const cur = relativeExpiry(expires_at);
    setExpiry(cur);
    if (cur === 'expired' && onExpired) onExpired();
    const id = setInterval(() => {
      const next = relativeExpiry(expires_at);
      setExpiry(next);
      if (next === 'expired' && onExpired) onExpired();
    }, 60000);
    return () => clearInterval(id);
  }, [expires_at, onExpired]);

  const methodLabel = challenge_type === 'DNS_TXT' ? 'DNS TXT Record' : 'HTTP File';
  const otherLabel  = challenge_type === 'DNS_TXT' ? 'HTTP File' : 'DNS TXT Record';
  const rise: CssVars = { '--i': 1 };

  return (
    <section className="ovp-strip ovp-spot ovp-rise" style={rise} aria-label="Verification details" {...spot}>
      <div className="ovp-meta">
        <span className="ovp-label">Method</span>
        <div className="ovp-value"><ListTree aria-hidden="true" size={16} />{methodLabel}</div>
      </div>

      <div className="ovp-meta">
        <span className="ovp-label">Attempts used</span>
        <div className="ovp-value">
          <span className="ovp-dots" role="img" aria-label={`${attempts} of ${max_attempts} attempts used`}>
            {Array.from({ length: max_attempts }).map((_, i) => {
              const style: CssVars = { '--k': i };
              return <i key={i} className="ovp-dot" data-used={i < attempts} style={style} />;
            })}
          </span>
          <span className="ovp-att" aria-hidden="true">{attempts} of {max_attempts}</span>
        </div>
      </div>

      <div className="ovp-meta">
        <span className="ovp-label">Expires</span>
        <div className="ovp-value" data-expired={expiry === 'expired'}><Hourglass aria-hidden="true" size={16} />{expiry}</div>
      </div>

      <div className="ovp-meta">
        <span className="ovp-label">Created</span>
        <div className="ovp-value" data-light="true">
          <CalendarDays aria-hidden="true" size={16} />
          <span>
            {new Date(created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
            {created_by && <span className="ovp-by"> · {safeText(created_by)}</span>}
          </span>
        </div>
      </div>

      <button type="button" className="ovp-swap ovp-rp ovp-mag" onClick={onSwitchMethod} disabled={switchDisabled} {...swapFx}>
        <ArrowLeftRight aria-hidden="true" size={15} />
        Switch to {otherLabel}
      </button>
    </section>
  );
}
