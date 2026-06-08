'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';

const DISMISS_KEY      = 'ptk_briefing_dismissed_until';
const DISMISS_HOURS    = 24;

// ── Types ─────────────────────────────────────────────────────────────────────

interface Briefing {
  score_summary:    string;
  change_reason:    string;
  needs_attention:  string[];
  positive_note:    string | null;
  current_score:    number;
  score_7_days_ago: number;
  score_delta:      number;
  generated_at:     string;
  model:            string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function isDismissed(): boolean {
  try {
    const until = localStorage.getItem(DISMISS_KEY);
    if (!until) return false;
    return Date.now() < parseInt(until, 10);
  } catch {
    return false;
  }
}

function dismiss(): void {
  try {
    const until = Date.now() + DISMISS_HOURS * 60 * 60 * 1000;
    localStorage.setItem(DISMISS_KEY, String(until));
  } catch { /* localStorage not available */ }
}

function deltaLabel(delta: number): { text: string; color: string } {
  if (delta > 5)  return { text: `↑ ${delta} pts`,  color: 'var(--accent-primary)'  };
  if (delta < -5) return { text: `↓ ${Math.abs(delta)} pts`, color: 'var(--danger)' };
  return { text: '→ stable', color: 'var(--text-muted)' };
}

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--accent-primary)';
  if (score >= 60) return 'var(--status-warning)';
  return 'var(--danger)';
}

// ── Main component ────────────────────────────────────────────────────────────

