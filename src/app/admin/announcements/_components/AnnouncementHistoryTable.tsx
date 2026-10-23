'use client';

import React, { useState } from 'react';
import {
  Search,
  FileText,
  Mail,
  Bell,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  Info,
  Inbox,
  Copy,
  Download,
  Filter,
} from 'lucide-react';
import type { PlatformAnnouncement } from '@/features/platform-admin/types';

interface AnnouncementHistoryTableProps {
  announcements: PlatformAnnouncement[];
  isLoading: boolean;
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
  onSelectAnnouncement,
  onDeleteAnnouncement,
  onCloneAnnouncement,
}: AnnouncementHistoryTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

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
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (a.title || '').toLowerCase().includes(q) ||
        (a.body || '').toLowerCase().includes(q) ||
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
    switch (status) {
      case 'SENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 size={11} /> Sent
          </span>
        );
      case 'SENDING':
      case 'QUEUED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse">
            <Clock size={11} /> Processing
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-500 border border-red-500/20">
            <AlertTriangle size={11} /> Failed
          </span>
        );
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'security':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 text-red-500 border border-red-500/20">
            <ShieldAlert size={10} /> Security
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <AlertTriangle size={10} /> Maintenance
          </span>
        );
      case 'update':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/10 text-purple-500 border border-purple-500/20">
            <Sparkles size={10} /> Update
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <Info size={10} /> General
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-default)] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 shrink-0">
            <FileText size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Broadcast History & Audit Log
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Complete record of previously sent administrative announcements and delivery statistics.
            </p>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-[220px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search announcements..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="SENT">Sent</option>
            <option value="QUEUED">Queued</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      {/* Category Pills & Table Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              categoryFilter === 'ALL'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            All Categories <span className="opacity-70 ml-1">({counts.all})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('security')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              categoryFilter === 'security'
                ? 'bg-red-600 text-white shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            <ShieldAlert size={11} className={categoryFilter === 'security' ? 'text-white' : 'text-red-500'} />
            Security <span className="opacity-70 ml-0.5">({counts.security})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('maintenance')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              categoryFilter === 'maintenance'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            <AlertTriangle size={11} className={categoryFilter === 'maintenance' ? 'text-white' : 'text-amber-500'} />
            Maintenance <span className="opacity-70 ml-0.5">({counts.maintenance})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('update')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              categoryFilter === 'update'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            <Sparkles size={11} className={categoryFilter === 'update' ? 'text-white' : 'text-purple-400'} />
            Update <span className="opacity-70 ml-0.5">({counts.update})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('info')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              categoryFilter === 'info'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            <Info size={11} className={categoryFilter === 'info' ? 'text-white' : 'text-blue-500'} />
            General <span className="opacity-70 ml-0.5">({counts.info})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          disabled={!announcements.length}
          title="Export Broadcast History as CSV"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50"
        >
          <Download size={13} /> Export CSV
        </button>
      </div>

      {/* Announcements Table */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase tracking-wider font-bold text-[10px] border-b border-[var(--border-default)]">
            <tr>
              <th className="py-3 px-4">SUBJECT & CONTENT</th>
              <th className="py-3 px-3">CATEGORY</th>
              <th className="py-3 px-3">AUDIENCE</th>
              <th className="py-3 px-3">SENT AT / BY</th>
              <th className="py-3 px-3">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-xs text-[var(--text-muted)]">
                  Loading announcement history...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              /* Empty State: Differentiate 0 total vs 0 filter matches */
              <tr>
                <td colSpan={6} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
                      <Inbox size={22} strokeWidth={1.5} />
                    </div>
                    {announcements.length === 0 ? (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          No announcements broadcasted yet.
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Compose and send your first announcement.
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
                            <>No records found for the active category filter.</>
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setStatusFilter('ALL');
                            setCategoryFilter('ALL');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/25 transition-all cursor-pointer mt-1"
                        >
                          Clear filters &amp; search
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => onSelectAnnouncement(item)}
                  className="hover:bg-[var(--bg-hover)] transition-colors group cursor-pointer"
                >
                  <td className="py-3 px-4 max-w-xs sm:max-w-sm md:max-w-md">
                    <p className="font-bold text-[var(--text-primary)] truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5 leading-relaxed font-normal">
                      {stripMarkdownForSnippet(item.body)}
                    </p>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getSeverityBadge(item.severity)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {item.recipients_count.toLocaleString()}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.send_email && (
                          <span title="Email broadcast active" className="text-emerald-500">
                            <Mail size={13} />
                          </span>
                        )}
                        {item.send_in_app && (
                          <span title="In-App notification active" className="text-blue-500">
                            <Bell size={13} />
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                        {(() => {
                          const raw = item.sent_at || item.created_at;
                          if (!raw) return '—';
                          const d = new Date(raw);
                          return isNaN(d.getTime())
                            ? raw
                            : d.toLocaleDateString('en-GB', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              });
                        })()}
                      </span>
                      <span
                        className="text-[10px] text-[var(--text-muted)] truncate max-w-[140px] font-mono"
                        title={item.created_by_email || item.created_by_user_id || 'Platform Admin'}
                      >
                        by {item.created_by_email ? item.created_by_email.split('@')[0] : 'admin'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getStatusBadge(item.status)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {onCloneAnnouncement && (
                        <button
                          type="button"
                          onClick={() => onCloneAnnouncement(item)}
                          title="Duplicate / Reuse in Composer"
                          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-500/10 transition-colors cursor-pointer"
                        >
                          <Copy size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectAnnouncement(item)}
                        title="Inspect Announcement"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAnnouncement(item.id, item.title);
                        }}
                        title="Delete Announcement Record"
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
