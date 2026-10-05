'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  X, ExternalLink, Clock, Bell, BellOff, Target, Wrench,
  Calendar, Hash, PlayCircle, Globe, Layers, Settings2,
} from 'lucide-react';
import { deriveExecutionSummary } from '@/lib/utils/execution-coverage';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import { ScanStatusBadge } from '@/components/scans/ScanStatusBadge';
import { describeLocal } from './CronPreview';
import { timeAgo } from '@/lib/utils/time';
import { statusInfo, formatNextRun } from './ScheduledScansTable';
import type { ScheduledScan } from './types';
import { getToolDisplayName } from '@/lib/config/tools';

// ─── History types ────────────────────────────────────────────────────────────

interface SeveritySummary {
  critical: number; high: number; medium: number; low: number; info: number;
}

interface HistoryItem {
  scan_id:          string;
  is_bulk?:         boolean;
  status:           string;
  target:           string;
  started_at:       string | null;
  completed_at:     string | null;
  duration_seconds: number | null;
  findings_count:   number;
  severity_summary: SeveritySummary;
  tool_statuses?:   Record<string, string> | null;
  tools?:           string[];
}

const SEV_COLORS: Record<string, string> = {
  critical: 'var(--sev-critical)',
  high:     'var(--sev-high)',
  medium:   'var(--sev-medium)',
  low:      'var(--sev-low)',
};

const SEV_BGS: Record<string, string> = {
  critical: 'var(--sev-critical-bg)',
  high:     'var(--sev-high-bg)',
  medium:   'var(--sev-medium-bg)',
  low:      'var(--sev-low-bg)',
};

function formatDuration(s: number | null): string {
  if (s === null) return '—';
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

// ─── Sub-sections ─────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{
        fontSize: 10, fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase' as const,
        color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: '0 0 10px',
      }}>
        {title}
      </p>
      {children}
    </div>
  );
}

function MetaRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
      <span style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 1 }}>{icon}</span>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: '0 0 1px' }}>{label}</p>
        <div style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', wordBreak: 'break-all' as const }}>{value}</div>
      </div>
    </div>
  );
}

function NotifyPill({ on, labelOn, labelOff }: { on: boolean; labelOn: string; labelOff: string }) {
  return (
    <span style={{
      display:         'inline-flex', alignItems: 'center', gap: 5,
      padding:         '3px 10px', borderRadius: 'var(--radius-pill)',
      fontSize:        11, fontFamily: 'var(--font-sans)', fontWeight: 500,
      color:           on ? 'var(--status-success)' : 'var(--text-muted)',
      backgroundColor: on ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
      border:          `1px solid ${on ? 'rgba(34,197,94,0.3)' : 'var(--border-subtle)'}`,
    }}>
      {on ? <Bell size={11} strokeWidth={1.5} /> : <BellOff size={11} strokeWidth={1.5} />}
      {on ? labelOn : labelOff}
    </span>
  );
}

