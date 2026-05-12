'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import { ScanStatusBadge } from '@/components/scans/ScanStatusBadge';

interface SeveritySummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

interface HistoryItem {
  scan_id: string;
  status: string;
  target: string;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  findings_count: number;
  severity_summary: SeveritySummary;
}

interface Props {
  scheduledScanId: string;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatStarted(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  if (hrs < 48) return 'yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const SEV_COLORS: Record<string, string> = {
  critical: 'var(--sev-critical)',
  high: 'var(--sev-high)',
  medium: 'var(--sev-medium)',
  low: 'var(--sev-low)',
};

export default function ScheduledScanHistory({ scheduledScanId }: Props) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ptkClient
      .get(`/api/v1/scheduled-scans/${scheduledScanId}/history`, {
        params: { limit: 20, offset: 0 },
      })
      .then((r) => setItems(r.data.items ?? r.data))
      .catch(() => setError('Failed to load run history'))
      .finally(() => setLoading(false));
  }, [scheduledScanId]);

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border-default)',
        }}
      >
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
          }}
        >
          Run History
        </span>
      </div>

      {loading && (
        <div style={{ padding: '20px' }}>
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: 36, marginBottom: 8, borderRadius: 'var(--radius-sm)' }}
            />
          ))}
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '32px 20px',
            textAlign: 'center',
            color: 'var(--status-error)',
            fontSize: 13,
            fontFamily: 'var(--font-sans)',
          }}
        >
          {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div
          style={{
            padding: '48px 20px',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: 13,
            fontFamily: 'var(--font-sans)',
          }}
        >
          No runs yet
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                {['Started', 'Status', 'Duration', 'Findings', 'Severity'].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '10px 16px',
                      textAlign: 'left',
                      fontSize: 11,
                      fontWeight: 500,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--text-secondary)',
                      backgroundColor: 'var(--bg-elevated)',
                      whiteSpace: 'nowrap',
                      fontFamily: 'var(--font-sans)',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr
                  key={item.scan_id}
                  style={{
                    borderBottom:
                      idx < items.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                    cursor: 'pointer',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = 'transparent')
                  }
                >
                  <td style={{ padding: '10px 16px', fontFamily: 'var(--font-sans)' }}>
                    <Link
                      href={`/dashboard/scans/${item.scan_id}`}
                      style={{ color: 'var(--text-primary)', textDecoration: 'none' }}
                    >
                      {formatStarted(item.started_at)}
                    </Link>
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <ScanStatusBadge status={item.status} size="sm" />
                  </td>
                  <td
                    style={{
                      padding: '10px 16px',
                      color: 'var(--text-secondary)',
                      fontFamily: 'var(--font-sans)',
                    }}
                  >
                    {formatDuration(item.duration_seconds)}
                  </td>
                  <td
                    style={{
                      padding: '10px 16px',
                      color: item.findings_count > 0
                        ? 'var(--text-primary)'
                        : 'var(--text-muted)',
                      fontWeight: item.findings_count > 0 ? 600 : 400,
                      fontFamily: 'var(--font-sans)',
                    }}
                  >
                    {item.findings_count > 0 ? item.findings_count : '—'}
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {Object.entries(item.severity_summary)
                        .filter(
                          ([key, val]) => val > 0 && key in SEV_COLORS
                        )
                        .map(([key, val]) => (
                          <span
                            key={key}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              padding: '2px 6px',
                              borderRadius: 'var(--radius-pill)',
                              fontSize: 10,
                              fontWeight: 600,
                              color: SEV_COLORS[key],
                              backgroundColor: `var(--sev-${key}-bg)`,
                              fontFamily: 'var(--font-sans)',
                            }}
                          >
                            {val}
                          </span>
                        ))}
                      {Object.entries(item.severity_summary).every(
                        ([key, val]) => !(key in SEV_COLORS) || val === 0
                      ) && (
                        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                          {'—'}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
