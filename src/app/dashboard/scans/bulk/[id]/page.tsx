'use client';
// src/app/dashboard/scans/bulk/[id]/page.tsx
// Bulk scan detail: per-target progress cards + aggregated findings table

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import { Finding, findingsAPI, formatDate, extractCVE } from '@/features/findings/services/findings.service';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

interface ChildScan {
  id: string;
  scan_id?: string;
  target: string;
  status: string;
  findings_count?: number;
  duration_seconds?: number;
  started_at?: string;
  completed_at?: string;
  error?: string | null;
}

interface BulkScanDetail {
  id?: string;
  bulk_scan_id?: string;
  status: string;
  tools: string[];
  total_targets: number;
  completed_targets: number;   // ← was completed_count
  failed_targets: number;      // ← was failed_count
  started_at: string;
  completed_at?: string;
  scans?: ChildScan[];
}

const STATUS_CFG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
  completed:  { color:'var(--accent-primary)',          bg: 'var(--accent-subtle)',  border: 'var(--accent-border)',  dot:'var(--accent-primary)' },
  running:    { color: 'var(--status-warning)',             bg: 'var(--status-warning-bg)',    border: 'var(--warning-border)',   dot: 'var(--status-warning)' },
  queued:     { color: 'var(--text-muted)',       bg: 'var(--bg-elevated)',    border: 'var(--border-default)', dot: 'var(--text-muted)' },
  failed:     { color: 'var(--danger)',           bg: 'var(--danger-dim)', border: 'var(--danger-border)',  dot: 'var(--danger)' },
  cancelled:  { color: 'var(--text-muted)',       bg: 'var(--bg-elevated)',   border: 'var(--border-default)', dot: 'var(--text-muted)' },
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

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEV_COLOR: Record<string, string> = {
  critical: 'var(--severity-critical)', high: 'var(--severity-high)',
  medium: 'var(--severity-medium)', low: 'var(--severity-low)', info: 'var(--severity-info)',
};

