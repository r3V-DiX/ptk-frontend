'use client';
// src/features/targets/components/MethodSelectionCard.tsx
// Method selection comparison card for the unverified / no-challenge state.

import React from 'react';
import { Globe, FileText, Loader2, ChevronRight, Clock, ShieldCheck, Lock, Radar, CalendarClock, Bot, Zap } from 'lucide-react';
import type { ChallengeType } from '../services/targets.service';
import { useSpotlight } from './useOwnershipMotion';
import type { CssVars } from './useOwnershipMotion';
import './ownership-panel.css';

interface Props {
  onSelect: (type: ChallengeType) => void;
  working: boolean;
  expiredStatus?: string | null;
}

interface MethodOption {
  type: ChallengeType;
  label: string;
  description: string;
  recommended?: boolean;
  time: string;
  needs: string;
  icon: React.ReactNode;
}

const METHODS: MethodOption[] = [
  {
    type: 'DNS_TXT',
    label: 'DNS TXT Record',
    description: 'Works anywhere — no server access needed, just your DNS control panel.',
    recommended: true,
    time: '~5 min (DNS propagation)',
    needs: 'DNS access',
    icon: <Globe aria-hidden="true" size={20} />,
  },
  {
    type: 'HTTP_WELL_KNOWN',
    label: 'HTTP File',
    description: 'Place one file on your web server — requires a deployed, publicly reachable site.',
    time: '~2 min',
    needs: 'Web server access',
    icon: <FileText aria-hidden="true" size={20} />,
  },
];

export function MethodSelectionCard({ onSelect, working, expiredStatus }: Props) {
  const spot = useSpotlight<HTMLElement>();
  const rise: CssVars = { '--i': 1 };

  return (
    <section className="ovp-card ovp-spot ovp-rise" style={rise} aria-label="Choose a verification method" {...spot}>
      <div className="ovp-card-head">
        <div className="ovp-card-title">
          <span className="ovp-card-icon"><ShieldCheck aria-hidden="true" size={18} /></span>
          <div>
            <h3>Choose a verification method</h3>
            <p className="ovp-card-sub">Prove you control this target. Takes a couple of minutes.</p>
          </div>
        </div>
      </div>

      {expiredStatus && (
        <div className="ovp-expired" role="status">
          Previous challenge {expiredStatus.toLowerCase()}. Start a new one below.
        </div>
      )}

      <div className="ovp-methods">
        {METHODS.map(m => (
          <button
            key={m.type}
            type="button"
            onClick={() => onSelect(m.type)}
            disabled={working}
            className={`ovp-method${m.recommended ? ' ovp-method-rec' : ''} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]`}
          >
            <span className="ovp-method-icon">
              {working ? <Loader2 aria-hidden="true" size={20} style={{ animation: 'spin 1s linear infinite' }} /> : m.icon}
            </span>
            <div className="ovp-method-body">
              <div className="ovp-method-top">
                <span className="ovp-method-name">{m.label}</span>
                {m.recommended && <span className="ovp-method-badge">Recommended</span>}
              </div>
              <p className="ovp-method-desc">{m.description}</p>
              <div className="ovp-method-meta">
                <span><Clock aria-hidden="true" size={12} />{m.time}</span>
                <span><Lock aria-hidden="true" size={12} />{m.needs}</span>
              </div>
            </div>
            <ChevronRight aria-hidden="true" size={18} className="ovp-method-go" />
          </button>
        ))}
      </div>

      <div className="ovp-note">
        <ShieldCheck aria-hidden="true" size={14} />
        <span>We only check for a unique token. Nothing on your site or DNS is read or changed beyond that.</span>
      </div>
    </section>
  );
}

const UNLOCKS = [
  { icon: Zap, title: 'Scans enabled', desc: 'Run on-demand and quick scans against this target.' },
  { icon: Radar, title: 'Full attack surface analysis', desc: 'Subdomains, open ports and exposed services mapped.' },
  { icon: CalendarClock, title: 'Scan scheduling', desc: 'Recurring scans with alerts on new findings.' },
  { icon: Bot, title: 'AI PenTest available', desc: 'Autonomous testing with exploit validation.' },
];

export function WhatThisUnlocksCard() {
  const spot = useSpotlight<HTMLElement>();
  const rise: CssVars = { '--i': 2 };
  return (
    <section className="ovp-card ovp-spot ovp-rise" style={rise} aria-label="What this unlocks" {...spot}>
      <div className="ovp-card-head">
        <div className="ovp-card-title">
          <span className="ovp-card-icon"><Lock aria-hidden="true" size={18} /></span>
          <div>
            <h3>What this unlocks</h3>
            <p className="ovp-card-sub">Available as soon as ownership is verified</p>
          </div>
        </div>
        <span className="ovp-lock-chip"><Lock aria-hidden="true" size={11} />Locked</span>
      </div>
      <ul className="ovp-unlocks">
        {UNLOCKS.map(({ icon: Icon, title, desc }) => (
          <li key={title} className="ovp-unlock">
            <span className="ovp-unlock-icon"><Icon aria-hidden="true" size={16} /></span>
            <div>
              <div className="ovp-unlock-title">{title}</div>
              <p className="ovp-unlock-desc">{desc}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