export default function DashboardBriefing() {
  const [briefing,   setBriefing]   = useState<Briefing | null>(null);
  const [visible,    setVisible]    = useState(false);
  const [dismissed,  setDismissed]  = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  const fetchBriefing = useCallback(async () => {
    if (isDismissed()) {
      setDismissed(true);
      return;
    }
    try {
      const res  = await ptkClient.get('/api/v1/dashboard/briefing', { timeout: 10000 });
      const data = res.data;
      if (data?.status === 'ready' && data.briefing) {
        setBriefing(data.briefing as Briefing);
        setVisible(true);
      }
    } catch {
      setUnavailable(true);
    }
  }, []);

  useEffect(() => { fetchBriefing(); }, [fetchBriefing]);

  const handleDismiss = () => {
    dismiss();
    setDismissed(true);
    setVisible(false);
    setUnavailable(false);
  };

  if (dismissed) return null;

  if (unavailable) {
    return (
      <div style={{
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-card)',
        padding: '14px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        fontFamily: 'var(--font-sans)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%',
            backgroundColor: 'var(--text-muted)', flexShrink: 0,
          }} />
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            AI briefing unavailable — will retry on next refresh
          </span>
        </div>
        <button
          onClick={handleDismiss}
          aria-label="Dismiss"
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 12, color: 'var(--text-muted)', padding: '4px 8px',
          }}
        >
          ✕
        </button>
      </div>
    );
  }

  if (!visible || !briefing) return null;

  const { text: deltaText, color: deltaColor } = deltaLabel(briefing.score_delta);
  const sc = scoreColor(briefing.current_score);
  const date = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  return (
    <div
      style={{
        fontFamily: 'var(--font-sans)',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--accent-border)',
        backgroundColor: 'var(--bg-card)',
        overflow: 'hidden',
        borderTop: '2px solid var(--accent-primary)',
      }}
    >
      <style>{`
        .db-date { }
        .db-actions { flex-wrap: wrap; }
        @media (max-width: 479px) {
          .db-date    { display: none !important; }
          .db-actions { flex-direction: column !important; align-items: stretch !important; }
          .db-actions a { text-align: center; justify-content: center; }
        }
      `}</style>

      {/* ── Header ── */}
      <div
        style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          padding:        '10px 16px',
          borderBottom:   '1px solid var(--border-default)',
          backgroundColor:'var(--accent-subtle)',
          gap:            12,
          flexWrap:       'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%',
            backgroundColor: 'var(--accent-primary)', flexShrink: 0,
            boxShadow: '0 0 0 3px color-mix(in srgb, var(--accent-primary) 20%, transparent)',
          }} />

          <span style={{
            fontSize: 10, fontWeight: 700,
            letterSpacing: '0.08em', color: 'var(--accent-primary)',
            flexShrink: 0,
          }}>
            SECURITY BRIEFING
          </span>

          <span className="db-date" style={{ fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            — {date}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Score chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              fontSize: 11, fontWeight: 800, color: sc,
              fontFamily: 'var(--font-mono)',
            }}>
              {briefing.current_score}
            </span>
            <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>/100</span>
            <span style={{
              fontSize: 9, fontWeight: 700,
              padding: '1px 6px', borderRadius: 'var(--radius-sm)',
              color: deltaColor,
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              fontFamily: 'var(--font-mono)',
            }}>
              {deltaText}
            </span>
          </div>

          {/* Dismiss */}
          <button
            onClick={handleDismiss}
            aria-label="Dismiss briefing for 24 hours"
            style={{
              width: 22, height: 22,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 'var(--radius-sm)', cursor: 'pointer',
              fontSize: 10, color: 'var(--text-muted)',
              backgroundColor: 'transparent',
              border: '1px solid transparent',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLElement;
              el.style.color           = 'var(--text-secondary)';
              el.style.borderColor     = 'var(--border-default)';
              el.style.backgroundColor = 'var(--bg-elevated)';
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLElement;
              el.style.color           = 'var(--text-muted)';
              el.style.borderColor     = 'transparent';
              el.style.backgroundColor = 'transparent';
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Score summary + change reason */}
        <div>
          <p style={{
            fontSize: 12, lineHeight: 1.75,
            color: 'var(--text-secondary)', margin: 0,
          }}>
            {briefing.score_summary}
            {briefing.change_reason && briefing.change_reason !== briefing.score_summary && (
              <> {briefing.change_reason}</>
            )}
          </p>
        </div>

        {/* Needs attention list */}
        {briefing.needs_attention.length > 0 && (
          <div>
            <p style={{
              fontSize: 9, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.10em', color: 'var(--text-muted)',
              margin: '0 0 8px',
            }}>
              Needs attention today
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {briefing.needs_attention.slice(0, 3).map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display:    'flex',
                    alignItems: 'flex-start',
                    gap:        8,
                    padding:    '7px 10px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: idx === 0
                      ? 'color-mix(in srgb, var(--danger) 6%, transparent)'
                      : 'var(--bg-elevated)',
                    border: `1px solid ${idx === 0 ? 'var(--danger-border)' : 'var(--border-default)'}`,
                  }}
                >
                  <span style={{
                    fontSize: 9, fontWeight: 700, flexShrink: 0,
                    marginTop: 1,
                    color: idx === 0 ? 'var(--danger)' : 'var(--text-muted)',
                  }}>
                    {idx + 1}
                  </span>
                  <span style={{
                    fontSize: 11, lineHeight: 1.6,
                    color: 'var(--text-secondary)',
                  }}>
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Positive note + actions row */}
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12, flexWrap: 'wrap',
          paddingTop: 8,
          borderTop: '1px solid var(--border-subtle, var(--border-default))',
        }}>
          {briefing.positive_note ? (
            <p style={{
              fontSize: 11, color: 'var(--accent-primary)',
              margin: 0, display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ opacity: 0.7 }}>✓</span>
              {briefing.positive_note}
            </p>
          ) : (
            <span />
          )}

          <div className="db-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <Link
              href="/dashboard/findings?severity=critical&status=open"
              style={{
                fontSize: 10, fontWeight: 700,
                color: 'var(--danger)',
                textDecoration: 'none',
                padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--danger-border)',
                backgroundColor: 'var(--danger-dim)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              Review critical →
            </Link>
            <Link
              href="/dashboard/targets"
              style={{
                fontSize: 10, fontWeight: 700,
                color: 'var(--text-muted)',
                textDecoration: 'none',
                padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-elevated)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              All targets →
            </Link>
          </div>
        </div>

        {/* Powered by */}
        <p style={{
          fontSize: 9, color: 'var(--text-muted)',
          margin: 0,
        }}>
          Powered by Pentoolkit · Updates daily
        </p>
      </div>
    </div>
  );
}
