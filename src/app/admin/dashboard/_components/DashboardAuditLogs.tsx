// Path: src/app/admin/dashboard/_components/DashboardAuditLogs.tsx
// Authoritative Pentoolkit V2 Recent Administrative & Security Audit Trail (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ChevronRight } from 'lucide-react';
import type { PlatformAuditLog } from '@/features/platform-admin/types';

interface DashboardAuditLogsProps {
  logs?: PlatformAuditLog[];
  isLoading: boolean;
}

function MethodBadge({ action }: { action: string }) {
  const act = (action || '').toUpperCase();
  if (act.startsWith('GET') || act.includes('.READ') || act.includes('.LIST')) {
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-2xs">
        GET
      </span>
    );
  }
  if (act.startsWith('POST') || act.includes('.CREATE') || act.includes('.ADD')) {
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-2xs">
        POST
      </span>
    );
  }
  if (act.startsWith('PATCH') || act.startsWith('PUT') || act.includes('.UPDATE') || act.includes('.MODIFY')) {
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        PATCH
      </span>
    );
  }
  if (act.startsWith('DELETE') || act.includes('.REMOVE') || act.includes('.REVOKE') || act.includes('.DELETE')) {
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        DEL
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
      EVENT
    </span>
  );
}

export function DashboardAuditLogs({ logs = [], isLoading }: DashboardAuditLogsProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden hover:border-indigo-500/30 transition-all">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
            <ShieldAlert size={16} strokeWidth={2.2} />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Recent Administrative &amp; Security Events
            </h2>
            <p className="text-[10px] text-[var(--text-muted)] m-0 mt-0.5 font-mono">
              Immutable platform audit trail &amp; IAM events
            </p>
          </div>
        </div>
        <Link
          href="/admin/audit-logs"
          className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1 group"
        >
          <span>View All Audit Logs</span>
          <ChevronRight size={12} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      <div className="p-5">
        {isLoading ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-11 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : logs.length > 0 ? (
          <div className="divide-y divide-[var(--border-subtle)]">
            {logs.map((log) => (
              <div
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3 hover:bg-[var(--bg-elevated)]/50 px-3 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MethodBadge action={log.action} />
                  <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                    {new Date(log.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                  <span className="truncate text-[var(--text-primary)] font-bold">
                    {log.message || log.action}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[var(--text-muted)] text-[11px] shrink-0 self-end sm:self-auto">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-mono text-[10px] font-bold">
                    {log.user_email ?? log.user_id ?? 'System'}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-[var(--text-muted)]">
            No recent administrative events recorded in database.
          </div>
        )}
      </div>
    </div>
  );
}
