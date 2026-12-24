'use client';

import React, { useState } from 'react';
import {
  Search,
  History,
  Trash2,
  Eye,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  Info,
  Inbox,
  Copy,
  Download,
  RefreshCw,
} from 'lucide-react';
import type { PlatformAnnouncement } from '@/features/platform-admin/types';
import { getBroadcastStatusStyle } from '../_lib/announcement-metrics';

interface AnnouncementHistoryTableProps {
  announcements: PlatformAnnouncement[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSelectAnnouncement: (announcement: PlatformAnnouncement) => void;
  onDeleteAnnouncement: (id: string, title: string) => void;
  onCloneAnnouncement?: (announcement: PlatformAnnouncement) => void;
}

function stripMarkdownForSnippet(text: string): string {
  if (!text) return '';
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\(.*?\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/[-*_~]{2,}/g, ' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/`/g, ' ')
    .replace(/(^|\s)[-*+](?=\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function AnnouncementHistoryTable({
  announcements,
  isLoading,
  isError = false,
  onRetry,
  onSelectAnnouncement,
  onDeleteAnnouncement,
  onCloneAnnouncement,
}: AnnouncementHistoryTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState<'ALL' | '7D' | '30D' | '90D'>('ALL');

  // Category counts
  const counts = React.useMemo(() => {
    return {
      all: announcements.length,
      security: announcements.filter((a) => a.severity === 'security').length,
      maintenance: announcements.filter((a) => a.severity === 'maintenance').length,
      update: announcements.filter((a) => a.severity === 'update').length,
      info: announcements.filter((a) => a.severity === 'info').length,
    };
  }, [announcements]);

  const filtered = announcements.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && a.severity !== categoryFilter) return false;
    if (dateRange !== 'ALL') {
      const raw = a.sent_at || a.created_at;
      const ts = raw ? Date.parse(raw) : NaN;
      if (!Number.isFinite(ts)) return false;
      const days = dateRange === '7D' ? 7 : dateRange === '30D' ? 30 : 90;
      const cutoff = Date.now() - days * 86_400_000;
      if (ts < cutoff) return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (a.title || '').toLowerCase().includes(q) ||
        (a.body || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q) ||
        (a.created_by_email && a.created_by_email.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const sanitizeCsvCell = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '""';
    let str = String(val).replace(/"/g, '""');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str}"`;
  };

  const handleExportCSV = () => {
    const listToExport = filtered.length > 0 ? filtered : announcements;
    if (!listToExport.length) return;
    const headers = ['ID', 'Title', 'Severity', 'Target Type', 'Channels', 'Recipients', 'Status', 'Sent At', 'Broadcasted By'];
    const rows = listToExport.map((a) => [
      sanitizeCsvCell(a.id),
      sanitizeCsvCell(a.title),
      sanitizeCsvCell(a.severity || 'info'),
      sanitizeCsvCell(a.target_type || 'ALL_USERS'),
      sanitizeCsvCell([a.send_email ? 'Email' : '', a.send_in_app ? 'In-App' : ''].filter(Boolean).join(', ')),
      a.recipients_count || 0,
      sanitizeCsvCell(a.status || 'SENT'),
      sanitizeCsvCell(a.sent_at || a.created_at || ''),
      sanitizeCsvCell(a.created_by_email || ''),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const categorySuffix = categoryFilter !== 'ALL' ? `_${categoryFilter.toLowerCase()}` : '';
    link.setAttribute('download', `pentoolkit_broadcast_audit${categorySuffix}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    const s = getBroadcastStatusStyle(status);
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.06em] border whitespace-nowrap"
        style={{
          backgroundColor: s.bgVar,
          borderColor: s.borderVar,
          color: s.textVar,
          fontFamily: 'var(--font-mono)',
        }}
      >
        <span aria-hidden="true">{s.symbol}</span>
        <span>{s.label}</span>
      </span>
    );
  };

  const formatDate = (raw?: string | null) => {
    if (!raw) return '—';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return raw;
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }) + ' · ' + d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const categoryButtonStyle = (active: boolean, tone: 'brand' | 'security' | 'maintenance' | 'update' | 'info') => {
    if (!active) {
      return {
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-default)',
        color: 'var(--text-secondary)',
      };
    }
    switch (tone) {
      case 'security':
        return {
          backgroundColor: 'var(--sev-critical-bg)',
          borderColor: 'var(--sev-critical-border)',
          color: 'var(--sev-critical-text)',
        };
      case 'maintenance':
        return {
          backgroundColor: 'var(--sev-medium-bg)',
          borderColor: 'var(--sev-medium-border)',
          color: 'var(--sev-medium-text)',
        };
      case 'update':
        return {
          backgroundColor: 'var(--ann-icon-inapp-bg)',
          borderColor: 'var(--ann-icon-inapp-border)',
          color: 'var(--ann-icon-inapp-text)',
        };
      case 'info':
        return {
          backgroundColor: 'var(--ann-icon-users-bg)',
          borderColor: 'var(--ann-icon-users-border)',
          color: 'var(--ann-icon-users-text)',
        };
      case 'brand':
      default:
        return {
          backgroundColor: 'var(--accent-subtle)',
          borderColor: 'var(--accent-primary)',
          color: 'var(--accent-text)',
        };
    }
  };

  return (
    <section
      aria-label="Broadcast History"
      className="space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6"
      style={{ boxShadow: 'var(--ann-card-shadow)' }}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <History size={15} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] truncate">
            Broadcast history
          </h3>
        </div>

        {/* Filter, Search & Export Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search broadcast history by title or status"
              placeholder="Search by title or status..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-8 pr-3 rounded-lg text-[13px] bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all"
            />
          </div>

          <select
            aria-label="Filter broadcasts by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg text-[13px] font-medium bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-secondary)] cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="SENT">Sent</option>
            <option value="SENDING">Sending</option>
            <option value="QUEUED">Queued</option>
            <option value="PARTIALLY_SENT">Partially Sent</option>
            <option value="FAILED">Failed</option>
          </select>

          <select
            aria-label="Filter broadcasts by date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'ALL' | '7D' | '30D' | '90D')}
            className="h-9 px-3 rounded-lg text-[13px] font-medium bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-secondary)] cursor-pointer"
          >
            <option value="ALL">All Time</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
            <option value="90D">Last 90 Days</option>
          </select>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={!announcements.length}
            title="Export Broadcast History as CSV"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-semibold bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={13} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div
        role="group"
        aria-label="Filter broadcasts by category"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          aria-pressed={categoryFilter === 'ALL'}
          onClick={() => setCategoryFilter('ALL')}
          className="px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={categoryButtonStyle(categoryFilter === 'ALL', 'brand')}
        >
          All <span className="opacity-75 ml-0.5 tabular-nums">({counts.all})</span>
        </button>
        <button
          type="button"
          aria-pressed={categoryFilter === 'security'}
          onClick={() => setCategoryFilter('security')}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={categoryButtonStyle(categoryFilter === 'security', 'security')}
        >
          <ShieldAlert size={11} aria-hidden="true" />
          <span>Security</span>
          <span className="opacity-75 tabular-nums">({counts.security})</span>
        </button>
        <button
          type="button"
          aria-pressed={categoryFilter === 'maintenance'}
          onClick={() => setCategoryFilter('maintenance')}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={categoryButtonStyle(categoryFilter === 'maintenance', 'maintenance')}
        >
          <AlertTriangle size={11} aria-hidden="true" />
          <span>Maintenance</span>
          <span className="opacity-75 tabular-nums">({counts.maintenance})</span>
        </button>
        <button
          type="button"
          aria-pressed={categoryFilter === 'update'}
          onClick={() => setCategoryFilter('update')}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={categoryButtonStyle(categoryFilter === 'update', 'update')}
        >
          <Sparkles size={11} aria-hidden="true" />
          <span>Update</span>
          <span className="opacity-75 tabular-nums">({counts.update})</span>
        </button>
        <button
          type="button"
          aria-pressed={categoryFilter === 'info'}
          onClick={() => setCategoryFilter('info')}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={categoryButtonStyle(categoryFilter === 'info', 'info')}
        >
          <Info size={11} aria-hidden="true" />
          <span>General</span>
          <span className="opacity-75 tabular-nums">({counts.info})</span>
        </button>
      </div>

      {/* Announcements Table */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
        <table className="w-full text-left text-[13px]">
          <thead
            className="text-[var(--text-muted)] font-semibold text-[11px] uppercase tracking-[0.06em] border-b border-[var(--border-default)]"
            style={{ backgroundColor: 'var(--ann-surface-soft)' }}
          >
            <tr>
              <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
              <th className="py-3 px-3">Title</th>
              <th className="py-3 px-3 whitespace-nowrap">Status</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Recipients</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Emails Sent</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Emails Failed</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">In-App Sent</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-xs text-[var(--text-muted)]">
                  Loading announcement history…
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={8} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div
                      className="w-11 h-11 rounded-xl border flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--sev-critical-bg)',
                        borderColor: 'var(--sev-critical-border)',
                        color: 'var(--sev-critical-text)',
                      }}
                      aria-hidden="true"
                    >
                      <AlertTriangle size={20} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        Failed to load broadcast history.
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Please check your connection and try again.
                      </p>
                    </div>
                    {onRetry && (
                      <button
                        type="button"
                        onClick={onRetry}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                        style={{
                          backgroundColor: 'var(--accent-subtle)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        <RefreshCw size={12} aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
                      <Inbox size={22} strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    {announcements.length === 0 ? (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          No announcements broadcasted yet.
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Compose and send your first announcement above.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-w-sm">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          No announcements match your search or filters.
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {search.trim() ? (
                            <>No records matching &ldquo;{search.trim()}&rdquo; in current view.</>
                          ) : (
                            <>No records found for the active filters.</>
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setStatusFilter('ALL');
                            setCategoryFilter('ALL');
                            setDateRange('ALL');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer mt-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                          style={{
                            backgroundColor: 'var(--accent-subtle)',
                            borderColor: 'var(--accent-border)',
                            color: 'var(--accent-text)',
                          }}
                        >
                          Clear filters &amp; search
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const emailsFailed = item.emails_failed_count ?? 0;
                const emailsSent = item.emails_sent_count ?? 0;
                const inAppSent = item.inapp_sent_count ?? 0;
                return (
                  <tr
                    key={item.id}
                    onClick={() => onSelectAnnouncement(item)}
                    className="hover:bg-[var(--bg-hover)] transition-colors group cursor-pointer"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className="text-[11px] text-[var(--text-secondary)] tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatDate(item.sent_at || item.created_at)}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-[260px]">
                      <p className="font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-text)] transition-colors">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5 font-normal">
                        {stripMarkdownForSnippet(item.body)}
                      </p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>
                    <td
                      className="py-3 px-3 text-right whitespace-nowrap font-semibold text-[var(--text-primary)] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {(item.recipients_count ?? 0).toLocaleString()}
                    </td>
                    <td
                      className="py-3 px-3 text-right whitespace-nowrap text-[var(--text-secondary)] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {item.send_email || emailsSent > 0 ? emailsSent.toLocaleString() : '—'}
                    </td>
                    <td
                      className="py-3 px-3 text-right whitespace-nowrap tabular-nums"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        color: emailsFailed > 0 ? 'var(--sev-critical-text)' : 'var(--text-muted)',
                        fontWeight: emailsFailed > 0 ? 600 : 400,
                      }}
                    >
                      {item.send_email || emailsFailed > 0 ? emailsFailed.toLocaleString() : '—'}
                    </td>
                    <td
                      className="py-3 px-3 text-right whitespace-nowrap text-[var(--text-secondary)] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {item.send_in_app || inAppSent > 0 ? inAppSent.toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div
                        className="inline-flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectAnnouncement(item)}
                          aria-label={`View details for ${item.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-transparent group-hover:border-[var(--border-default)] group-hover:bg-[var(--bg-card)] hover:!border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                          style={{ color: 'var(--accent-text)' }}
                        >
                          <Eye size={12} aria-hidden="true" />
                          <span>View Detail</span>
                        </button>
                        {onCloneAnnouncement && (
                          <button
                            type="button"
                            onClick={() => onCloneAnnouncement(item)}
                            aria-label={`Clone ${item.title}`}
                            title="Duplicate / Reuse in Composer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-transparent group-hover:border-[var(--border-default)] group-hover:bg-[var(--bg-card)] hover:!border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                          >
                            <Copy size={12} aria-hidden="true" />
                            <span>Clone</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteAnnouncement(item.id, item.title);
                          }}
                          aria-label={`Delete ${item.title}`}
                          title="Delete Announcement Record"
                          className="p-1.5 rounded-lg border border-transparent text-[var(--text-muted)] hover:text-[var(--sev-critical-text)] hover:border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical-bg)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
