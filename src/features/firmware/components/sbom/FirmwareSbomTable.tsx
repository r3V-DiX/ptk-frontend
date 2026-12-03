'use client';

import React, { useState, useMemo } from 'react';
import { Skeleton } from '@/lib/ui/Skeleton';
import {
  Package,
  Download,
  Search,
  FileCode,
  ShieldCheck,
  ShieldAlert,
  Layers,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import type { FirmwareSBOMPackage } from '../../types';
import { firmwareService } from '../../services/firmware.service';
import { SbomTableRow } from './SbomTableRow';

export interface FirmwareSbomTableProps {
  auditId: string;
  packages: FirmwareSBOMPackage[];
  loading?: boolean;
}

export function FirmwareSbomTable({ auditId, packages, loading }: FirmwareSbomTableProps) {
  const [search, setSearch] = useState('');
  const [selectedEcosystem, setSelectedEcosystem] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'vulnerable' | 'clean'>('all');
  const [expandedPkgId, setExpandedPkgId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  const ecosystems = useMemo(() => {
    const set = new Set<string>();
    packages.forEach((p) => {
      if (p.package_type) set.add(p.package_type);
    });
    return Array.from(set);
  }, [packages]);

  const totalVulnerable = useMemo(() => {
    return packages.filter((p) => p.cve_count > 0).length;
  }, [packages]);

  const totalClean = useMemo(() => {
    return packages.filter((p) => p.cve_count === 0).length;
  }, [packages]);

  const totalCveCount = useMemo(() => {
    return packages.reduce((acc, p) => acc + (p.cve_count || 0), 0);
  }, [packages]);

  const filtered = useMemo(() => {
    return packages.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        p.package_name.toLowerCase().includes(q) ||
        (p.version && p.version.toLowerCase().includes(q)) ||
        (p.license && p.license.toLowerCase().includes(q)) ||
        (p.package_type && p.package_type.toLowerCase().includes(q)) ||
        (p.cve_list && p.cve_list.some((c) => c.cve_id.toLowerCase().includes(q)));

      const matchesEco = selectedEcosystem === 'all' || p.package_type === selectedEcosystem;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'vulnerable' && p.cve_count > 0) ||
        (statusFilter === 'clean' && p.cve_count === 0);

      return matchesSearch && matchesEco && matchesStatus;
    });
  }, [packages, search, selectedEcosystem, statusFilter]);

  // Reset pagination on filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedEcosystem, statusFilter, pageSize]);

  const totalPages = pageSize === -1 ? 1 : Math.ceil(filtered.length / pageSize) || 1;
  const paginatedPackages = useMemo(() => {
    if (pageSize === -1) return filtered;
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleDownloadCycloneDX = () => {
    firmwareService.downloadReport(auditId, 'cyclonedx');
  };

  const handleDownloadSPDX = () => {
    firmwareService.downloadReport(auditId, 'spdx');
  };

  const toggleExpand = (id: string) => {
    setExpandedPkgId(expandedPkgId === id ? null : id);
  };

  return (
    <div className="space-y-4">
      {/* Interactive Metric KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Components */}
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'border-indigo-500 bg-indigo-500/10 shadow-sm ring-1 ring-indigo-500/30'
              : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]/60'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[var(--text-muted)] font-semibold">
              Total Components
            </span>
            <div className="size-7 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Package size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[var(--text-primary)] font-mono">
              {packages.length}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">packages</span>
          </div>
        </button>

        {/* Vulnerable Packages */}
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'vulnerable' ? 'all' : 'vulnerable')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'vulnerable'
              ? 'border-rose-500 bg-rose-500/10 shadow-sm ring-1 ring-rose-500/30'
              : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]/60'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[var(--text-muted)] font-semibold">
              Vulnerable Packages
            </span>
            <div
              className={`size-7 rounded-lg flex items-center justify-center ${
                totalVulnerable > 0
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-emerald-500/15 text-emerald-400'
              }`}
            >
              {totalVulnerable > 0 ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-black font-mono ${
                totalVulnerable > 0 ? 'text-rose-500' : 'text-emerald-500'
              }`}
            >
              {totalVulnerable}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">
              ({totalCveCount} total CVEs)
            </span>
          </div>
        </button>

        {/* Clean Packages */}
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'clean' ? 'all' : 'clean')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'clean'
              ? 'border-emerald-500 bg-emerald-500/10 shadow-sm ring-1 ring-emerald-500/30'
              : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]/60'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[var(--text-muted)] font-semibold">
              Clean Components
            </span>
            <div className="size-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ShieldCheck size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-500 font-mono">
              {totalClean}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">
              {packages.length > 0
                ? `${Math.round((totalClean / packages.length) * 100)}% verified`
                : '100%'}
            </span>
          </div>
        </button>

        {/* Ecosystems Detected */}
        <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[var(--text-muted)] font-semibold">
              Ecosystems
            </span>
            <div className="size-7 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center">
              <Layers size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[var(--text-primary)] font-mono">
              {ecosystems.length}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">
              distinct package formats
            </span>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {/* Controls Header */}
        <div className="p-5 border-b border-[var(--border-default)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                <Package size={18} strokeWidth={2.2} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                Software Bill of Materials (SBOM) &amp; Vulnerability Manifest
              </h3>
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
              Deterministic package provenance indexed from rootfs &amp; matched against NVD / OSV databases
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadCycloneDX}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              title="Download CycloneDX 1.5 JSON"
            >
              <Download size={13} className="text-indigo-400" />
              <span>CycloneDX</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSPDX}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              title="Download SPDX 2.3 Tag-Value"
            >
              <FileCode size={13} className="text-indigo-400" />
              <span>SPDX</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-4 bg-[var(--bg-elevated)]/30 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter Buttons */}
            <div className="inline-flex rounded-xl bg-[var(--bg-card)] p-0.5 border border-[var(--border-default)]">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-indigo-500 text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All ({packages.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('vulnerable')}
                className={`px-3 py-1 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'vulnerable'
                    ? 'bg-rose-500 text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Vulnerable ({totalVulnerable})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('clean')}
                className={`px-3 py-1 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'clean'
                    ? 'bg-emerald-500 text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Clean ({totalClean})
              </button>
            </div>

            {/* Ecosystem Filter */}
            {ecosystems.length > 0 && (
              <div className="relative">
                <select
                  value={selectedEcosystem}
                  onChange={(e) => setSelectedEcosystem(e.target.value)}
                  aria-label="Filter by package ecosystem"
                  className="px-3 py-1.5 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option value="all">All Ecosystems</option>
                  {ecosystems.map((eco) => (
                    <option key={eco} value={eco}>
                      {eco.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="relative w-full md:w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              placeholder="Search component, version, CVE..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* Packages Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[700px]">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <th className="py-3.5 px-5">Component &amp; PURL</th>
                <th className="py-3.5 px-5">Version</th>
                <th className="py-3.5 px-5">Ecosystem</th>
                <th className="py-3.5 px-5">License</th>
                <th className="py-3.5 px-5 text-right">Security Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} aria-hidden="true">
                    <td className="py-3.5 px-5"><Skeleton width={150} height={14} /></td>
                    <td className="py-3.5 px-5"><Skeleton width={64} height={14} /></td>
                    <td className="py-3.5 px-5"><Skeleton width={72} height={20} radius={999} /></td>
                    <td className="py-3.5 px-5"><Skeleton width={84} height={14} /></td>
                    <td className="py-3.5 px-5"><div className="flex justify-end"><Skeleton width={88} height={20} radius={999} /></div></td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-[var(--text-muted)] font-mono">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Filter size={24} className="text-[var(--text-muted)]/50" />
                      <span>No components matched the active search or filter criteria.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedPackages.map((p) => (
                  <SbomTableRow
                    key={p.id}
                    pkg={p}
                    isExpanded={expandedPkgId === p.id}
                    onToggleExpand={toggleExpand}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {filtered.length > 0 && (
          <div className="p-4 bg-[var(--bg-card)] border-t border-[var(--border-default)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
            <div className="text-[var(--text-muted)]">
              Showing{' '}
              <span className="font-bold text-[var(--text-primary)]">
                {pageSize === -1 ? 1 : (currentPage - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="font-bold text-[var(--text-primary)]">
                {pageSize === -1
                  ? filtered.length
                  : Math.min(currentPage * pageSize, filtered.length)}
              </span>{' '}
              of <span className="font-bold text-[var(--text-primary)]">{filtered.length}</span>{' '}
              components
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-muted)] text-[11px]">Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  aria-label="Rows per page"
                  className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-mono focus:outline-none"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={-1}>All</option>
                </select>
              </div>

              {pageSize !== -1 && totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="size-7 rounded-lg flex items-center justify-center bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
                    title="Previous page"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2 text-xs font-bold text-[var(--text-primary)]">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="size-7 rounded-lg flex items-center justify-center bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
                    title="Next page"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FirmwareSbomTable;
