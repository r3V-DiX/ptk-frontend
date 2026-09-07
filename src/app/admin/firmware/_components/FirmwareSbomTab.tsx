// Path: src/app/admin/firmware/_components/FirmwareSbomTab.tsx
'use client';

import React from 'react';
import { Search, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginatedResult, PlatformFirmwareSBOMItem } from '@/features/platform-admin/types';

interface FirmwareSbomTabProps {
  sbomData?: PaginatedResult<PlatformFirmwareSBOMItem>;
  loading: boolean;
  search: string;
  setSearch: (val: string) => void;
  hasCves?: boolean;
  setHasCves: (val?: boolean) => void;
  page: number;
  setPage: (val: number) => void;
}

export function FirmwareSbomTab({
  sbomData,
  loading,
  search,
  setSearch,
  hasCves,
  setHasCves,
  page,
  setPage,
}: FirmwareSbomTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search package name, version, license..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <select
            value={hasCves === undefined ? '' : hasCves ? 'true' : 'false'}
            onChange={(e) => {
              const val = e.target.value;
              setHasCves(val === '' ? undefined : val === 'true');
              setPage(0);
            }}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] focus:outline-hidden"
          >
            <option value="">All Components</option>
            <option value="true">Vulnerable Only (CVEs &gt; 0)</option>
            <option value="false">Clean Components</option>
          </select>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Showing {sbomData?.items.length ?? 0} of {sbomData?.total ?? 0} packages
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-subtle)] font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Package Component</th>
                <th className="py-3 px-4">Version</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">License</th>
                <th className="py-3 px-4">CVE Impact</th>
                <th className="py-3 px-4">Organization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-[var(--text-muted)]">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-400" />
                    Loading SBOM catalog...
                  </td>
                </tr>
              ) : sbomData?.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-[var(--text-muted)]">
                    No supply chain components match criteria.
                  </td>
                </tr>
              ) : (
                sbomData?.items.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[var(--text-primary)]">
                      {pkg.package_name}
                    </td>

                    <td className="py-3 px-4 font-mono text-[11px] text-[var(--text-muted)]">
                      {pkg.version || 'unknown'}
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
                        {pkg.package_type || 'os-pkg'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-[11px] text-[var(--text-muted)]">
                      {pkg.license || 'Unknown'}
                    </td>

                    <td className="py-3 px-4">
                      {pkg.cve_count > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                          {pkg.cve_count} Vulnerabilities
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-400 font-semibold">0 CVEs</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
                        {pkg.org_id}
                      </span>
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
              disabled={(page + 1) * 25 >= (sbomData?.total ?? 0)}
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
