'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-header.tsx

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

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

interface BulkScanHeaderProps {
  bulkId: string;
  status: string;
  totalTargets: number;
  completedTargets: number;
  failedTargets: number;
  runningCount: number;
  findingsCount: number;
  tools: string[];
  isActive: boolean;
  completedPct: number;
  onCancelClick: () => void;
}

export function BulkScanHeader({
  bulkId, status, totalTargets, completedTargets, failedTargets,
  runningCount, findingsCount, tools, isActive, completedPct, onCancelClick,
}: BulkScanHeaderProps) {
  const router = useRouter();

  return (
    <div className="p-6" style={card}>
      <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Bulk Scan — {totalTargets} target{totalTargets !== 1 ? 's' : ''}
            </h1>
            <StatusBadge status={status} />
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)', ...mono }}>{bulkId}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {status === 'completed' && (
            <button
              onClick={() => router.push(`/dashboard/scans/bulk/${bulkId}/report`)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm transition-colors"
              style={{ color:'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.8')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              View Report
            </button>
          )}
          {status === 'completed' && (
            <Link
              href="/dashboard/targets"
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm"
              style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textDecoration: 'none' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)')}>
              ◎ View Targets
            </Link>
          )}
          {isActive && (
            <button
              onClick={onCancelClick}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm transition-colors"
              style={{ color: 'var(--status-warning)', backgroundColor: 'var(--status-warning-bg)', border: '1px solid var(--warning-border)' }}>
              Cancel Bulk Scan
            </button>
          )}
        </div>
      </div>

      {isActive && (
        <div className="mb-5">
          <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: 'var(--status-warning)', display: 'inline-block' }} />
              Scanning {totalTargets} targets...
            </span>
            <span style={{ color: 'var(--status-warning)' }}>{completedPct}%</span>
          </div>
          <div className="w-full rounded-full overflow-hidden" style={{ height: 4, backgroundColor: 'var(--border-default)' }}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${completedPct}%`, backgroundColor: 'var(--status-warning)' }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-5" style={{ borderTop: '1px solid var(--border-default)' }}>
        {[
          { label: 'Total',     value: totalTargets,     color: 'var(--text-primary)' },
          { label: 'Completed', value: completedTargets, color: 'var(--accent-primary)' },
          { label: 'Running',   value: runningCount,     color: 'var(--status-warning)' },
          { label: 'Failed',    value: failedTargets,    color: 'var(--danger)' },
          { label: 'Findings',  value: findingsCount,    color: findingsCount > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)' },
        ].map(stat => (
          <div key={stat.label}>
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
            <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border-default)' }}>
        <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Tools</p>
        <div className="flex flex-wrap gap-1.5">
          {tools.map(t => (
            <span key={t} className="px-2 py-0.5 rounded-sm text-xs"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', ...mono }}>
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
