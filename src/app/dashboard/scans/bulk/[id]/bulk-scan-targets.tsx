'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-targets.tsx

import React from 'react';
import Link from 'next/link';
import { formatDate } from '@/features/findings/services/findings.service';
import { deriveExecutionSummary, coverageCompactLabel } from '@/lib/utils/execution-coverage';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

const STATUS_CFG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
  completed:  { color:'var(--accent-primary)',   bg: 'var(--accent-subtle)',      border: 'var(--accent-border)',    dot:'var(--accent-primary)' },
  running:    { color: 'var(--status-warning)',   bg: 'var(--status-warning-bg)',  border: 'var(--warning-border)',   dot: 'var(--status-warning)' },
  queued:     { color: 'var(--text-muted)',       bg: 'var(--bg-elevated)',        border: 'var(--border-default)',   dot: 'var(--text-muted)' },
  failed:     { color: 'var(--danger)',           bg: 'var(--danger-dim)',         border: 'var(--danger-border)',    dot: 'var(--danger)' },
  cancelled:  { color: 'var(--text-muted)',       bg: 'var(--bg-elevated)',        border: 'var(--border-default)',   dot: 'var(--text-muted)' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.queued;
  return (
    <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-bold"
      style={{ color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`, ...mono }}>
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: cfg.dot }} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`;
}

export interface ChildScan {
  id:               string;
  scan_id?:         string;
  target:           string;
  status:           string;
  findings_count?:  number;
  duration_seconds?: number | null;
  started_at?:      string | null;
  completed_at?:    string | null;
  error?:           string | null;
  tool_statuses?:   Record<string, string> | null;
  tools?:           string[];
  tool_errors?:     Record<string, string> | null;
}

interface BulkScanTargetsProps {
  childScans: ChildScan[];
}

export function BulkScanTargets({ childScans }: BulkScanTargetsProps) {
  if (childScans.length === 0) return null;

  return (
    <div style={card}>
      <style>{`
        .bst-col-duration { }
        .bst-col-started  { }
        @media (max-width: 639px) {
          .bst-col-duration { display: none !important; }
          .bst-col-started  { display: none !important; }
        }
      `}</style>
      <div className="flex items-center gap-2 px-5 py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Per-Target Status</span>
        <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>{childScans.length} scans</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
              {[
                { h: 'Target',   cls: '' },
                { h: 'Status',   cls: '' },
                { h: 'Findings', cls: '' },
                { h: 'Duration', cls: 'bst-col-duration' },
                { h: 'Started',  cls: 'bst-col-started' },
                { h: '',         cls: '' },
              ].map(({ h, cls }, i) => (
                <th key={i} className={`px-4 py-2.5 text-left font-medium uppercase tracking-wider ${cls}`}
                  style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {childScans.map((scan, idx) => {
              const sid = scan.scan_id ?? scan.id;
              return (
                <tr key={sid}
                  style={{ borderBottom: idx < childScans.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                  <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)', ...mono }}>{scan.target}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1 items-start">
                      <StatusBadge status={scan.status} />
                      {(() => {
                        const execSummary = deriveExecutionSummary(scan.status, scan.tool_statuses, scan.tools ?? []);
                        const label = coverageCompactLabel(execSummary);
                        if (!label) return null;
                        return (
                          <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 'var(--radius-sm)', fontWeight: 600, fontFamily: 'var(--font-mono)', backgroundColor: execSummary.coverage === 'no_success' ? 'var(--status-error-bg)' : 'var(--warning-dim)', color: execSummary.coverage === 'no_success' ? 'var(--danger)' : 'var(--status-warning)', border: `1px solid ${execSummary.coverage === 'no_success' ? 'var(--danger-border)' : 'var(--warning-border)'}`, whiteSpace: 'nowrap' }}>
                            {label}
                          </span>
                        );
                      })()}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span style={{ color: (scan.findings_count ?? 0) > 0 ? 'var(--sev-high-text)' : 'var(--text-muted)', fontWeight: (scan.findings_count ?? 0) > 0 ? 700 : 400 }}>
                      {scan.findings_count ?? '—'}
                    </span>
                  </td>
                  <td className="bst-col-duration px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    {scan.duration_seconds ? formatDuration(scan.duration_seconds) : '—'}
                  </td>
                  <td className="bst-col-started px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    {scan.started_at ? formatDate(scan.started_at) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {sid && (
                      <Link href={`/dashboard/scans/${sid}`} className="text-xs transition-colors hover:opacity-70" style={{ color:'var(--accent-primary)' }}>
                        Details →
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
