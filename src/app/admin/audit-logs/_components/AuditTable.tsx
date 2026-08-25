// Path: src/app/admin/audit-logs/_components/AuditTable.tsx
// Authoritative Pentoolkit V2 Immutable Audit Stream Data Table with URL-Based Resource Icons & Inline Details

'use client';

import React, { useState } from 'react';
import {
  ClipboardList,
  Eye,
  RefreshCw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Globe,
  User,
  KeyRound,
  Activity,
  Wrench,
  Boxes,
  ShieldAlert,
  Bug,
  Building2,
  CreditCard,
  Sliders,
  Terminal,
} from 'lucide-react';
import type { PlatformAuditLog } from '@/features/platform-admin/types';
import { AuditSeverityBadge } from './AuditDetailDrawer';
import { AuditExpandedRow } from './AuditExpandedRow';

interface AuditTableProps {
  logs: PlatformAuditLog[];
  isLoading: boolean;
  error: unknown;
  total: number;
  page: number;
  limit: number;
  timeFormat: 'UTC' | 'LOCAL';
  onSelectLog: (log: PlatformAuditLog) => void;
  onPageChange: (newPage: number) => void;
}

export function getAuditResourceMeta(pathStr?: string | null, categoryStr?: string | null, actionStr?: string | null) {
  const target = `${pathStr || ''} ${categoryStr || ''} ${actionStr || ''}`.toLowerCase();

  if (target.includes('/auth') || target.includes('login') || target.includes('logout') || target.includes('session')) {
    return {
      icon: KeyRound,
      label: 'Auth & Identity',
      colorClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
      tag: 'AUTH',
    };
  }
  if (target.includes('/scans') || target.includes('/bulk-scans') || target.includes('/scheduled-scans') || target.includes('scan')) {
    return {
      icon: Activity,
      label: 'Security Scan',
      colorClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
      tag: 'SCAN',
    };
  }
  if (target.includes('/tools') || target.includes('engine') || target.includes('tool')) {
    return {
      icon: Wrench,
      label: 'Scanner Tools',
      colorClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      tag: 'TOOLS',
    };
  }
  if (target.includes('/docker') || target.includes('container') || target.includes('fleet')) {
    return {
      icon: Boxes,
      label: 'Docker Fleet',
      colorClass: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
      tag: 'DOCKER',
    };
  }
  if (target.includes('/privacy') || target.includes('consent') || target.includes('dpdp') || target.includes('gdpr')) {
    return {
      icon: ShieldAlert,
      label: 'DPDP & Privacy',
      colorClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
      tag: 'PRIVACY',
    };
  }
  if (target.includes('/findings') || target.includes('vulnerabilit')) {
    return {
      icon: Bug,
      label: 'Vulnerability',
      colorClass: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
      tag: 'FINDING',
    };
  }
  if (target.includes('/organizations') || target.includes('/members') || target.includes('/workspace')) {
    return {
      icon: Building2,
      label: 'Organization',
      colorClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
      tag: 'ORG',
    };
  }
  if (target.includes('/billing') || target.includes('/plans') || target.includes('/subscriptions')) {
    return {
      icon: CreditCard,
      label: 'Billing',
      colorClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      tag: 'BILLING',
    };
  }
  if (target.includes('/admin') || target.includes('admin') || target.includes('system')) {
    return {
      icon: Sliders,
      label: 'Admin Control',
      colorClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
      tag: 'ADMIN',
    };
  }

  return {
    icon: Globe,
    label: 'API Gateway',
    colorClass: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    tag: 'API',
  };
}

function getMethodBadge(method?: string | null) {
  if (!method) return null;
  const m = method.toUpperCase();
  if (m === 'GET') {
    return <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">GET</span>;
  }
  if (m === 'POST') {
    return <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">POST</span>;
  }
  if (m === 'DELETE') {
    return <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">DEL</span>;
  }
  if (m === 'PUT' || m === 'PATCH') {
    return <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">{m}</span>;
  }
  return <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">{m}</span>;
}