export default function BulkScanDetailPage() {
  const params = useParams();
  const router = useRouter();
  const bulkId = params.id as string;

  const [bulk, setBulk]           = useState<BulkScanDetail | null>(null);
  const [loading, setLoading]     = useState(true);
  const [findings, setFindings]   = useState<Finding[]>([]);
  const [findLoading, setFindLoading] = useState(false);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [severityFilter, setSeverityFilter]   = useState('all');
  const [targetFilter, setTargetFilter]       = useState('all');
  const [actionError, setActionError]         = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBulk = useCallback(async () => {
    try {
      const res = await ptkClient.get(`/api/v1/bulk-scans/${bulkId}`);
      setBulk(res.data);
    } catch { /* not found */ }
    finally { setLoading(false); }
  }, [bulkId]);

  const fetchFindings = useCallback(async () => {
    setFindLoading(true);
    try {
      const res = await ptkClient.get(`/api/v1/bulk-scans/${bulkId}/findings`);
      const data = res.data;
      const list = Array.isArray(data) ? data
        : Array.isArray(data?.items) ? data.items
        : Array.isArray(data?.findings) ? data.findings
        : [];
      setFindings(list);
    } catch { setFindings([]); }
    finally { setFindLoading(false); }
  }, [bulkId]);

  useEffect(() => { fetchBulk(); fetchFindings(); }, [fetchBulk, fetchFindings]);

  // Poll while active
  useEffect(() => {
    if (!bulk) return;
    const isActive = bulk.status === 'running' || bulk.status === 'queued' ||
                     (bulk.scans ?? []).some(s => s.status === 'running' || s.status === 'queued');
    if (!isActive) return;
    const t = setInterval(() => { fetchBulk(); fetchFindings(); }, 4000);
    return () => clearInterval(t);
  }, [bulk, fetchBulk, fetchFindings]);

  const severityCounts = findings.reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const targets = [...new Set(findings.map(f => (f as any).target ?? '').filter(Boolean))];

  const filteredFindings = findings.filter(f => {
    if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
    if (targetFilter !== 'all' && (f as any).target !== targetFilter) return false;
    return true;
  });

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      const updated = await findingsAPI.update(id, { status });
      setFindings(prev => prev.map(f => f.id === updated.id ? updated : f));
      if (selectedFinding?.id === id) setSelectedFinding(prev => prev ? { ...prev, status } : null);
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed' };
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await ptkClient.post(`/api/v1/bulk-scans/${bulkId}/cancel`);
      fetchBulk();
    } catch (e) {
      setActionError('Failed to cancel bulk scan');
    } finally {
      setIsCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3" style={mono}>
        <div className="w-6 h-6 rounded-full animate-spin" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor:'var(--accent-primary)', borderBottomColor:'var(--accent-primary)', borderLeftColor:'var(--accent-primary)' }} />
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading bulk scan...</span>
      </div>
    );
  }

  if (!bulk) {
    return (
      <div className="flex flex-col items-center justify-center py-32" style={mono}>
        <p className="font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>Bulk scan not found</p>
        <Link href="/dashboard/scans" className="text-xs" style={{ color:'var(--accent-primary)' }}>← Back to scans</Link>
      </div>
    );
  }

  const childScans = bulk.scans ?? [];
  const completedPct = bulk.total_targets > 0
  ? Math.round((bulk.completed_targets / bulk.total_targets) * 100) : 0;
  const isActive = bulk.status === 'running' || bulk.status === 'queued';

  return (
    <div className="p-6 space-y-5" style={mono}>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
        <Link href="/dashboard/scans" className="transition-colors hover:text-current" style={{ color: 'var(--text-muted)' }}>Scans</Link>
        <span>›</span>
        <span style={{ color: 'var(--text-muted)' }}>Bulk Scan</span>
        <span>›</span>
        <span style={{ color: 'var(--text-secondary)' }}>{bulkId.slice(0, 16)}...</span>
      </div>

      {/* ── Summary card ── */}
      <div className="p-6" style={card}>
        <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Bulk Scan — {bulk.total_targets} target{bulk.total_targets !== 1 ? 's' : ''}
              </h1>
              <StatusBadge status={bulk.status} />
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{bulkId}</p>
          </div>
          
          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {bulk.status === 'completed' && (
              <button
                onClick={() => router.push(`/dashboard/scans/bulk/${bulkId}/report`)}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm transition-colors"
                style={{ color:'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.8')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                View Report
              </button>
            )}
            {/* View in Targets — links to targets filtered by first host */}
            {bulk.status === 'completed' && childScans.length > 0 && (
              <Link
                href={`/dashboard/targets`}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm"
                style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textDecoration: 'none' }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)')}>
                ◎ View Targets
              </Link>
            )}

            {isActive && (
              <button
                onClick={() => setShowCancelConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm transition-colors"
                style={{
                  color: 'var(--status-warning)',
                  backgroundColor: 'var(--status-warning-bg)',
                  border: '1px solid var(--warning-border)',
                }}
              >
                Cancel Bulk Scan
              </button>
            )}
          </div>
        </div>

        {/* Overall progress bar */}
        {isActive && (
          <div className="mb-5">
            <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: 'var(--status-warning)', display: 'inline-block' }} />
                Scanning {bulk.total_targets} targets...
              </span>
              <span style={{ color: 'var(--status-warning)' }}>{completedPct}%</span>
            </div>
            <div className="w-full rounded-full overflow-hidden" style={{ height: 4, backgroundColor: 'var(--border-default)' }}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${completedPct}%`, backgroundColor: 'var(--status-warning)' }} />
            </div>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-5" style={{ borderTop: '1px solid var(--border-default)' }}>
          {[
            { label: 'Total', value: bulk.total_targets, color: 'var(--text-primary)' },
            { label: 'Completed', value: bulk.completed_targets, color:'var(--accent-primary)' },
            { label: 'Running', value: childScans.filter(s => s.status === 'running').length, color: 'var(--status-warning)' },
            { label: 'Failed',    value: bulk.failed_targets,    color: 'var(--danger)' },
            { label: 'Findings', value: findings.length, color: findings.length > 0 ? 'var(--severity-high)' : 'var(--text-primary)' },
          ].map(stat => (
            <div key={stat.label}>
              <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
              <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Tools */}
        <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border-default)' }}>
          <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Tools</p>
          <div className="flex flex-wrap gap-1.5">
            {bulk.tools.map(t => (
              <span key={t} className="px-2 py-0.5 rounded-sm text-xs"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', ...mono }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Severity breakdown ── */}
      {findings.length > 0 && (
        <div className="grid grid-cols-5 gap-3">
          {SEVERITY_ORDER.map(sev => {
            const count = severityCounts[sev] ?? 0;
            const active = severityFilter === sev;
            const col = SEV_COLOR[sev];
            return (
              <button key={sev} onClick={() => setSeverityFilter(active ? 'all' : sev)}
                className="p-4 text-center rounded-sm transition-all"
                style={{ ...card, borderColor: active ? col : 'var(--border-default)', backgroundColor: active ? `${col}15` : 'var(--bg-card)' }}>
                <p className="text-2xl font-bold" style={{ color: col }}>{count}</p>
                <p className="text-xs uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>{sev}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* ── Per-target scan cards ── */}
      {childScans.length > 0 && (
        <div style={card}>
          <div className="flex items-center gap-2 px-5 py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
            <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Per-Target Status</span>
            <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>{childScans.length} scans</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  {['Target', 'Status', 'Findings', 'Duration', 'Started', ''].map((h, i) => (
                    <th key={i} className="px-4 py-2.5 text-left font-medium uppercase tracking-wider"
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
                      <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{scan.target}</td>
                      <td className="px-4 py-3"><StatusBadge status={scan.status} /></td>
                      <td className="px-4 py-3">
                        <span style={{ color: (scan.findings_count ?? 0) > 0 ? 'var(--severity-high)' : 'var(--text-muted)', fontWeight: (scan.findings_count ?? 0) > 0 ? 700 : 400 }}>
                          {scan.findings_count ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                        {scan.duration_seconds ? formatDuration(scan.duration_seconds) : '—'}
                      </td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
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
      )}

      {/* ── Aggregated findings table ── */}
      <div style={card}>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              All Findings {!findLoading && `(${filteredFindings.length})`}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {/* Target filter */}
            {targets.length > 1 && (
              <select value={targetFilter} onChange={e => setTargetFilter(e.target.value)}
                className="text-xs px-2 py-1 rounded-sm outline-none"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', ...mono }}>
                <option value="all">All targets</option>
                {targets.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            {(severityFilter !== 'all' || targetFilter !== 'all') && (
              <button onClick={() => { setSeverityFilter('all'); setTargetFilter('all'); }}
                className="text-xs" style={{ color: 'var(--text-muted)' }}>✕ Clear</button>
            )}
            <button onClick={() => { fetchFindings(); }} className="text-xs transition-colors" style={{ color: 'var(--text-muted)' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>↻ Refresh</button>
          </div>
        </div>

        {findLoading ? (
          <div className="flex items-center justify-center py-16 gap-2" style={{ color: 'var(--text-muted)' }}>
            <div className="w-4 h-4 rounded-full animate-spin" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor:'var(--accent-primary)', borderBottomColor:'var(--accent-primary)', borderLeftColor:'var(--accent-primary)' }} />
            <span className="text-xs">Loading findings...</span>
          </div>
        ) : filteredFindings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {isActive ? 'Findings will appear as scans complete' : 'No findings'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  {['Severity', 'Title', 'Target', 'Tool', 'CVE', ''].map((h, i) => (
                    <th key={i} className="px-4 py-2.5 text-left font-medium uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredFindings.map((finding, idx) => {
                  const cve = extractCVE(finding.evidence);
                  return (
                    <tr key={finding.id} className="cursor-pointer group transition-colors"
                      style={{ borderBottom: idx < filteredFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}
                      onClick={() => setSelectedFinding(finding)}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                      <td className="px-4 py-3"><FindingSeverityBadge severity={finding.severity} size="sm" /></td>
                      <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', maxWidth: 220 }}>{finding.title}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{(finding as any).target ?? '—'}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{finding.tool}</td>
                      <td className="px-4 py-3">
                        {cve
                          ? <span className="px-2 py-0.5 rounded-sm" style={{ color: 'var(--severity-info)', backgroundColor: 'rgba(68,136,255,0.08)', border: '1px solid rgba(68,136,255,0.2)' }}>{cve}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs" style={{ color:'var(--accent-primary)' }}>Details →</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedFinding && (
        <FindingDetailModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} onStatusChange={handleStatusChange} />
      )}  

      <ConfirmDialog
        open={showCancelConfirm}
        title="Cancel bulk scan"
        message={`Stop scanning all ${bulk.total_targets} targets?`}
        detail="Completed child scans and their findings are preserved."
        confirmLabel={isCancelling ? "Cancelling..." : "Cancel All"}
        variant="warning"
        onConfirm={async () => {
          if (isCancelling) return;
          await handleCancel();
          setShowCancelConfirm(false);
        }}
        onCancel={() => {
          if (isCancelling) return; // prevent closing while processing
          setShowCancelConfirm(false);
        }}
      /> 
    </div>
  );
}