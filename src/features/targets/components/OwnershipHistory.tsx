'use client';
// src/features/targets/components/OwnershipHistory.tsx
// Past challenge history table for the verified state.

import React from 'react';
import type { ChallengeHistoryItem } from '../services/targets.ownership-history';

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

  const thStyle: React.CSSProperties = { padding: '7px 10px', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'left', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)' };
  const tdStyle: React.CSSProperties = { padding: '8px 10px', fontSize: 12, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-default)' };

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <div style={{ padding: '12px 16px 8px', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-default)' }}>
        Verification History
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={thStyle}>Method</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Attempts</th>
              <th style={thStyle}>Created</th>
              <th style={thStyle}>Completed</th>
            </tr>
          </thead>
          <tbody>
            {challenges.map(ch => (
              <tr key={ch.id}>
                <td style={tdStyle}>{METHOD_LABEL[ch.challenge_type] ?? ch.challenge_type}</td>
                <td style={{ ...tdStyle }}>
                  <span style={STATUS_STYLE[ch.status] ?? STATUS_STYLE['REVOKED']}>{ch.status}</span>
                </td>
                <td style={{ ...tdStyle, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                  {ch.attempts}/{ch.max_attempts}
                </td>
                <td style={tdStyle}>{fmt(ch.created_at)}</td>
                <td style={tdStyle}>{fmt(ch.verified_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
