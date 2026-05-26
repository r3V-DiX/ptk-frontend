// src/components/scans/ScanProgressCard.tsx
'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import {
  useScanPolling,
  resolveProgress,
  getCurrentTool,
  getToolStatuses,
  ScanStatusResponse,
  ToolStatus,
} from '@/features/scans/hooks/use-scan-polling';
import ScanStatusBadge from './ScanStatusBadge';
import ConfirmDialog from '../ui/ConfirmDialog';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

interface Props {
  scanId: string;
  initialStatus?: string;
  onComplete?: (scan: ScanStatusResponse) => void;
  onDeleted?: (scanId: string) => void;
}

const TOOL_STATUS_STYLES: Record<ToolStatus, { bg: string; color: string; border: string }> = {
  done:      { bg: 'var(--status-success-bg)', color: 'var(--status-success)',    border: 'color-mix(in srgb, var(--status-success) 20%, transparent)' },
  running:   { bg: 'var(--accent-subtle)',     color: 'var(--accent-primary)',    border: 'var(--accent-border)' },
  pending:   { bg: 'var(--bg-elevated)',       color: 'var(--text-muted)',        border: 'var(--border-default)' },
  failed:    { bg: 'var(--sev-critical-bg)',   color: 'var(--sev-critical-text)', border: 'var(--sev-critical-border)' },
  timed_out: { bg: 'var(--sev-medium-bg)',     color: 'var(--sev-medium-text)',   border: 'var(--sev-medium-border)' },
};

function ToolStatusPill({ tool, status }: { tool: string; status: ToolStatus }) {
  const s = TOOL_STATUS_STYLES[status];
  return (
    <span
      title={status === 'timed_out' ? 'Tool timed out — partial results may be available' : undefined}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '3px 8px', borderRadius: 'var(--radius-sm)',
        fontSize: 11, fontWeight: status === 'running' ? 600 : 500,
        backgroundColor: s.bg, color: s.color,
        border: `1px solid ${s.border}`,
        fontFamily: 'var(--font-sans)',
      }}
    >
      {status === 'done' && (
        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: s.color, flexShrink: 0 }} />
      )}
      {status === 'running' && (
        <span style={{ position: 'relative', display: 'inline-flex', width: 6, height: 6, flexShrink: 0 }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: s.color, animation: 'spcard-ping 1s ease-out infinite', opacity: 0.5 }} />
          <span style={{ position: 'relative', width: 6, height: 6, borderRadius: '50%', backgroundColor: s.color, display: 'block' }} />
        </span>
      )}
      {status === 'failed' && (
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none" style={{ flexShrink: 0 }}>
          <path d="M1.5 1.5l5 5M6.5 1.5l-5 5" stroke={s.color} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )}
      {status === 'timed_out' && (
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none" style={{ flexShrink: 0 }}>
          <circle cx="4" cy="4" r="3" stroke={s.color} strokeWidth="1.2" />
          <path d="M4 2v2.5l1.2 1.2" stroke={s.color} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M6.5 6.5L7 7" stroke={s.color} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )}
      {tool}
    </span>
  );
}

