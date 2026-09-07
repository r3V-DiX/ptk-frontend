'use client';

import React, { useState, useMemo } from 'react';
import {
  Package,
  Download,
  Search,
  FileCode,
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
  const [vulnOnly, setVulnOnly] = useState<boolean>(false);
  const [expandedPkgId, setExpandedPkgId] = useState<string | null>(null);

  const ecosystems = useMemo(() => {
    const set = new Set<string>();
    packages.forEach((p) => {
      if (p.package_type) set.add(p.package_type);
    });
    return Array.from(set);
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
      const matchesVuln = !vulnOnly || p.cve_count > 0;

      return matchesSearch && matchesEco && matchesVuln;
    });
  }, [packages, search, selectedEcosystem, vulnOnly]);

  const totalVulnerable = useMemo(() => {
    return packages.filter((p) => p.cve_count > 0).length;
  }, [packages]);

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
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden space-y-0">
      {/* Controls Header */}
      <div className="p-5 border-b border-[var(--border-default)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <Package size={18} strokeWidth={2.2} />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
              Software Bill of Materials (SBOM) &amp; CVE Manifest
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
            Automated dependency inventory generated via syft/trivy with CycloneDX &amp; SPDX exports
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
      <div className="p-4 bg-[var(--bg-elevated)]/30 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Ecosystem Filter */}
          <select
            value={selectedEcosystem}
            onChange={(e) => setSelectedEcosystem(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-colors"
          >
            <option value="all">All Ecosystems ({packages.length})</option>
            {ecosystems.map((eco) => (
              <option key={eco} value={eco}>
                {eco.toUpperCase()}
              </option>
            ))}
          </select>

          {/* Vulnerable Only Toggle */}
          <button
            type="button"
            onClick={() => setVulnOnly(!vulnOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold rounded-xl transition-all cursor-pointer ${
              vulnOnly
                ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/25'
                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>Vulnerable Only ({totalVulnerable})</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            placeholder="Search package, version, license..."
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
              <th className="py-3.5 px-5">Type</th>
              <th className="py-3.5 px-5">License</th>
              <th className="py-3.5 px-5 text-right">CVE Count</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  Loading SBOM package index...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  No packages matched the active filter.
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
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
    </div>
  );
}

export default FirmwareSbomTable;
