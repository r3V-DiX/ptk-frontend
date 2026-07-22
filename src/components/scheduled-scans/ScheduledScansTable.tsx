'use client';

import Link from 'next/link';
import {
  Clock, Pencil, Trash2, ExternalLink, Play, Bell, BellOff,
} from 'lucide-react';
import { describeLocal } from './CronPreview';
import { timeAgo } from '@/lib/utils/time';
import type { ScheduledScan } from './types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function formatNextRun(iso: string | null): { label: string; urgent: boolean } {
  if (!iso) return { label: '—', urgent: false };
  const diff = new Date(iso).getTime() - Date.now();
  const mins = Math.round(diff / 60_000);
  if (diff < 0)    return { label: 'Overdue',                       urgent: true  };
  if (mins < 60)   return { label: `in ${mins}m`,                   urgent: mins < 5 };
  if (mins < 1440) return { label: `in ${Math.round(mins / 60)}h`,  urgent: false };
  return             { label: `in ${Math.round(mins / 1440)}d`,     urgent: false };
}

export function isDueToday(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear()
    && d.getMonth() === now.getMonth()
    && d.getDate() === now.getDate();
}

export function statusInfo(scan: ScheduledScan) {
  const { label: nextLabel, urgent } = formatNextRun(scan.next_run_at);
  const today = isDueToday(scan.next_run_at);
  const color = !scan.is_active ? 'var(--text-muted)'
    : urgent ? 'var(--danger)'
    : today  ? 'var(--status-warning)'
    : 'var(--status-success)';
  const label = !scan.is_active ? 'Paused'
    : urgent ? 'Overdue'
    : today  ? 'Today'
    : 'Active';
  return { nextLabel, urgent, today, color, label };
}

// ─── Row ──────────────────────────────────────────────────────────────────────

interface RowProps {
  scan:        ScheduledScan;
  selected:    boolean;
  toggling:    boolean;
  deleting:    boolean;
  triggering:  boolean;
  onSelect:    () => void;
  onToggle:    () => void;
  onDelete:    () => void;
  onTrigger:   () => void;
}

