'use client';

import React from 'react';
import Link from 'next/link';
import { Circle, ArrowSquareOut, Wrench } from '@phosphor-icons/react';

export interface RecentScan {
  id: string;
  target: string;
  status: string;
  findings_count: number;
  created_at: string;
  completed_at?: string;
}

const STATUS_COLORS: Record<string, { color: string; bg: string }> = {
  completed: { color: 'var(--status-success)', bg: 'var(--status-success-bg)' },
  running:   { color: 'var(--status-running)', bg: 'var(--status-running-bg)' },
  queued:    { color: 'var(--text-muted)',      bg: 'var(--bg-elevated)' },
  failed:    { color: 'var(--danger)',          bg: 'var(--status-error-bg)' },
  cancelled: { color: 'var(--text-muted)',      bg: 'var(--bg-elevated)' },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_COLORS[status] ?? STATUS_COLORS.queued;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
      padding: '3px 8px', borderRadius: 'var(--radius-pill)',
      color: cfg.color, backgroundColor: cfg.bg,
    }}>
      <Circle size={6} weight="fill" color={cfg.color} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function formatDate(d?: string) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function ToolRecentScans({
  recentScans,
  scansLoading,
  totalScans,
  toolId,
}: {
  recentScans: RecentScan[];
  scansLoading: boolean;
  totalScans: number;
  toolId: string;
}) {
  return (
    <div style={{
      borderRadius: 'var(--radius-md)',
      backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
            color: 'var(--text-primary)', margin: 0,
          }}>
            Recent Scans
          </p>
          <span style={{
            fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
            padding: '1px 6px', borderRadius: 'var(--radius-xs)',
            backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
            color: 'var(--text-muted)',
          }}>
            {totalScans}
          </span>
        </div>
        {recentScans.length > 0 && (
          <Link
            href="/dashboard/scans"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
              color: 'var(--accent-primary)', textDecoration: 'none',
            }}
          >
            All scans <ArrowSquareOut size={12} />
          </Link>
        )}
      </div>

      {scansLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 20px',
              borderBottom: i < 3 ? '1px solid var(--border-subtle)' : 'none',
            }}>
              <div className="skeleton" style={{ width: 120, height: 13, borderRadius: 'var(--radius-xs)' }} />
              <div className="skeleton" style={{ width: 60, height: 18, borderRadius: 'var(--radius-pill)' }} />
              <span style={{ flex: 1 }} />
              <div className="skeleton" style={{ width: 40, height: 13, borderRadius: 'var(--radius-xs)' }} />
            </div>
          ))}
        </div>
      ) : recentScans.length === 0 ? (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '36px 20px', textAlign: 'center',
        }}>
          <Wrench size={24} color="var(--text-muted)" style={{ marginBottom: 8 }} />
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
            color: 'var(--text-secondary)', margin: '0 0 4px 0',
          }}>
            No scans run yet
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 12,
            color: 'var(--text-muted)', margin: 0,
          }}>
            Use the form above to run your first scan with this tool.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {recentScans.map((scan, idx) => (
            <Link
              key={scan.id}
              href={`/dashboard/scans/${scan.id}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 20px', textDecoration: 'none',
                borderBottom: idx < recentScans.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                transition: 'background-color var(--transition-fast)',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500,
                  color: 'var(--text-primary)', margin: '0 0 2px 0',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {scan.target}
                </p>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11,
                  color: 'var(--text-muted)', margin: 0,
                }}>
                  {formatDate(scan.created_at)}
                </p>
              </div>

              <StatusBadge status={scan.status} />

              <span style={{
                fontFamily: 'var(--font-sans)', fontSize: 12,
                color: scan.findings_count > 0 ? 'var(--sev-high)' : 'var(--text-muted)',
                fontWeight: scan.findings_count > 0 ? 600 : 400,
                minWidth: 60, textAlign: 'right',
              }}>
                {scan.findings_count} {scan.findings_count === 1 ? 'finding' : 'findings'}
              </span>

              <ArrowSquareOut size={13} color="var(--text-muted)" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
