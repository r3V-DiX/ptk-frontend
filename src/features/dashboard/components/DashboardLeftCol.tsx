'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Shield, BarChart2 } from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import ToolPill    from '@/components/ui/ToolPill';
import { ActivityChart } from './ActivityChart';
import { FindingsPills } from '@/features/scans/components/ScanRowParts';
import { staggerIn } from '@/lib/animations';
import { timeAgo } from '@/lib/utils/time';
import { deriveExecutionSummary, coverageCompactLabel } from '@/lib/utils/execution-coverage';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
  backgroundColor: 'var(--bg-card)',
  border:          '1px solid var(--border-default)',
  borderRadius:    'var(--radius-lg)',
  boxShadow:       'var(--shadow-card)',
  ...extra,
});

interface RecentScanItem {
  id:                    string;
  target:                string;
  status:                string;
  tools_used:            string[];
  started_at:            string;
  vulnerabilities_found: number;
  findings_by_severity?: Record<string, number> | null;
  tool_statuses?:        Record<string, string> | null;
  total_tools?:          number | null;
  completed_tools?:      number | null;
}

interface ActivityPoint { date: string; scans: number; vulnerabilities: number }

interface Props {
  recentScans:   RecentScanItem[];
  activityTrend: ActivityPoint[];
}

export function DashboardLeftCol({ recentScans, activityTrend }: Props) {
  const ACTIVE = new Set(['queued', 'initializing', 'running', 'cancelling']);
  const nonRunning = recentScans.filter(s => !ACTIVE.has(s.status));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Scan History */}
      <div style={card({ padding: 0, overflow: 'hidden' })}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 16px', borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Which scans ran recently?</span>
          </div>
          <Link href="/dashboard/scans" style={{ fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none' }}>View all →</Link>
        </div>

        {nonRunning.length > 0 ? (
          <div>
            {nonRunning.slice(0, 8).map((scan, i) => {
              return (
                <Link key={scan.id} href={`/dashboard/scans/${scan.id}`} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '9px 16px 9px 13px', textDecoration: 'none',
                  borderBottom: i < Math.min(nonRunning.length, 8) - 1 ? '1px solid var(--border-subtle)' : 'none',
                  borderLeft: `3px solid ${(() => {
                    if (scan.status === 'failed' || scan.status === 'timeout') return 'var(--status-error)';
                    if (scan.status === 'completed') {
                      const es = deriveExecutionSummary(scan.status, scan.tool_statuses, scan.tools_used ?? []);
                      if (es.coverage === 'no_success') return 'var(--status-error)';
                      if (es.coverage === 'partial')    return 'var(--status-warning)';
                      return 'var(--status-success)';
                    }
                    return 'transparent';
                  })()}`,
                  transition: 'background 0.1s',
                  ...staggerIn(i, 'slide-up', 25),
                }}
                  onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                  onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, flexShrink: 0 }}>
                    <StatusBadge status={scan.status} />
                    {(() => {
                      const execSummary = deriveExecutionSummary(scan.status, scan.tool_statuses, scan.tools_used ?? []);
                      const label = coverageCompactLabel(execSummary);
                      if (!label) return null;
                      return (
                        <span title={`${execSummary.successful} of ${execSummary.total} modules completed`} style={{ fontSize: 9, padding: '1px 5px', borderRadius: 'var(--radius-sm)', fontWeight: 600, fontFamily: 'var(--font-sans)', backgroundColor: execSummary.coverage === 'no_success' ? 'var(--status-error-bg)' : 'var(--warning-dim)', color: execSummary.coverage === 'no_success' ? 'var(--danger)' : 'var(--status-warning)', border: `1px solid ${execSummary.coverage === 'no_success' ? 'var(--danger-border)' : 'var(--warning-border)'}`, whiteSpace: 'nowrap' }}>
                          {label}
                        </span>
                      );
                    })()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>
                      {scan.target}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3, flexWrap: 'wrap' }}>
                      {scan.tools_used?.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                      {(scan.tools_used?.length ?? 0) > 3 && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{scan.tools_used.length - 3}</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <FindingsPills
                      count={scan.vulnerabilities_found}
                      bySev={(scan as any).findings_by_severity ?? undefined}
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {timeAgo(scan.started_at)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', gap: 10, textAlign: 'center' }}>
            <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={20} color="var(--text-muted)" strokeWidth={1.5} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>No scans yet</p>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>Run your first scan to see activity here</p>
            </div>
            <Link href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', marginTop: 2 }}>
              <Play size={11} fill="currentColor" /> New Scan
            </Link>
          </div>
        )}
      </div>

      {/* Activity Sparklines */}
      {activityTrend.length > 1 && (
        <div style={card({ padding: 16 })}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <BarChart2 size={12} color="var(--text-muted)" />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>What changed this week?</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)' }}>
                <span style={{ width: 8, height: 2, borderRadius: 1, backgroundColor: 'var(--accent-primary)', display: 'inline-block' }} />
                Scans
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)' }}>
                <span style={{ width: 8, height: 2, borderRadius: 1, backgroundColor: 'var(--sev-critical)', display: 'inline-block', opacity: 0.7 }} />
                Findings
              </span>
            </div>
          </div>
          <ActivityChart data={activityTrend} />
        </div>
      )}
    </div>
  );
}
