'use client';
// src/features/targets/components/MethodSelectionCard.tsx
// Method selection comparison card for the unverified / no-challenge state.

import React from 'react';
import { Globe, FileText, Loader2 } from 'lucide-react';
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
  icon: React.ReactNode;
}

const METHODS: MethodOption[] = [
  {
    type: 'DNS_TXT',
    label: 'DNS TXT Record',
    description: 'Works anywhere — no server access needed, just your DNS control panel.',
    recommended: true,
    icon: <Globe aria-hidden="true" size={18} />,
  },
  {
    type: 'HTTP_WELL_KNOWN',
    label: 'HTTP File',
    description: 'Place one file on your web server — requires a deployed, publicly reachable site.',
    icon: <FileText aria-hidden="true" size={18} />,
  },
];

export function MethodSelectionCard({ onSelect, working, expiredStatus }: Props) {
  const spot = useSpotlight<HTMLElement>();
  const rise: CssVars = { '--i': 1 };

  return (
    <section className="ovp-card ovp-spot ovp-rise" style={rise} aria-label="Choose a verification method" {...spot}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>
        Choose a verification method
      </div>

      {expiredStatus && (
        <div style={{ fontSize: 11, color: 'var(--sev-medium-text)', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)', padding: '5px 10px', marginBottom: 12 }}>
          Previous challenge {expiredStatus.toLowerCase()}. Start a new one below.
        </div>
      )}

      {METHODS.map(m => (
        <button
          key={m.type}
          onClick={() => onSelect(m.type)}
          disabled={working}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]"
          style={{
            display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 14px',
            background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer',
            textAlign: 'left', opacity: working ? 0.7 : 1, width: '100%', marginBottom: 12,
          }}
        >
          <span style={{ color: 'var(--accent-primary)', marginTop: 1, flexShrink: 0 }}>
            {working ? <Loader2 aria-hidden="true" size={18} style={{ animation: 'spin 1s linear infinite' }} /> : m.icon}
          </span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{m.label}</span>
              {m.recommended && (
                <span style={{ fontSize: 10, fontWeight: 600, padding: '1px 6px', background: 'var(--accent-primary-muted)', color: 'var(--accent-primary-text)', borderRadius: 3 }}>
                  Recommended
                </span>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{m.description}</div>
          </div>
        </button>
      ))}
    </section>
  );
}

export function WhatThisUnlocksCard() {
  const unlocks = [
    'Scans enabled',
    'Full attack surface analysis',
    'Scan scheduling',
    'AI PenTest available',
  ];
  const spot = useSpotlight<HTMLElement>();
  const rise: CssVars = { '--i': 2 };
  return (
    <section className="ovp-card ovp-spot ovp-rise" style={rise} aria-label="What this unlocks" {...spot}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>
        What this unlocks
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {unlocks.map(u => (
          <li key={u} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ color: 'var(--status-success)', fontSize: 14, lineHeight: 1 }}>✓</span>
            {u}
          </li>
        ))}
      </ul>
    </section>
  );
}
