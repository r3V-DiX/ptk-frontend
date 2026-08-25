'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-targets.tsx
// Authoritative Pentoolkit V2 Per-Target Execution Telemetry

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Globe,
  Search,
  Clock,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { formatDate } from '@/features/findings/services/findings.service';
import { deriveExecutionSummary, coverageCompactLabel } from '@/lib/utils/execution-coverage';
import { StatusIndicator } from './bulk-scan-header';

export interface ChildScan {
  id: string;
  scan_id?: string;
  target: string;
  status: string;
  findings_count?: number;
  duration_seconds?: number | null;
  started_at?: string | null;
  completed_at?: string | null;
  error?: string | null;
  tool_statuses?: Record<string, string> | null;
  tools?: string[];
  tool_errors?: Record<string, string> | null;
}

interface BulkScanTargetsProps {
  childScans: ChildScan[];
}

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`;
}

export function BulkScanTargets({ childScans }: BulkScanTargetsProps) {
  const [search, setSearch] = useState('');

  const filteredScans = useMemo(() => {
    if (!search.trim()) return childScans;
    const q = search.toLowerCase();
    return childScans.filter((s) => s.target?.toLowerCase().includes(q));
  }, [childScans, search]);

  if (childScans.length === 0) return null;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* Header bar */}
      <div className="p-5 sm:p-6 border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center shrink-0">
            <Globe size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 flex items-center gap-2.5">
              <span>Per-Target Execution Telemetry</span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                {childScans.length}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5 m-0">
              Individual target runner state and execution metrics
            </p>
          </div>
        </div>

        {/* Search Filter */}
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter targets by host..."
            className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs font-mono"
          />
        </div>
      </div>

      {/* Table Area */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
              <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs">Target Host</th>
              <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs">Runner Status</th>
              <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs">Findings</th>
              <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs hidden md:table-cell">Duration</th>
              <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs hidden lg:table-cell">Started</th>
              <th className="px-6 py-3.5 text-right font-semibold uppercase tracking-wider text-xs">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filteredScans.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-sm text-[var(--text-muted)]">
                  No targets matched &ldquo;{search}&rdquo;
                </td>
              </tr>
            ) : (
              filteredScans.map((scan) => {
                const sid = scan.scan_id ?? scan.id;
                const findingsCount = scan.findings_count ?? 0;
                const execSummary = deriveExecutionSummary(scan.status, scan.tool_statuses, scan.tools ?? []);
                const coverageLabel = coverageCompactLabel(execSummary);

                return (
                  <tr
                    key={sid}
                    className="hover:bg-[var(--bg-elevated)] transition-colors group"
                  >
                    {/* Target Host */}
                    <td className="px-6 py-4 font-mono font-semibold text-[var(--text-primary)] text-xs sm:text-sm">
                      <div className="flex items-center gap-2.5">
                        <span className="size-2 rounded-full bg-indigo-500 shrink-0" />
                        <span className="truncate max-w-[240px] sm:max-w-xs">{scan.target}</span>
                      </div>
                    </td>

                    {/* Runner Status & Coverage */}
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusIndicator status={scan.status} />
                        {coverageLabel && (
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-md font-mono font-semibold border ${
                              execSummary.coverage === 'no_success'
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}
                          >
                            {coverageLabel}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Findings */}
                    <td className="px-6 py-4">
                      {findingsCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-500/10 text-orange-400 border border-orange-500/20">
                          <ShieldAlert size={13} />
                          <span>{findingsCount}</span>
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)] font-mono text-sm">0</span>
                      )}
                    </td>

                    {/* Duration */}
                    <td className="px-6 py-4 hidden md:table-cell text-[var(--text-muted)] font-mono text-xs sm:text-sm">
                      {scan.duration_seconds ? (
                        <span className="flex items-center gap-1.5">
                          <Clock size={13} />
                          <span>{formatDuration(scan.duration_seconds)}</span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>

                    {/* Started */}
                    <td className="px-6 py-4 hidden lg:table-cell text-[var(--text-muted)] font-mono text-xs sm:text-sm">
                      {scan.started_at ? formatDate(scan.started_at) : '—'}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      {sid ? (
                        <Link
                          href={`/dashboard/scans/${sid}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors no-underline"
                        >
                          <span>Scan Details</span>
                          <ChevronRight size={14} />
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
