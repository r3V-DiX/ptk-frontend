'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { ScoreHistoryChart } from './ScoreHistoryChart';
import { staggerIn } from '@/lib/animations';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
  backgroundColor: 'var(--bg-card)',
  border:          '1px solid var(--border-default)',
  borderRadius:    'var(--radius-lg)',
  boxShadow:       'var(--shadow-card)',
  ...extra,
});

type FetchState = 'loading' | 'error' | 'done';

const SEV_CONFIG = [
  { key: 'critical' as const, label: 'Critical', dot: 'var(--sev-critical-dot)', color: 'var(--sev-critical)', text: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
  { key: 'high'     as const, label: 'High',     dot: 'var(--sev-high-dot)',     color: 'var(--sev-high)',     text: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
  { key: 'medium'   as const, label: 'Medium',   dot: 'var(--sev-medium-dot)',   color: 'var(--sev-medium)',   text: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
  { key: 'low'      as const, label: 'Low',      dot: 'var(--sev-low-dot)',      color: 'var(--sev-low)',      text: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
  { key: 'info'     as const, label: 'Info',     dot: 'var(--sev-info-dot)',     color: 'var(--sev-info)',     text: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)'     },
];

interface AttentionTarget { target: string; id?: string; critical: number; high: number; total: number }

interface CritFinding { id: string; title: string; severity: string; tool: string; target: string; scan_id: string; status: string }

interface Props {
  totalV:         number;
  vulnBySeverity: Record<string, number>;
  attentionList:  AttentionTarget[];
  scoreHistory:   { score: number; recorded_at: string }[];
}

function CriticalFindingsFeed() {
  const [findings,  setFindings]  = useState<CritFinding[]>([]);
  const [fetchState, setFetchState] = useState<FetchState>('loading');

  useEffect(() => {
    // Backend accepts a single severity value only — fetch critical and high separately
    const fetchSev = (sev: string) =>
      ptkClient.get('/api/v1/findings/', {
        params: { severity: sev, status: 'open', limit: 6, offset: 0 }
      }).then(res => {
        const raw = res.data;
        return (Array.isArray(raw) ? raw : (raw?.items ?? raw?.findings ?? [])) as CritFinding[];
      });

    Promise.all([fetchSev('critical'), fetchSev('high')]).then(([crits, highs]) => {
      const merged = [...crits, ...highs];
      // stable sort: critical first, then high
      merged.sort((a, b) => (a.severity === 'critical' ? -1 : 1) - (b.severity === 'critical' ? -1 : 1));
      setFindings(merged.slice(0, 6));
      setFetchState('done');
    }).catch(() => setFetchState('error'));
  }, []);

  if (fetchState === 'loading') return (
    <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
      <div style={{ width: 12, height: 12, borderRadius: '50%', border: '1.5px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'dash-spin 0.7s linear infinite' }} />
      <span style={{ fontSize: 12 }}>Loading…</span>
    </div>
  );

  if (fetchState === 'error') return (
    <div style={{ padding: '20px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
      <AlertTriangle size={14} color="var(--status-warning)" />
      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Could not load findings — check connection</span>
    </div>
  );

  if (findings.length === 0) return (
    <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
      <CheckCircle2 size={20} color="var(--status-success)" strokeWidth={1.5} />
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>No open critical or high findings</p>
    </div>
  );

  return (
    <div>
      {findings.map((f, i) => (
        <Link key={f.id} href={`/dashboard/findings?scan=${f.scan_id}`}
          style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '9px 16px', textDecoration: 'none', borderBottom: i < findings.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 0.1s', ...staggerIn(i, 'fade-in', 20) }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>
          <span style={{ marginTop: 3, width: 6, height: 6, borderRadius: '50%', flexShrink: 0, display: 'block', backgroundColor: f.severity === 'critical' ? 'var(--sev-critical-dot)' : 'var(--sev-high-dot)' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.title}</p>
            <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>{f.target}</p>
          </div>
          <span style={{ flexShrink: 0, fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 3, textTransform: 'uppercase' as const, letterSpacing: '0.05em', color: f.severity === 'critical' ? 'var(--sev-critical-text)' : 'var(--sev-high-text)', backgroundColor: f.severity === 'critical' ? 'var(--sev-critical-bg)' : 'var(--sev-high-bg)', border: `1px solid ${f.severity === 'critical' ? 'var(--sev-critical-border)' : 'var(--sev-high-border)'}` }}>
            {f.severity}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function DashboardRightCol({ totalV, vulnBySeverity, attentionList, scoreHistory }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Exposure Distribution */}
      <div style={card({ padding: 16 })}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Which vulnerabilities are open?</span>
          <Link href="/dashboard/findings" style={{ fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none' }}>View all →</Link>
        </div>

        {totalV === 0 ? (
          <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
            <CheckCircle2 size={20} color="var(--status-success)" strokeWidth={1.5} />
            <p style={{ fontSize: 12, color: 'var(--status-success)', margin: 0, fontWeight: 500 }}>No open findings</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {SEV_CONFIG.map(({ key, label, dot, color, text, bg, border }) => {
              const count = vulnBySeverity[key] ?? 0;
              const pct   = totalV > 0 ? Math.min(100, Math.round((count / totalV) * 100)) : 0;
              return (
                <Link key={key} href={`/dashboard/findings?severity=${key}`}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', transition: 'opacity 0.1s' }}
                  onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.72')}
                  onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: dot, flexShrink: 0, display: 'block' }} />
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', width: 48, flexShrink: 0 }}>{label}</span>
                  <div style={{ flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'var(--bg-elevated)' }}>
                    <div style={{ height: '100%', borderRadius: 3, width: `${pct}%`, backgroundColor: color, transition: 'width 0.7s ease' }} />
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: count > 0 ? text : 'var(--text-muted)', backgroundColor: count > 0 ? bg : 'transparent', border: count > 0 ? `1px solid ${border}` : '1px solid transparent', borderRadius: 4, padding: '1px 6px', flexShrink: 0, fontFamily: 'var(--font-mono)', minWidth: 28, textAlign: 'right' as const }}>
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* What requires immediate action? */}
      <div style={card({ padding: 0, overflow: 'hidden' })}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 16px', borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={12} color="var(--sev-critical-text)" />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>What requires immediate action?</span>
          </div>
          <Link href="/dashboard/findings?severity=critical" style={{ fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none' }}>View all →</Link>
        </div>
        <CriticalFindingsFeed />
      </div>

      {/* Which assets are at risk? */}
      {attentionList.length > 0 && (
        <div style={card({ padding: 0, overflow: 'hidden' })}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 16px', borderBottom: '1px solid var(--border-default)' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Which assets are at risk?</span>
            <Link href="/dashboard/targets" style={{ fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none' }}>View targets →</Link>
          </div>
          {attentionList.map((t, i) => {
            const href = t.id ? `/dashboard/targets/${t.id}` : `/dashboard/scans?target=${encodeURIComponent(t.target)}`;
            return (
              <Link key={t.target} href={href}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 16px', textDecoration: 'none', borderBottom: i < attentionList.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 0.1s', ...staggerIn(i, 'fade-in', 30) }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: t.critical > 0 ? 'var(--sev-critical-dot)' : 'var(--sev-high-dot)', flexShrink: 0, display: 'block' }} />
                <span style={{ flex: 1, fontSize: 11, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>{t.target}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  {t.critical > 0 && <span style={{ fontSize: 10, color: 'var(--sev-critical-text)', fontWeight: 500 }}>{t.critical} crit</span>}
                  {t.critical > 0 && t.high > 0 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>·</span>}
                  {t.high > 0 && <span style={{ fontSize: 10, color: 'var(--sev-high-text)', fontWeight: 500 }}>{t.high} high</span>}
                  {t.critical === 0 && t.high === 0 && t.total > 0 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{t.total} findings</span>}
                </div>
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6h8M6 2l4 4-4 4" stroke="var(--text-muted)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            );
          })}
        </div>
      )}

      {/* Score Trend */}
      {scoreHistory.length > 1 && (
        <div style={card({ padding: 16 })}>
          <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 14px' }}>How is our posture trending?</p>
          <ScoreHistoryChart data={scoreHistory} />
        </div>
      )}
    </div>
  );
}
