'use client';

import React, { useState } from 'react';
import { Package, DownloadSimple, Bug, MagnifyingGlass, FileCode } from '@phosphor-icons/react';
import type { FirmwareSBOMPackage } from '../types';

interface FirmwareSbomTableProps {
  auditId: string;
  packages: FirmwareSBOMPackage[];
  loading?: boolean;
}

export function FirmwareSbomTable({ auditId, packages, loading }: FirmwareSbomTableProps) {
  const [search, setSearch] = useState('');

  const filtered = packages.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.package_name.toLowerCase().includes(q) ||
      (p.version && p.version.toLowerCase().includes(q)) ||
      (p.license && p.license.toLowerCase().includes(q)) ||
      (p.package_type && p.package_type.toLowerCase().includes(q))
    );
  });

  const handleDownloadCycloneDX = () => {
    window.open(`/api/v2/firmware/audits/${auditId}/report/cyclonedx`, '_blank');
  };

  const handleDownloadSPDX = () => {
    window.open(`/api/v2/firmware/audits/${auditId}/report/spdx`, '_blank');
  };

  return (
    <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-hidden">
      {/* Controls Bar */}
      <div className="p-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Package size={18} className="text-purple-400" weight="duotone" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Software Bill of Materials (SBOM)</h3>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Component inventory, software licenses, and NVD CVE vulnerability correlations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-44">
            <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input
              type="text"
              placeholder="Search package..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none"
            />
          </div>

          <button
            onClick={handleDownloadCycloneDX}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-purple-400 hover:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg transition-colors"
            title="Download CycloneDX 1.5 JSON"
          >
            <DownloadSimple size={14} />
            <span>CycloneDX</span>
          </button>

          <button
            onClick={handleDownloadSPDX}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg transition-colors"
            title="Download SPDX 2.3 JSON"
          >
            <DownloadSimple size={14} />
            <span>SPDX</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-base)]/50 text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              <th className="py-3 px-4">Component Name</th>
              <th className="py-3 px-4">Version</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">License</th>
              <th className="py-3 px-4 text-right">Vulnerabilities</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[var(--text-tertiary)]">
                  Extracting SBOM package manifests...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[var(--text-tertiary)]">
                  No package manifests found in rootfs.
                </td>
              </tr>
            ) : (
              filtered.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                  <td className="py-2.5 px-4 font-medium text-[var(--text-primary)]">
                    <div className="flex items-center gap-2">
                      <FileCode size={16} className="text-purple-400 shrink-0" />
                      <span>{pkg.package_name}</span>
                    </div>
                  </td>

                  <td className="py-2.5 px-4 font-mono text-[11px] text-[var(--text-secondary)]">
                    {pkg.version || 'unknown'}
                  </td>

                  <td className="py-2.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-base)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                      {pkg.package_type || 'os-pkg'}
                    </span>
                  </td>

                  <td className="py-2.5 px-4 text-[var(--text-secondary)] text-[11px]">
                    {pkg.license || 'Unknown'}
                  </td>

                  <td className="py-2.5 px-4 text-right">
                    {pkg.cve_count > 0 ? (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        <Bug size={12} weight="fill" />
                        <span>{pkg.cve_count} CVEs Detected</span>
                      </div>
                    ) : (
                      <span className="text-[var(--text-tertiary)] text-[11px]">Clean</span>
                    )}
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
