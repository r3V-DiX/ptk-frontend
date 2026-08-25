// Path: src/app/admin/docker/_components/DockerDispatchMatrixTable.tsx
// Authoritative Pentoolkit V2 Tool-to-Runner Dispatch Matrix Table

'use client';

import React from 'react';
import {
  Layers,
  Search,
  Check,
  RefreshCw,
  Play,
  Terminal,
  Box,
  Zap,
} from 'lucide-react';
import type { ToolMappingInfo } from '@/features/platform-admin/types';

interface DockerDispatchMatrixTableProps {
  mappings: ToolMappingInfo[];
  search: string;
  categoryFilter: string;
  activeTestingId: string | null;
  onSearchChange: (v: string) => void;
  onCategoryFilterChange: (v: string) => void;
  onTestTool: (toolId: string) => void;
}

export function DockerDispatchMatrixTable({
  mappings,
  search,
  categoryFilter,
  activeTestingId,
  onSearchChange,
  onCategoryFilterChange,
  onTestTool,
}: DockerDispatchMatrixTableProps) {
  const filteredMappings = mappings.filter((m) => {
    const matchesSearch =
      !search ||
      m.tool_id.toLowerCase().includes(search.toLowerCase()) ||
      m.display_name.toLowerCase().includes(search.toLowerCase()) ||
      m.runner_image.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (categoryFilter === 'web') return m.runner_image.includes('runner-web');
    if (categoryFilter === 'injection') return m.runner_image.includes('runner-injection');
    if (categoryFilter === 'cms') return m.runner_image.includes('runner-cms');
    if (categoryFilter === 'network') return m.runner_image.includes('runner-network');
    return true;
  });

  return (
    <section aria-labelledby="dispatch-matrix-title" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
        <h2 id="dispatch-matrix-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-indigo-500" />
          Tool-to-Runner Dispatch Matrix &amp; Isolation Routing
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Showing <strong className="text-[var(--text-primary)]">{filteredMappings.length}</strong> of{' '}
          <strong className="text-[var(--text-primary)]">{mappings.length}</strong> scanner modules
        </span>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder="Search scanners by name, ID, or container runner..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs">
          {[
            { id: 'all', label: 'ALL PODS' },
            { id: 'web', label: 'WEB' },
            { id: 'injection', label: 'INJECTION' },
            { id: 'cms', label: 'CMS' },
            { id: 'network', label: 'NETWORK' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onCategoryFilterChange(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                categoryFilter === tab.id
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Modern Refined Matrix Table */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-3.5 px-4 sm:px-6">Scanner Module</th>
                <th className="py-3.5 px-4">Assigned Container Runner</th>
                <th className="py-3.5 px-4">Native Host Binary</th>
                <th className="py-3.5 px-4">Active Dispatch Mode</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Quick Diagnostics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {filteredMappings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-[var(--text-muted)]">
                    <Layers size={36} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
                    <p className="font-bold text-sm text-[var(--text-primary)] m-0">No mapped tools found</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">No scanners match the active search or category filter.</p>
                  </td>
                </tr>
              ) : (
                filteredMappings.map((m) => {
                  const isTestingThis = activeTestingId === m.tool_id;

                  return (
                    <tr key={m.tool_id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors group">
                      {/* Scanner Module */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-2xs group-hover:border-indigo-500/40 transition-all">
                            <Terminal size={16} strokeWidth={2.2} />
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-bold text-sm text-[var(--text-primary)]">
                              {m.display_name}
                            </div>
                            <span className="font-mono text-[11px] text-[var(--text-muted)] block">
                              {m.tool_id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Assigned Container Runner */}
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
                          <Box size={13} className="text-indigo-400 shrink-0" />
                          <span>{m.runner_image}</span>
                        </div>
                      </td>

                      {/* Native Host Binary */}
                      <td className="py-3.5 px-4">
                        {m.native_available ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                            <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                            Available on Host
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                            <span className="size-2 rounded-full bg-[var(--text-muted)]" />
                            Container Only
                          </span>
                        )}
                      </td>

                      {/* Active Dispatch Mode */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold shadow-2xs border ${
                            m.preferred_mode === 'container'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}
                        >
                          {m.preferred_mode === 'container' ? (
                            <>
                              <Box size={13} />
                              <span>Container Preferred</span>
                            </>
                          ) : (
                            <>
                              <Zap size={13} />
                              <span>Native Host</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* Quick Diagnostics */}
                      <td className="py-3.5 px-4 sm:px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onTestTool(m.tool_id)}
                          disabled={isTestingThis}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                        >
                          {isTestingThis ? (
                            <RefreshCw size={13} className="animate-spin text-indigo-500" />
                          ) : (
                            <Play size={13} className="text-indigo-400 fill-current" />
                          )}
                          <span>{isTestingThis ? 'Testing…' : 'Test Module'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