export function AuditTable({
  logs,
  isLoading,
  error,
  total,
  page,
  limit,
  timeFormat,
  onSelectLog,
  onPageChange,
}: AuditTableProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const totalPages = Math.ceil(total / limit) || 1;

  const toggleExpand = (logId: string) => {
    setExpandedLogId((prev) => (prev === logId ? null : logId));
  };

  const formatTimestamp = (dateStr: string) => {
    const d = new Date(dateStr);
    if (timeFormat === 'UTC') {
      return d.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    }
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-3.5 px-4 sm:px-6">Timestamp</th>
              <th className="py-3.5 px-4">Severity</th>
              <th className="py-3.5 px-4">Action &amp; Resource</th>
              <th className="py-3.5 px-4">Actor Identity</th>
              <th className="py-3.5 px-4">Response &amp; Summary</th>
              <th className="py-3.5 px-4 sm:px-6 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-24 text-center text-[var(--text-muted)]">
                  <RefreshCw size={28} className="animate-spin mx-auto mb-3 text-indigo-500" />
                  <span className="font-medium text-xs">Loading immutable audit stream…</span>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-rose-400">
                  <AlertTriangle size={32} className="mx-auto mb-2 text-rose-400" />
                  <p className="font-bold text-sm text-[var(--text-primary)] m-0">Failed to load audit records</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{(error as any)?.message || 'Network error'}</p>
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-20 text-center text-[var(--text-muted)]">
                  <ClipboardList size={36} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
                  <p className="font-bold text-sm text-[var(--text-primary)] m-0">No audit records found</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">Try adjusting filters or selecting a different date range.</p>
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const actorEmail = log.actor_email || log.user_email || log.actor_id || log.user_id || 'System';
                const isExpanded = expandedLogId === log.id;
                const method = log.method || (log.action.includes(' ') ? log.action.split(' ')[0] : null);
                const path = log.path || (log.action.includes(' ') ? log.action.split(' ')[1] : null);
                const resourceMeta = getAuditResourceMeta(path, log.category, log.action);
                const ResourceIcon = resourceMeta.icon;

                return (
                  <React.Fragment key={log.id}>
                    <tr
                      onClick={() => toggleExpand(log.id)}
                      className={`transition-colors cursor-pointer group ${
                        isExpanded ? 'bg-[var(--bg-elevated)]/60' : 'hover:bg-[var(--bg-elevated)]/40'
                      }`}
                    >
                      {/* Timestamp */}
                      <td className="py-3.5 px-4 sm:px-6 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                        {formatTimestamp(log.created_at)}
                      </td>

                      {/* Severity */}
                      <td className="py-3.5 px-4">
                        <AuditSeverityBadge level={log.level} />
                      </td>

                      {/* Action & Resource (with URL-based Icon) */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`size-8 rounded-xl flex items-center justify-center shrink-0 border ${resourceMeta.colorClass} shadow-2xs`}>
                            <ResourceIcon size={15} strokeWidth={2.2} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5 font-mono">
                              {method && getMethodBadge(method)}
                              <span className="truncate max-w-[200px]" title={path || log.action}>
                                {path || log.action}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-[10px] text-[var(--text-muted)] font-medium">
                                {resourceMeta.label}
                              </span>
                              <span className="text-[10px] text-[var(--border-subtle)]">·</span>
                              <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase">
                                {log.category}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Actor Identity */}
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <div className="flex items-center gap-2">
                          <div className="size-6 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                            <User size={12} />
                          </div>
                          <span className="font-bold text-[var(--text-primary)] truncate max-w-[150px]" title={actorEmail}>
                            {actorEmail}
                          </span>
                        </div>
                      </td>

                      {/* Response & Summary */}
                      <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            (log.status_code || 200) < 400
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}>
                            {log.status_code || 200}
                          </span>
                          <span className="line-clamp-1 max-w-[220px] text-[11px] text-[var(--text-muted)]" title={log.message || log.action}>
                            {log.message || `${log.action}`}
                          </span>
                        </div>
                      </td>

                      {/* Inspect Button & Chevron */}
                      <td className="py-3.5 px-4 sm:px-6 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectLog(log);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition shadow-2xs cursor-pointer"
                          >
                            <Eye size={12} />
                            <span className="hidden sm:inline">Inspect</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(log.id);
                            }}
                            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer"
                            aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
                          >
                            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Inline Expanded 3-Column Detail Row */}
                    {isExpanded && (
                      <AuditExpandedRow
                        log={log}
                      />
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 sm:px-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <span className="text-xs text-[var(--text-muted)]">
            Showing <span className="font-bold text-[var(--text-primary)]">{page * limit + 1}</span> to{' '}
            <span className="font-bold text-[var(--text-primary)]">{Math.min((page + 1) * limit, total)}</span> of{' '}
            <span className="font-bold text-[var(--text-primary)]">{total}</span> records
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => onPageChange(Math.max(0, page - 1))}
              className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              aria-label="Previous Page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 text-xs font-mono font-bold text-[var(--text-primary)]">
              {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => onPageChange(page + 1)}
              className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              aria-label="Next Page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
