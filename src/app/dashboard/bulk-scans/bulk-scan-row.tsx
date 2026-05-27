'use client';
// src/app/dashboard/bulk-scans/bulk-scan-row.tsx

import React from 'react';
import Link from 'next/link';

export interface BulkScanRow {
  id:                string;
  status:            string;
  total_targets:     number;
  completed_targets: number;
  failed_targets:    number;
  total_findings:    number;
  tools:             string[];
  parent_target:     string | null;
  created_at:        string;
  started_at?:       string;
  completed_at?:     string;
}

const STATUS_CFG: Record<string, { color: string; bg: string; border: string }> = {
  completed: { color: 'var(--accent-primary)',    bg: 'var(--accent-subtle)',      border: 'var(--accent-border)'      },
  running:   { color: 'var(--status-warning)',    bg: 'var(--status-warning-bg)',  border: 'var(--warning-border)'     },
  queued:    { color: 'var(--text-muted)',         bg: 'var(--bg-elevated)',        border: 'var(--border-default)'     },
  failed:    { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)',    border: 'var(--sev-critical-border)'},
  cancelled: { color: 'var(--text-muted)',         bg: 'var(--bg-elevated)',        border: 'var(--border-default)'     },
};

export function timeAgo(d?: string): string {
  if (!d) return '—';
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function findingsColor(n: number) {
  if (n === 0) return 'var(--text-muted)';
  if (n >= 15) return 'var(--sev-critical-text)';
  if (n >= 5)  return 'var(--sev-high-text)';
  return 'var(--text-primary)';
}

function StatusPill({ status }: { status: string }) {
  const cfg    = STATUS_CFG[status] ?? STATUS_CFG.queued;
  const active = status === 'running' || status === 'queued';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 8px', borderRadius: 2, fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-sans)', color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}>
      <span className={active ? 'animate-ping' : ''} style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: cfg.color, display: 'inline-block', flexShrink: 0 }} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

interface BulkScanRowProps {
  scan:       BulkScanRow;
  isLast:     boolean;
  onRowClick: (id: string) => void;
}

export function BulkScanRowComponent({ scan, isLast, onRowClick }: BulkScanRowProps) {
  const tools        = scan.tools ?? [];
  const visibleTools = tools.slice(0, 3);
  const extraTools   = tools.length > 3 ? tools.length - 3 : 0;

  return (
    <tr
      style={{ borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)', cursor: 'pointer', transition: 'background 0.1s' }}
      onClick={() => onRowClick(scan.id)}
      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
    >
      {/* Targets */}
      <td style={{ padding: '14px 20px' }}>
        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: scan.parent_target ? 'var(--font-mono)' : 'var(--font-sans)' }}>
          {scan.parent_target ?? `${scan.total_targets} target${scan.total_targets !== 1 ? 's' : ''}`}
        </div>
        {scan.parent_target && scan.total_targets > 1 && (
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-sans)' }}>
            +{scan.total_targets - 1} more
          </div>
        )}
      </td>

      {/* Status */}
      <td style={{ padding: '14px 20px' }}><StatusPill status={scan.status} /></td>

      {/* Findings */}
      <td className="bsl-col-findings" style={{ padding: '14px 20px' }}>
        <span style={{ fontWeight: 700, fontSize: 15, color: findingsColor(scan.total_findings), fontFamily: 'var(--font-sans)' }}>
          {scan.total_findings}
        </span>
      </td>

      {/* Tools */}
      <td className="bsl-col-tools" style={{ padding: '14px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {visibleTools.map(t => (
            <span key={t} style={{ fontSize: 11, padding: '2px 6px', borderRadius: 2, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>{t}</span>
          ))}
          {extraTools > 0 && (
            <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 2, fontFamily: 'var(--font-sans)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>+{extraTools}</span>
          )}
        </div>
      </td>

      {/* Date */}
      <td className="bsl-col-date" style={{ padding: '14px 20px', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', fontSize: 12, whiteSpace: 'nowrap' }}>
        {timeAgo(scan.created_at)}
      </td>

      {/* Actions */}
      <td style={{ padding: '14px 16px', textAlign: 'right' }} onClick={e => e.stopPropagation()}>
        <Link
          href={`/dashboard/scans/bulk/${encodeURIComponent(scan.id)}`}
          style={{ display: 'inline-block', fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 2, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.7')}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
        >
          View →
        </Link>
      </td>
    </tr>
  );
}
