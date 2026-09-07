// Path: src/app/admin/firmware/_components/FirmwareFindingsTab.tsx
'use client';

import React from 'react';
import { Search, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginatedResult, PlatformFirmwareFindingItem } from '@/features/platform-admin/types';

interface FirmwareFindingsTabProps {
  findingsData?: PaginatedResult<PlatformFirmwareFindingItem>;
  loading: boolean;
  search: string;
  setSearch: (val: string) => void;
  severity: string;
  setSeverity: (val: string) => void;
  page: number;
  setPage: (val: number) => void;
}

export function FirmwareFindingsTab({
  findingsData,
  loading,
  search,
  setSearch,
  severity,
  setSeverity,
  page,
  setPage,
}: FirmwareFindingsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search finding title, path, CWE..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(0);
            }}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] focus:outline-hidden"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="info">Info</option>
          </select>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Showing {findingsData?.items.length ?? 0} of {findingsData?.total ?? 0} findings
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-subtle)] font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Title / Category</th>
                <th className="py-3 px-4">CWE / CVSS</th>
                <th className="py-3 px-4">File Path</th>
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Date Detected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-[var(--text-muted)]">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-400" />
                    Loading global findings...
                  </td>
                </tr>
              ) : findingsData?.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-[var(--text-muted)]">
                    No firmware findings found.
                  </td>
                </tr>
              ) : (
                findingsData?.items.map((f) => (
                  <tr key={f.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                          f.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : f.severity === 'high'
                            ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                            : f.severity === 'medium'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {f.severity}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-semibold text-[var(--text-primary)]">
                      {f.title}
                      <div className="text-[10px] text-[var(--text-muted)] font-normal">{f.category}</div>
                    </td>

                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div>{f.cwe || 'CWE-Unknown'}</div>
                      <div className="text-[10px] text-rose-400">CVSS {f.cvss?.toFixed(1) ?? '5.0'}</div>
                    </td>

                    <td
                      className="py-3 px-4 font-mono text-[11px] text-[var(--text-muted)] truncate max-w-[250px]"
                      title={f.file_path || ''}
                    >
                      {f.file_path || '—'} {f.line_number ? `:${f.line_number}` : ''}
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
                        {f.org_id}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-[11px] text-[var(--text-muted)]">
                      {f.created_at ? new Date(f.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <div>Page {page + 1}</div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-30"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              disabled={(page + 1) * 25 >= (findingsData?.total ?? 0)}
              onClick={() => setPage(page + 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
