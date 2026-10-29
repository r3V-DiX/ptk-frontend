'use client';
// src/features/targets/components/OwnershipHistory.tsx
// Past challenge history table for the verified state.

import React from 'react';
import { History } from 'lucide-react';
import type { ChallengeHistoryItem } from '../services/targets.ownership-history';
import type { CssVars } from './useOwnershipMotion';
import './ownership-panel.css';

interface Props {
  challenges: ChallengeHistoryItem[];
  loading: boolean;
}

const STATUS_STYLE: Record<string, React.CSSProperties> = {
  VERIFIED:  { color: 'var(--status-success)',  background: 'var(--status-success-bg)',  border: '1px solid rgba(34,197,94,0.25)',  borderRadius: 4, padding: '1px 7px', fontSize: 11, fontWeight: 600 },
  EXPIRED:   { color: 'var(--sev-medium-text)', background: 'var(--sev-medium-bg)',      border: '1px solid var(--sev-medium-border)', borderRadius: 4, padding: '1px 7px', fontSize: 11, fontWeight: 600 },
  EXHAUSTED: { color: 'var(--sev-medium-text)', background: 'var(--sev-medium-bg)',      border: '1px solid var(--sev-medium-border)', borderRadius: 4, padding: '1px 7px', fontSize: 11, fontWeight: 600 },
  REVOKED:   { color: 'var(--text-muted)',      background: 'var(--bg-elevated)',         border: '1px solid var(--border-default)',    borderRadius: 4, padding: '1px 7px', fontSize: 11, fontWeight: 600 },
  PENDING:   { color: 'var(--accent-primary-text)', background: 'var(--accent-primary-muted)', border: '1px solid rgba(109,93,251,0.25)', borderRadius: 4, padding: '1px 7px', fontSize: 11, fontWeight: 600 },
};

const METHOD_LABEL: Record<string, string> = {
  DNS_TXT:        'DNS TXT',
  HTTP_WELL_KNOWN: 'HTTP File',
};

function fmt(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function OwnershipHistory({ challenges, loading }: Props) {
  if (loading) {
    return <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '8px 0' }}>Loading history…</div>;
  }
  if (!challenges.length) return null;

  const rise: CssVars = { '--i': 1 };

  return (
    <section className="ovp-history ovp-rise" style={rise} aria-label="Verification history">
      <div className="ovp-history-head">
        <div className="ovp-card-title">
          <span className="ovp-card-icon" aria-hidden="true"><History size={18} /></span>
          <h3>Verification History</h3>
        </div>
        <span className="ovp-card-chip">{challenges.length} {challenges.length === 1 ? 'challenge' : 'challenges'}</span>
      </div>
      <div className="ovp-history-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Method</th>
              <th scope="col">Status</th>
              <th scope="col">Attempts</th>
              <th scope="col">Created</th>
              <th scope="col">Completed</th>
            </tr>
          </thead>
          <tbody>
            {challenges.map(ch => (
              <tr key={ch.id}>
                <td>{METHOD_LABEL[ch.challenge_type] ?? ch.challenge_type}</td>
                <td><span style={STATUS_STYLE[ch.status] ?? STATUS_STYLE['REVOKED']}>{ch.status}</span></td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{ch.attempts}/{ch.max_attempts}</td>
                <td>{fmt(ch.created_at)}</td>
                <td>{fmt(ch.verified_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