export function ScheduledScanRow({
  scan, selected, toggling, deleting, triggering,
  onSelect, onToggle, onDelete, onTrigger,
}: RowProps) {
  const { nextLabel, urgent, today, color, label } = statusInfo(scan);
  const schedule = scan.cron_description || describeLocal(scan.cron_expression);

  return (
    <tr
      onClick={onSelect}
      style={{
        cursor:          'pointer',
        borderBottom:    '1px solid var(--border-subtle)',
        backgroundColor: selected ? 'var(--accent-subtle)' : 'transparent',
        transition:      'background 0.1s',
      }}
      onMouseEnter={e => {
        if (!selected) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)';
      }}
      onMouseLeave={e => {
        if (!selected) e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      {/* Status dot + label */}
      <td style={{ padding: '11px 16px', whiteSpace: 'nowrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{
            width:           7, height: 7, borderRadius: '50%', flexShrink: 0,
            backgroundColor: color,
            boxShadow:       urgent ? `0 0 0 3px var(--danger-dim)` : undefined,
          }} />
          <span style={{
            fontSize:   11, fontWeight: 600, fontFamily: 'var(--font-sans)',
            color, textTransform: 'uppercase' as const, letterSpacing: '0.05em',
          }}>
            {label}
          </span>
        </div>
      </td>

      {/* Target */}
      <td style={{ padding: '11px 16px', maxWidth: 220 }}>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500,
          color: 'var(--text-primary)', whiteSpace: 'nowrap',
          overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {scan.target ?? (
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11 }}>
              Group scan
            </span>
          )}
        </div>
        {scan.label && (
          <div style={{
            fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
            marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {scan.label}
          </div>
        )}
        {!scan.target && scan.target_group_id && (
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)',
            marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {scan.target_group_id}
          </div>
        )}
      </td>

      {/* Schedule */}
      <td style={{ padding: '11px 16px', whiteSpace: 'nowrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Clock size={11} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-secondary)' }}>
            {schedule}
          </span>
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)',
          marginTop: 2,
        }}>
          {scan.cron_expression}
        </div>
      </td>

      {/* Tools */}
      <td style={{ padding: '11px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap' }}>
          {scan.tools.slice(0, 3).map(t => (
            <span key={t} style={{
              padding:         '2px 7px', borderRadius: 'var(--radius-pill)',
              fontSize:        10, fontFamily: 'var(--font-mono)',
              color:           'var(--accent-primary-text)',
              backgroundColor: 'var(--accent-subtle)',
              border:          '1px solid var(--accent-border)',
              whiteSpace:      'nowrap',
            }}>
              {t}
            </span>
          ))}
          {scan.tools.length > 3 && (
            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
              +{scan.tools.length - 3}
            </span>
          )}
          {scan.preset_key && (
            <span style={{
              padding:         '2px 7px', borderRadius: 'var(--radius-pill)',
              fontSize:        10, fontFamily: 'var(--font-sans)', fontWeight: 500,
              color:           '#8B5CF6',
              backgroundColor: 'rgba(139,92,246,0.10)',
              border:          '1px solid rgba(139,92,246,0.25)',
              whiteSpace:      'nowrap', textTransform: 'capitalize' as const,
            }}>
              {scan.preset_key.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      </td>

      {/* Next run */}
      <td style={{ padding: '11px 16px', whiteSpace: 'nowrap' }}>
        {scan.is_active ? (
          <span style={{
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: urgent ? 700 : 400,
            color: urgent ? 'var(--danger)' : today ? 'var(--status-warning)' : 'var(--text-secondary)',
          }}>
            {nextLabel}
          </span>
        ) : (
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>—</span>
        )}
      </td>

      {/* Runs / last run */}
      <td style={{ padding: '11px 16px', whiteSpace: 'nowrap' }}>
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-secondary)' }}>
          {scan.last_run_at ? timeAgo(scan.last_run_at) : 'Never'}
        </div>
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
          {scan.run_count > 0 ? `${scan.run_count} run${scan.run_count !== 1 ? 's' : ''}` : 'No runs yet'}
        </div>
      </td>

      {/* Notify indicators */}
      <td style={{ padding: '11px 16px' }}>
        <div style={{ display: 'flex', gap: 4 }}>
          <span title={scan.notify_on_complete ? 'Notifies on complete' : 'No completion notification'}>
            <Bell
              size={13}
              color={scan.notify_on_complete ? 'var(--status-success)' : 'var(--border-strong)'}
              strokeWidth={1.5}
            />
          </span>
          <span title={scan.notify_on_failure ? 'Notifies on failure' : 'No failure notification'}>
            <BellOff
              size={13}
              color={scan.notify_on_failure ? 'var(--status-warning)' : 'var(--border-strong)'}
              strokeWidth={1.5}
            />
          </span>
        </div>
      </td>

      {/* Actions */}
      <td
        style={{ padding: '11px 12px' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Toggle switch */}
          <button
            onClick={onToggle}
            disabled={toggling}
            title={scan.is_active ? 'Pause' : 'Resume'}
            style={{
              position:        'relative', width: 32, height: 17,
              borderRadius:    999,
              backgroundColor: scan.is_active ? 'var(--status-success)' : 'var(--bg-elevated)',
              border:          `1px solid ${scan.is_active ? 'var(--status-success)' : 'var(--border-strong)'}`,
              cursor:          toggling ? 'wait' : 'pointer',
              transition:      'all 0.2s', opacity: toggling ? 0.5 : 1,
              marginRight:     4,
              flexShrink:      0,
            }}
          >
            <span style={{
              position:        'absolute', top: 2,
              left:            scan.is_active ? 14 : 2,
              width:           11, height: 11, borderRadius: '50%',
              backgroundColor: scan.is_active ? '#fff' : 'var(--text-muted)',
              transition:      'left 0.2s',
            }} />
          </button>

          <ActionBtn title="Edit" href={`/dashboard/scheduled-scans/${scan.id}/edit`}>
            <Pencil size={12} />
          </ActionBtn>

          {scan.is_active && (
            <button
              onClick={onTrigger}
              disabled={triggering}
              title="Run now"
              style={actionBtnStyle(triggering ? 0.4 : 1)}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--status-success)';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--status-success-bg)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
              }}
            >
              <Play size={12} />
            </button>
          )}

          {scan.last_scan_id && (
            <ActionBtn title="View last scan" href={`/dashboard/scans/${scan.last_scan_id}`} hoverColor="var(--accent-primary)">
              <ExternalLink size={12} />
            </ActionBtn>
          )}

          <button
            onClick={onDelete}
            disabled={deleting}
            title="Delete"
            style={actionBtnStyle(deleting ? 0.4 : 1)}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--danger)';
              (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--danger-dim)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
              (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Table shell ──────────────────────────────────────────────────────────────

const COLS = ['Status', 'Target', 'Schedule', 'Tools', 'Next Run', 'Last Run', 'Notify', 'Actions'];

interface TableProps {
  scans:      ScheduledScan[];
  selectedId: string | null;
  toggling:   string | null;
  deleting:   string | null;
  triggering: string | null;
  onSelect:   (id: string) => void;
  onToggle:   (id: string) => void;
  onDelete:   (id: string) => void;
  onTrigger:  (id: string, target: string) => void;
}

export function ScheduledScansTable({
  scans, selectedId, toggling, deleting, triggering,
  onSelect, onToggle, onDelete, onTrigger,
}: TableProps) {
  return (
    <div style={{
      backgroundColor: 'var(--bg-card)',
      border:          '1px solid var(--border-default)',
      borderRadius:    'var(--radius-md)',
      overflow:        'hidden',
    }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: 90  }} />
            <col style={{ width: 200 }} />
            <col style={{ width: 180 }} />
            <col style={{ width: 220 }} />
            <col style={{ width: 90  }} />
            <col style={{ width: 100 }} />
            <col style={{ width: 70  }} />
            <col style={{ width: 140 }} />
          </colgroup>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
              {COLS.map(h => (
                <th key={h} style={{
                  padding:         '10px 16px',
                  textAlign:       'left',
                  fontSize:        10,
                  fontWeight:      600,
                  textTransform:   'uppercase' as const,
                  letterSpacing:   '0.07em',
                  color:           'var(--text-muted)',
                  backgroundColor: 'var(--bg-elevated)',
                  whiteSpace:      'nowrap',
                  fontFamily:      'var(--font-sans)',
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scans.map(scan => (
              <ScheduledScanRow
                key={scan.id}
                scan={scan}
                selected={selectedId === scan.id}
                toggling={toggling === scan.id}
                deleting={deleting === scan.id}
                triggering={triggering === scan.id}
                onSelect={() => onSelect(scan.id)}
                onToggle={() => onToggle(scan.id)}
                onDelete={() => onDelete(scan.id)}
                onTrigger={() => onTrigger(scan.id, scan.target ?? scan.target_group_id ?? scan.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Shared action button helpers ─────────────────────────────────────────────

function actionBtnStyle(opacity: number): React.CSSProperties {
  return {
    display:         'flex', alignItems: 'center', justifyContent: 'center',
    width:           26, height: 26, borderRadius: 'var(--radius-xs)',
    color:           'var(--text-muted)', background: 'none', border: 'none',
    cursor:          'pointer', transition: 'all 0.12s', opacity,
  };
}

function ActionBtn({
  href, title, children, hoverColor = 'var(--text-primary)',
}: {
  href: string; title: string; children: React.ReactNode; hoverColor?: string;
}) {
  return (
    <Link
      href={href}
      title={title}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: 26, height: 26, borderRadius: 'var(--radius-xs)',
        color: 'var(--text-muted)', textDecoration: 'none', transition: 'all 0.12s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.color = hoverColor;
        (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
        (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
      }}
    >
      {children}
    </Link>
  );
}
