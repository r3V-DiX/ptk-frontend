// Path: src/app/admin/users/[id]/_components/UserDetailSessionsTab.tsx
// Active Sessions & Devices Tab Panel for User Detail Console

'use client';

import React from 'react';
import { Laptop, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import type { PlatformUserSession } from '@/features/platform-admin/types';
import { formatDate, formatDateTime } from './utils';

interface UserDetailSessionsTabProps {
  sessions: PlatformUserSession[];
  isLoading: boolean;
  isPendingRevokeAll: boolean;
  isPendingRevokeSingle: boolean;
  onRevokeSession: (sessionId: string) => void;
  onRevokeAllSessions: () => void;
}

export function UserDetailSessionsTab({
  sessions,
  isLoading,
  isPendingRevokeAll,
  isPendingRevokeSingle,
  onRevokeSession,
  onRevokeAllSessions,
}: UserDetailSessionsTabProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0">
      <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Laptop size={16} className="text-purple-500" />
            Active Sessions &amp; Connected Devices
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Real-time active tokens and connected endpoints. No raw session tokens are exposed.
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={onRevokeAllSessions}
            disabled={isPendingRevokeAll}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white transition cursor-pointer self-start sm:self-auto disabled:opacity-60 shadow-xs"
          >
            <LogOut size={13} strokeWidth={2.2} />
            <span>Sign Out All Sessions</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-[var(--text-muted)] space-y-2">
          <RefreshCw size={24} className="animate-spin text-purple-500 mx-auto" />
          <p>Loading active session telemetry...</p>
        </div>
      ) : sessions.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
              <tr>
                <th className="py-3 px-4 sm:px-5">Device / Client</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Last Activity</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4">Expires</th>
                <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {sessions.map((sess) => (
                <tr key={sess.id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                  <td className="py-3 px-4 sm:px-5">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-xl bg-[#F0EDFF] border border-[#C7D2FE] text-[#5B4BDB] flex items-center justify-center shrink-0 shadow-2xs">
                        <Laptop size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-[var(--text-primary)] truncate max-w-[280px]">
                          {sess.device_label || 'Web Browser'}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[280px]">
                          {sess.user_agent || `Session ID: ${sess.id}`}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono font-bold text-xs text-[var(--text-primary)]">
                    {sess.ip_address || 'Unknown'}
                  </td>

                  <td className="py-3 px-4 font-mono font-bold text-[#047857]">
                    {formatDateTime(sess.last_activity)}
                  </td>

                  <td className="py-3 px-4 font-mono text-[var(--text-secondary)] font-medium">
                    {formatDate(sess.created_at)}
                  </td>

                  <td className="py-3 px-4 font-mono text-[var(--text-muted)]">
                    {formatDate(sess.expires_at)}
                  </td>

                  <td className="py-3 px-4 sm:px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onRevokeSession(sess.id)}
                      disabled={isPendingRevokeSingle}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B91C1C] hover:text-white bg-[#FEE2E2] hover:bg-[#B91C1C] border border-[#FCA5A5] transition cursor-pointer disabled:opacity-60 shadow-2xs"
                      title="Revoke active session"
                    >
                      <Trash2 size={12} />
                      <span>Revoke Session</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
          <Laptop size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No Active Sessions</p>
          <p>This user has no active authentication sessions currently open.</p>
        </div>
      )}
    </div>
  );
}
