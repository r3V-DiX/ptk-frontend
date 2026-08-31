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
} from 'lucide-react';
import type { PlatformAnnouncement } from '@/features/platform-admin/types';

interface AnnouncementHistoryTableProps {
  announcements: PlatformAnnouncement[];
  isLoading: boolean;
  onSelectAnnouncement: (announcement: PlatformAnnouncement) => void;
  onDeleteAnnouncement: (id: string) => void;
}

export function AnnouncementHistoryTable({
  announcements,
  isLoading,
  onSelectAnnouncement,
  onDeleteAnnouncement,
}: AnnouncementHistoryTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = announcements.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q) ||
        (a.created_by_email && a.created_by_email.toLowerCase().includes(q))
      );
    }
    return true;
  });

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

      {/* Announcements Table */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase tracking-wider font-bold text-[10px] border-b border-[var(--border-default)]">
            <tr>
              <th className="py-3 px-4">SUBJECT & CONTENT</th>
              <th className="py-3 px-4">CATEGORY</th>
              <th className="py-3 px-4">CHANNELS</th>
              <th className="py-3 px-4">RECIPIENTS</th>
              <th className="py-3 px-4">BROADCASTED BY</th>
              <th className="py-3 px-4">SENT TIME</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-xs text-[var(--text-muted)]">
                  Loading announcement history...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              /* Empty State matching mockup */
              <tr>
                <td colSpan={8} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
                      <Inbox size={22} strokeWidth={1.5} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        No announcements broadcasted yet.
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Compose and send your first announcement.
                      </p>
                    </div>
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
                  <td className="py-3 px-4 max-w-[280px]">
                    <p className="font-bold text-[var(--text-primary)] truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate font-mono mt-0.5">
                      {item.body}
                    </p>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {getSeverityBadge(item.severity)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {item.send_email && (
                        <span title="Email broadcast" className="text-emerald-500">
                          <Mail size={14} />
                        </span>
                      )}
                      {item.send_in_app && (
                        <span title="In-App notification" className="text-blue-500">
                          <Bell size={14} />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="font-bold text-[var(--text-primary)]">
                      {item.recipients_count}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] ml-1">users</span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)] font-mono text-[11px]">
                    {item.created_by_email || item.created_by_user_id}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-[var(--text-muted)] font-mono text-[11px]">
                    {item.sent_at || item.created_at
                      ? new Date(item.sent_at || item.created_at).toLocaleString()
                      : '—'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {getStatusBadge(item.status)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onSelectAnnouncement(item)}
                        title="Inspect Telemetry Inline"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete announcement "${item.title}" from history?`)) {
                            onDeleteAnnouncement(item.id);
                          }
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