export default function ScanProgressCard({ scanId, initialStatus, onComplete, onDeleted }: Props) {
  const { status, scanData, error, isActive } = useScanPolling({
    scanId,
    intervalMs: 5000,
    onComplete,
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [cancelling,  setCancelling]  = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const currentStatus  = status ?? initialStatus ?? 'queued';
  const progressPct    = resolveProgress(scanData?.progress);
  const currentTool    = getCurrentTool(scanData?.progress);
  const toolStatuses   = getToolStatuses(scanData?.progress);
  const tools          = scanData?.tools_used ?? [];

  const handleCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    setActionError(null);
    try {
      await ptkClient.post(`/api/v1/scans/${scanId}/cancel`);
      // Polling will pick up the new status automatically
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Failed to cancel scan';
      setActionError(msg);
    } finally {
      setCancelling(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    // if (!confirm('Delete this scan and all its findings?')) return;
    setDeleting(true);
    setActionError(null);
    try {
      await ptkClient.delete(`/api/v1/scans/${scanId}`);
      onDeleted?.(scanId);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Failed to delete scan';
      setActionError(msg);
      setDeleting(false);
    }
  };

  const canCancel = currentStatus === 'running' || currentStatus === 'queued';
  const canDelete = currentStatus === 'queued' || currentStatus === 'cancelled' || currentStatus === 'failed';

  return (
    <div
      className="rounded-sm p-4 transition-all"
      style={{
        ...mono,
        border: isActive ? '1px solid rgba(255,170,0,0.25)' : '1px solid var(--border-default)',
        backgroundColor: isActive ? 'var(--warn-dim)' : 'var(--bg-card)',
      }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between mb-3 gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {scanData?.target ?? 'Scan in progress'}
          </p>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-faint)' }}>{scanId}</p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <ScanStatusBadge status={currentStatus} />

          {/* Cancel button — for running or queued */}
          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs font-bold transition-all disabled:opacity-40"
              style={{
                color: 'var(--danger)',
                backgroundColor: 'var(--danger-dim)',
                border: '1px solid var(--danger-border)',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '0.8'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
            >
              {cancelling ? (
                <>
                  <span
                    className="w-2.5 h-2.5 rounded-full animate-spin inline-block flex-shrink-0"
                    style={{
                      borderTopWidth: '1px', borderRightWidth: '1px',
                      borderBottomWidth: '1px', borderLeftWidth: '1px',
                      borderTopStyle: 'solid', borderRightStyle: 'solid',
                      borderBottomStyle: 'solid', borderLeftStyle: 'solid',
                      borderTopColor: 'transparent',
                      borderRightColor: 'var(--danger)',
                      borderBottomColor: 'var(--danger)',
                      borderLeftColor: 'var(--danger)',
                    }}
                  />
                  Cancelling...
                </>
              ) : (
                <>
                  <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                    <path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  </svg>
                  Cancel
                </>
              )}
            </button>
          )}

          {/* Delete button — for queued, cancelled, failed */}
          {canDelete && !canCancel && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={deleting}
              className="flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs font-bold transition-all disabled:opacity-40"
              style={{
                color: 'var(--text-faint)',
                backgroundColor: 'transparent',
                border: '1px solid var(--border-default)',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.color = 'var(--danger)';
                el.style.backgroundColor = 'var(--danger-dim)';
                el.style.borderColor = 'var(--danger-border)';
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.color = 'var(--text-faint)';
                el.style.backgroundColor = 'transparent';
                el.style.borderColor = 'var(--border-default)';
              }}
            >
              {deleting ? (
                <span
                  className="w-2.5 h-2.5 rounded-full animate-spin inline-block"
                  style={{
                    borderTopWidth: '1px', borderRightWidth: '1px',
                    borderBottomWidth: '1px', borderLeftWidth: '1px',
                    borderTopStyle: 'solid', borderRightStyle: 'solid',
                    borderBottomStyle: 'solid', borderLeftStyle: 'solid',
                    borderTopColor: 'transparent',
                    borderRightColor: 'var(--danger)',
                    borderBottomColor: 'var(--danger)',
                    borderLeftColor: 'var(--danger)',
                  }}
                />
              ) : (
                <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {isActive && (
        <div className="mb-3">
          <div
            className="w-full rounded-full overflow-hidden"
            style={{ height: 3, backgroundColor: 'var(--border-default)' }}
          >
            {progressPct !== undefined ? (
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%`, backgroundColor: 'var(--warn)' }}
              />
            ) : (
              <div
                className="h-full rounded-full animate-pulse"
                style={{ width: '60%', backgroundColor: 'var(--warn)' }}
              />
            )}
          </div>
          <div className="flex items-center justify-between mt-1.5">
            {currentTool ? (
              <p className="text-xs" style={{ color: 'var(--warn)' }}>
                Running: <span className="font-bold">{currentTool}</span>
              </p>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                {currentStatus === 'queued' ? 'Waiting to start...' : 'Initialising...'}
              </p>
            )}
            {progressPct !== undefined && (
              <p className="text-xs" style={{ color: 'var(--warn)' }}>{progressPct}%</p>
            )}
          </div>
        </div>
      )}

      {/* Tool status pills */}
      {tools.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {tools.map(tool => {
            const ts: ToolStatus = toolStatuses?.[tool]
              ?? (currentStatus === 'completed' ? 'done'
                : currentStatus === 'failed' ? 'done'
                : currentTool === tool ? 'running' : 'pending');
            return <ToolStatusPill key={tool} tool={tool} status={ts} />;
          })}
        </div>
      )}

      {/* Completed state */}
      {currentStatus === 'completed' && scanData && (
        <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--text-muted)' }}>
          {scanData.findings_count !== undefined && (
            <span>
              <span style={{ color: 'var(--accent)' }}>{scanData.findings_count}</span> findings
            </span>
          )}
          {scanData.duration_seconds !== undefined && (
            <span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {Math.floor(scanData.duration_seconds / 60) > 0
                  ? `${Math.floor(scanData.duration_seconds / 60)}m ${scanData.duration_seconds % 60}s`
                  : `${Math.round(scanData.duration_seconds)}s`}
              </span>{' '}duration
            </span>
          )}
          <Link
            href={`/dashboard/scans/${scanId}`}
            className="ml-auto text-xs transition-opacity hover:opacity-70"
            style={{ color: 'var(--accent)' }}
          >
            View →
          </Link>
        </div>
      )}

      {/* Error states */}
      {(error || actionError) && (
        <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: 'var(--danger)' }}>
          <span>✗</span> {actionError || error}
        </p>
      )}

      {/* Cancelled state — offer delete */}
      {currentStatus === 'cancelled' && (
        <div className="flex items-center justify-between mt-2 pt-2"
          style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <p className="text-xs" style={{ color: 'var(--text-faint)' }}>Scan was cancelled</p>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            disabled={deleting}
            className="text-xs transition-colors disabled:opacity-40"
            style={{ color: 'var(--danger)' }}
          >
            {deleting ? 'Deleting...' : 'Delete →'}
          </button>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete scan"
        message="Delete this scan and all its findings?"
        detail="This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={() => { setShowDeleteConfirm(false); handleDelete(); }}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      <style>{`
        @keyframes spcard-ping {
          0%   { transform: scale(1);   opacity: 0.5; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}</style>
    </div>
  );
}