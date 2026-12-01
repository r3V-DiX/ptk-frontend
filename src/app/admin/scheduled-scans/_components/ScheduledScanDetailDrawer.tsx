'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarClock,
  X,
  FileText,
  Clock3,
  Globe,
  Copy,
  Terminal,
  Mail,
  RefreshCw,
  Trash2,
  Power,
  PowerOff,
  Play,
} from 'lucide-react';
import {
  PlatformScheduledScanItem,
  PlatformScheduledScanHistoryItem,
} from '@/features/platform-admin/types';
import { StatusBadge } from '@/components/ui/status/StatusBadge';

export interface ScheduledScanDetailDrawerProps {
  selectedScan: PlatformScheduledScanItem | null;
  drawerTab: 'config' | 'history';
  setDrawerTab: (tab: 'config' | 'history') => void;
  onClose: () => void;
  onCopy: (id: string, text: string) => void;
  historyData?: {
    items: PlatformScheduledScanHistoryItem[];
    total: number;
  };
  isHistoryLoading: boolean;
  onRunNow: (scan: PlatformScheduledScanItem) => void;
  onToggleStatus: (scan: PlatformScheduledScanItem) => void;
  onDelete: (scan: PlatformScheduledScanItem) => void;
}

export function ScheduledScanDetailDrawer({
  selectedScan,
  drawerTab,
  setDrawerTab,
  onClose,
  onCopy,
  historyData,
  isHistoryLoading,
  onRunNow,
  onToggleStatus,
  onDelete,
}: ScheduledScanDetailDrawerProps) {
  useEffect(() => {
    if (!selectedScan) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedScan, onClose]);

  if (!selectedScan || typeof document === 'undefined') return null;

  const toolsList = selectedScan.tools && selectedScan.tools.length > 0 ? selectedScan.tools : selectedScan.tool ? [selectedScan.tool] : [];

  return createPortal(
    <div
      className="fixed inset-0 z-[1050] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-md animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl max-h-[min(88vh,780px)] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col text-left relative z-10 animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center">
              <CalendarClock size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  {selectedScan.label || selectedScan.target || `Bulk Schedule (${selectedScan.targets?.length ?? 0} targets)`}
                </h3>
                <StatusBadge status={selectedScan.is_active ? 'active' : 'paused'} label={selectedScan.is_active ? 'Fleet Active' : 'Emergency Paused'} />
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 font-mono">
                ID: {selectedScan.id} · Org: {selectedScan.org_id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex border-b border-[var(--border-subtle)] px-6 bg-[var(--bg-elevated)]/50 shrink-0">
          <button
            type="button"
            onClick={() => setDrawerTab('config')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              drawerTab === 'config'
                ? 'border-amber-500 text-amber-700'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <FileText size={14} />
            <span>Configuration &amp; Targets</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('history')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              drawerTab === 'history'
                ? 'border-amber-500 text-amber-700'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Clock3 size={14} />
            <span>Execution History ({historyData?.total ?? 0})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">
          {drawerTab === 'config' ? (
            <div className="space-y-6">
              {/* Targets Section */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Globe size={13} />
                    Target Configuration
                  </span>
                  {selectedScan.targets && selectedScan.targets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onCopy('all-targets', selectedScan.targets!.join('\n'))}
                      className="text-[11px] font-mono text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Copy size={11} />
                      <span>Copy all {selectedScan.targets.length} targets</span>
                    </button>
                  )}
                </div>

                {selectedScan.targets && selectedScan.targets.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-xs text-[var(--text-secondary)] font-medium">
                      Multi-target bulk schedule ({selectedScan.targets.length} targets):
                    </div>
                    <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 font-mono text-xs space-y-1">
                      {selectedScan.targets.map((t, idx) => (
                        <div key={idx} className="text-[var(--text-primary)] flex items-center justify-between py-0.5 px-1.5 hover:bg-[var(--bg-elevated)] rounded">
                          <span>{t}</span>
                          <span className="text-[10px] text-[var(--text-muted)]">#{idx + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : selectedScan.target_group_id ? (
                  <div className="text-sm font-mono text-[var(--text-primary)]">
                    Target Group ID: <strong className="text-blue-600">{selectedScan.target_group_id}</strong>
                    {selectedScan.target_group_name && ` (${selectedScan.target_group_name})`}
                  </div>
                ) : (
                  <div className="text-sm font-mono font-bold text-[var(--text-primary)]">
                    {selectedScan.target || 'None configured'}
                  </div>
                )}
              </div>

              {/* Schedule Recurrence Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1">
                  <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] block">Cron Expression</span>
                  <code className="text-sm font-mono font-bold text-amber-700 block">{selectedScan.cron_expression}</code>
                  <span className="text-[11px] text-[var(--text-muted)] block">Timezone: {selectedScan.timezone || 'UTC'}</span>
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1">
                  <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] block">Execution Cadence</span>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Next: {selectedScan.next_run_at ? new Date(selectedScan.next_run_at).toLocaleString() : '—'}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block">
                    Last Run: {selectedScan.last_run_at ? new Date(selectedScan.last_run_at).toLocaleString() : 'Never'} (Total runs: {selectedScan.run_count ?? 0})
                  </span>
                </div>
              </div>

              {/* Scanner Tools Section */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <span className="text-xs uppercase font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                  <Terminal size={13} />
                  Configured Tools
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {toolsList.map((t) => (
                    <span key={t} className="px-2 py-1 rounded-md text-xs font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Metadata & Notifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-[var(--text-muted)]">
                  <div>Organization: <span className="text-[var(--text-primary)]">{selectedScan.org_id}</span></div>
                  <div>User ID: <span className="text-[var(--text-primary)]">{selectedScan.user_id || 'System'}</span></div>
                  <div>Created: <span className="text-[var(--text-primary)]">{selectedScan.created_at ? new Date(selectedScan.created_at).toLocaleDateString() : '—'}</span></div>
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-[var(--text-muted)]">
                  <div className="flex items-center gap-1.5">
                    <Mail size={12} />
                    <span>Recipients: {selectedScan.recipient_emails?.length ? selectedScan.recipient_emails.join(', ') : 'None'}</span>
                  </div>
                  <div>Notify Complete: <span className="text-[var(--text-primary)]">{selectedScan.notify_on_complete ? 'Yes' : 'No'}</span></div>
                  <div>Notify Failure: <span className="text-[var(--text-primary)]">{selectedScan.notify_on_failure ? 'Yes' : 'No'}</span></div>
                </div>
              </div>
            </div>
          ) : (
            /* Execution History Tab */
            <div className="space-y-4">
              {isHistoryLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <RefreshCw size={20} className="animate-spin text-amber-500" />
                  <span className="text-xs font-mono text-[var(--text-muted)]">Loading execution history...</span>
                </div>
              ) : !historyData?.items || historyData.items.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-center text-[var(--text-muted)]">
                  <Clock3 size={28} className="opacity-40" />
                  <span className="text-sm font-bold text-[var(--text-primary)]">No execution history recorded</span>
                  <span className="text-xs">This schedule has not triggered any scans yet or history was cleared.</span>
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        <th className="py-2.5 px-3">Run ID</th>
                        <th className="py-2.5 px-3">Target</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Started / Duration</th>
                        <th className="py-2.5 px-3">Findings</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {historyData.items.map((h: PlatformScheduledScanHistoryItem) => (
                        <tr key={h.scan_id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-[var(--text-primary)]">
                            {h.scan_id}
                          </td>
                          <td className="py-2.5 px-3 text-[var(--text-secondary)] font-mono">
                            {h.target}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              h.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : h.status === 'failed'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-300'
                            }`}>
                              {h.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[var(--text-muted)] font-mono">
                            <div>{h.started_at ? new Date(h.started_at).toLocaleTimeString() : '—'}</div>
                            {h.duration_seconds != null && <div>{h.duration_seconds}s duration</div>}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-[var(--text-primary)]">{h.findings_count}</span>
                            {h.severity_summary?.critical > 0 && (
                              <span className="ml-1 text-[10px] text-rose-600 font-bold">({h.severity_summary.critical} crit)</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onDelete(selectedScan)}
            className="px-3 py-2 text-xs font-bold rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Trash2 size={13} />
            <span>Delete Schedule</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleStatus(selectedScan)}
              className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedScan.is_active
                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              {selectedScan.is_active ? <PowerOff size={13} /> : <Power size={13} />}
              <span>{selectedScan.is_active ? 'Emergency Pause' : 'Resume'}</span>
            </button>

            <button
              type="button"
              onClick={() => onRunNow(selectedScan)}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-sm shadow-indigo-500/30 flex items-center gap-1.5"
            >
              <Play size={13} />
              <span>Run Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