function DrawerHistory({ scheduledScanId }: { scheduledScanId: string }) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    let active = true;
    scheduledScansAPI
      .getHistory(scheduledScanId, { limit: 10, offset: 0 })
      .then(res => {
        if (active) {
          setItems(res.items);
          setFetchError(false);
        }
      })
      .catch(() => {
        if (active) setFetchError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scheduledScanId]);

  const load = () => {
    setLoading(true);
    setFetchError(false);
    scheduledScansAPI
      .getHistory(scheduledScanId, { limit: 10, offset: 0 })
      .then(res => setItems(res.items))
      .catch(() => setFetchError(true))
      .finally(() => setLoading(false));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="ptk-skeleton" style={{ height: 32, borderRadius: 'var(--radius-sm)', opacity: 1 - i * 0.2 }} />
        ))}
      </div>
    );
  }

  if (fetchError) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)', margin: 0 }}>
          Failed to load run history.
        </p>
        <button onClick={load} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)', padding: 0 }}>
          Retry →
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
        No runs yet
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {items.map((item, idx) => {
        const sevPairs = Object.entries(item.severity_summary)
          .filter(([k, v]) => v > 0 && k in SEV_COLORS);
        const isBulk = Boolean(item.is_bulk || item.scan_id.startsWith('bulk_') || item.scan_id.startsWith('bulk:'));
        const cleanId = item.scan_id.replace(/^bulk:/, '');
        const scanUrl = isBulk ? `/dashboard/scans/bulk/${cleanId}` : `/dashboard/scans/${cleanId}`;
        return (
          <Link
            key={item.scan_id}
            href={scanUrl}
            style={{
              display:         'flex', alignItems: 'center', gap: 10,
              padding:         '8px 10px', borderRadius: 'var(--radius-sm)',
              backgroundColor: idx % 2 === 0 ? 'var(--bg-elevated)' : 'transparent',
              border:          '1px solid transparent',
              textDecoration:  'none', transition: 'all 0.1s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.backgroundColor = idx % 2 === 0 ? 'var(--bg-elevated)' : 'transparent';
              (e.currentTarget as HTMLElement).style.borderColor = 'transparent';
            }}
          >
            <ScanStatusBadge status={item.status} size="sm" />
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
              {item.started_at ? timeAgo(item.started_at) : '—'}
            </span>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-secondary)', flexShrink: 0 }}>
              {formatDuration(item.duration_seconds)}
            </span>
            {sevPairs.length > 0 ? (
              <div style={{ display: 'flex', gap: 3, flexWrap: 'nowrap', marginLeft: 'auto' }}>
                {sevPairs.map(([k, v]) => (
                  <span key={k} style={{
                    padding:         '1px 5px', borderRadius: 'var(--radius-pill)',
                    fontSize:        9, fontWeight: 700, color: SEV_COLORS[k], backgroundColor: SEV_BGS[k],
                  }}>
                    {v}
                  </span>
                ))}
              </div>
            ) : (
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                {item.findings_count > 0
                  ? `${item.findings_count} findings`
                  : (() => {
                      if (item.status !== 'completed') return '—';
                      const execSummary = deriveExecutionSummary(item.status, item.tool_statuses, item.tools ?? []);
                      if (execSummary.coverage === 'no_success') return 'No coverage';
                      if (execSummary.coverage === 'partial') return 'Partial coverage';
                      if (execSummary.coverage === 'unknown') return '—';
                      return 'No findings';
                    })()}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

// ─── Drawer ───────────────────────────────────────────────────────────────────

interface DrawerProps {
  scan:     ScheduledScan | null;
  onClose:  () => void;
}

const emptySubscribe = () => () => {};

export function ScheduledScanDrawer({ scan, onClose }: DrawerProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!scan) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [scan, onClose]);

  if (!mounted) return null;

  const open = !!scan;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position:        'fixed', inset: 0, zIndex: 900,
          backgroundColor: open ? 'var(--bg-overlay)' : 'transparent',
          backdropFilter:  open ? 'blur(2px)' : 'none',
          pointerEvents:   open ? 'all' : 'none',
          transition:      'all 0.2s',
        }}
      />

      {/* Panel */}
      <aside style={{
        position:        'fixed', top: 0, right: 0, bottom: 0, zIndex: 901,
        width:           400, maxWidth: '90vw',
        backgroundColor: 'var(--bg-card)',
        borderLeft:      '1px solid var(--border-default)',
        boxShadow:       'var(--shadow-lg)',
        transform:       open ? 'translateX(0)' : 'translateX(100%)',
        transition:      'transform 0.25s cubic-bezier(0.4,0,0.2,1)',
        display:         'flex', flexDirection: 'column',
        overflowY:       'hidden',
      }}>
        {scan && (
          <>
            {/* Header */}
            <div style={{
              display:      'flex', alignItems: 'flex-start', justifyContent: 'space-between',
              gap:          12, padding: '16px 20px',
              borderBottom: '1px solid var(--border-subtle)', flexShrink: 0,
            }}>
              <div style={{ minWidth: 0 }}>
                <p style={{
                  fontFamily: scan.targets && scan.targets.length > 0 ? 'var(--font-sans)' : scan.target ? 'var(--font-mono)' : 'var(--font-sans)',
                  fontSize: 14, fontWeight: 600,
                  color: 'var(--text-primary)', margin: 0,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {scan.targets && scan.targets.length > 0
                    ? `${scan.targets.length} Targets (Bulk Scan)`
                    : (scan.target ?? (scan.target_group_id ? 'Group Scan' : '—'))}
                </p>
                {scan.label && (
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0' }}>
                    {scan.label}
                  </p>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
                  {(() => {
                    const { color, label } = statusInfo(scan);
                    return (
                      <span style={{
                        display:         'inline-flex', alignItems: 'center', gap: 5,
                        padding:         '3px 9px', borderRadius: 'var(--radius-pill)',
                        fontSize:        11, fontWeight: 600, fontFamily: 'var(--font-sans)',
                        color,
                        backgroundColor: `${color === 'var(--danger)' ? 'var(--danger-dim)' : color === 'var(--status-warning)' ? 'var(--status-warning-bg)' : color === 'var(--status-success)' ? 'var(--status-success-bg)' : 'var(--bg-elevated)'}`,
                        border:          '1px solid transparent',
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                        {label}
                      </span>
                    );
                  })()}
                </div>
                {scan.active_execution && (
                  <div style={{ marginTop: 8 }}>
                    <Link
                      href={scan.active_execution.type === 'bulk' ? `/dashboard/scans/bulk/${scan.active_execution.id}` : `/dashboard/scans/${scan.active_execution.id}`}
                      style={{ fontSize: 12, fontWeight: 600, color: 'var(--brand-primary)', textDecoration: 'underline' }}
                    >
                      View Live Scan in Progress →
                    </Link>
                  </div>
                )}
              </div>
              <button
                onClick={onClose}
                style={{
                  display:         'flex', alignItems: 'center', justifyContent: 'center',
                  width:           28, height: 28, borderRadius: 'var(--radius-sm)',
                  background:      'none', border: 'none', cursor: 'pointer',
                  color:           'var(--text-muted)', transition: 'all 0.1s', flexShrink: 0,
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div style={{
              flex:      1, overflowY: 'auto', padding: '20px',
              display:   'flex', flexDirection: 'column', gap: 24,
            }}>

              {/* Config */}
              <Section title="Configuration">
                <MetaRow
                  icon={<Target size={14} />}
                  label={
                    scan.target_group_name
                      ? `Target Group (${scan.target_count ?? 0} hosts)`
                      : scan.targets && scan.targets.length > 0
                      ? `Targets (${scan.targets.length})`
                      : scan.target
                      ? 'Target'
                      : `Target Group (${scan.target_count ?? 0} hosts)`
                  }
                  value={
                    scan.target_group_name ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>
                          {scan.target_group_name}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {scan.target_count ?? 0} child targets in group
                        </span>
                      </div>
                    ) : scan.targets && scan.targets.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>
                          {scan.targets.length} Targets (Bulk Scan)
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {scan.targets.slice(0, 10).map((t) => (
                            <span key={t} style={{
                              padding: '2px 6px',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: 11,
                              fontFamily: 'var(--font-mono)',
                              backgroundColor: 'var(--bg-elevated)',
                              border: '1px solid var(--border-subtle)',
                            }}>
                              {t}
                            </span>
                          ))}
                          {scan.targets.length > 10 && (
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              +{scan.targets.length - 10} more
                            </span>
                          )}
                        </div>
                      </div>
                    ) : scan.target ? (
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{scan.target}</span>
                    ) : (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                        {scan.target_group_id ?? '—'}
                      </span>
                    )
                  }
                />
                <MetaRow
                  icon={<Clock size={14} />}
                  label="Schedule"
                  value={
                    <div>
                      <div style={{ fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
                        {scan.cron_description || describeLocal(scan.cron_expression)}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {scan.cron_expression}
                      </div>
                    </div>
                  }
                />
                <MetaRow
                  icon={<Globe size={14} />}
                  label="Timezone"
                  value={<span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{scan.timezone || 'UTC'}</span>}
                />
                <MetaRow
                  icon={<Wrench size={14} />}
                  label={`Tools (${scan.tools.length})`}
                  value={
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                      {scan.tools.map(t => (
                        <span key={t} style={{
                          padding:         '2px 8px', borderRadius: 'var(--radius-pill)',
                          fontSize:        11,
                          color:           'var(--accent-primary-text)',
                          backgroundColor: 'var(--accent-subtle)',
                          border:          '1px solid var(--accent-border)',
                        }}>
                          {getToolDisplayName(t)}
                        </span>
                      ))}
                    </div>
                  }
                />
                {scan.preset_key && (
                  <MetaRow
                    icon={<Hash size={14} />}
                    label="Preset"
                    value={
                      <span style={{
                        display:         'inline-block', padding: '2px 9px',
                        borderRadius:    'var(--radius-pill)', fontSize: 11,
                        fontFamily:      'var(--font-sans)', fontWeight: 500,
                        color:           '#8B5CF6', backgroundColor: 'rgba(139,92,246,0.1)',
                        border:          '1px solid rgba(139,92,246,0.25)',
                        textTransform:   'capitalize' as const,
                      }}>
                        {scan.preset_key.replace(/_/g, ' ')}
                      </span>
                    }
                  />
                )}
                {scan.options && Object.keys(scan.options).length > 0 && (
                  <MetaRow
                    icon={<Settings2 size={14} />}
                    label="Tool options"
                    value={
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 2 }}>
                        {Object.entries(scan.options).map(([tool, opts]) => (
                          <div key={tool} style={{ fontFamily: 'var(--font-sans)', fontSize: 12 }}>
                            <span style={{ color: 'var(--accent-primary-text)', marginRight: 6, fontWeight: 600 }}>
                              {getToolDisplayName(tool)}
                            </span>
                            <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                              {JSON.stringify(opts)}
                            </span>
                          </div>
                        ))}
                      </div>
                    }
                  />
                )}
                <MetaRow
                  icon={<Calendar size={14} />}
                  label="Created"
                  value={scan.created_at
                    ? new Date(scan.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
                    : '—'
                  }
                />
                {scan.updated_at && (
                  <MetaRow
                    icon={<Layers size={14} />}
                    label="Last updated"
                    value={new Date(scan.updated_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  />
                )}
              </Section>

              {/* Stats */}
              <Section title="Execution">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    { label: 'Total Runs',  value: scan.run_count },
                    { label: 'Last Run',    value: scan.last_run_at ? timeAgo(scan.last_run_at) : 'Never' },
                    { label: 'Next Run',    value: scan.is_active ? formatNextRun(scan.next_run_at).label : '—' },
                    { label: 'Last Scan',   value: scan.last_bulk_scan_id ? (
                      <Link
                        href={`/dashboard/scans/bulk/${scan.last_bulk_scan_id.replace(/^bulk:/, '')}`}
                        style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontFamily: 'var(--font-sans)', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                      >
                        View <ExternalLink size={10} />
                      </Link>
                    ) : scan.last_scan_id ? (
                      <Link
                        href={`/dashboard/scans/${scan.last_scan_id.replace(/^bulk:/, '')}`}
                        style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontFamily: 'var(--font-sans)', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                      >
                        View <ExternalLink size={10} />
                      </Link>
                    ) : '—' },
                  ].map(stat => (
                    <div key={stat.label} style={{
                      padding:         '10px 12px', borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                    }}>
                      <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '0.06em', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: '0 0 4px' }}>
                        {stat.label}
                      </p>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>
              </Section>

              {/* Notifications */}
              <Section title="Notifications">
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <NotifyPill on={scan.notify_on_complete} labelOn="On complete" labelOff="No complete alert" />
                  <NotifyPill on={scan.notify_on_failure} labelOn="On failure" labelOff="No failure alert" />
                </div>
              </Section>

              {/* Upcoming Occurrences */}
              {scan.upcoming_runs && scan.upcoming_runs.length > 0 && (
                <Section title="Upcoming Occurrences">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {scan.upcoming_runs.map((runIso, idx) => {
                      const d = new Date(runIso);
                      const isFirst = idx === 0;
                      return (
                        <div
                          key={runIso}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: isFirst ? 'rgba(99,102,241,0.1)' : 'var(--bg-elevated)',
                            border: `1px solid ${isFirst ? 'rgba(99,102,241,0.3)' : 'var(--border-subtle)'}`,
                            fontSize: 11,
                            fontFamily: 'var(--font-mono)',
                          }}
                        >
                          <span style={{ color: isFirst ? 'var(--brand-primary)' : 'var(--text-secondary)' }}>
                            {isFirst ? 'Next: ' : `#${idx + 1}: `}
                            {d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Section>
              )}

              {/* Run history */}
              <Section title={`Recent Runs${scan.run_count > 0 ? ` (${Math.min(scan.run_count, 10)} shown)` : ''}`}>
                <DrawerHistory scheduledScanId={scan.id} />
              </Section>

            </div>

            {/* Footer */}
            <div style={{
              borderTop: '1px solid var(--border-subtle)',
              padding:   '12px 20px', flexShrink: 0,
              display:   'flex', gap: 8,
            }}>
              <Link
                href={`/dashboard/scheduled-scans/${scan.id}/edit`}
                style={{
                  flex:            1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  height:          34, borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
                  textDecoration:  'none', fontFamily: 'var(--font-sans)', fontSize: 12,
                  fontWeight:      500, color: 'var(--text-primary)', transition: 'all 0.1s',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-secondary)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
              >
                Edit Schedule
              </Link>
              <Link
                href={`/dashboard/scheduled-scans/${scan.id}`}
                style={{
                  flex:            1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                  height:          34, borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)',
                  textDecoration:  'none', fontFamily: 'var(--font-sans)', fontSize: 12,
                  fontWeight:      600, color: 'var(--text-inverse)', transition: 'all 0.1s',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; }}
              >
                <PlayCircle size={13} strokeWidth={1.5} />
                Full Details
              </Link>
            </div>
          </>
        )}
      </aside>
    </>,
    document.body,
  );
}
