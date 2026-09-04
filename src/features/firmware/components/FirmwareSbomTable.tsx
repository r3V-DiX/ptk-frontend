'use client';

import React, { useState } from 'react';
import { Package, Download, Bug, Search, FileCode, CheckCircle2 } from 'lucide-react';
import type { FirmwareSBOMPackage } from '../types';
import { firmwareService } from '../services/firmware.service';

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
    firmwareService.downloadReport(auditId, 'cyclonedx');
  };

  const handleDownloadSPDX = () => {
    firmwareService.downloadReport(auditId, 'spdx');
  };

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* Controls Bar */}
      <div className="p-5 border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <Package size={18} strokeWidth={2.2} />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
              Software Bill of Materials (SBOM)
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
            Package manifests, software licensing, and NVD CVE vulnerability mapping
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-48">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search package..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleDownloadCycloneDX}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-colors shadow-2xs cursor-pointer"
            title="Download CycloneDX 1.5 JSON"
          >
            <Download size={13} strokeWidth={2.2} />
            <span>CycloneDX</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSPDX}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 transition-colors shadow-2xs cursor-pointer"
            title="Download SPDX 2.3 JSON"
          >
            <Download size={13} strokeWidth={2.2} />
            <span>SPDX</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[620px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <th className="py-3.5 px-5">Component Name</th>
              <th className="py-3.5 px-5">Version</th>
              <th className="py-3.5 px-5">Type</th>
              <th className="py-3.5 px-5">License</th>
              <th className="py-3.5 px-5 text-right">Vulnerabilities</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  Extracting SBOM package manifests...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  No package manifests found in rootfs.
                </td>
              </tr>
            ) : (
              filtered.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                  <td className="py-3 px-5 font-bold text-[var(--text-primary)]">
                    <div className="flex items-center gap-2.5">
                      <FileCode size={15} className="text-indigo-400 shrink-0" />
                      <span>{pkg.package_name}</span>
                    </div>
                  </td>

                  <td className="py-3 px-5 font-mono text-[11px] text-[var(--text-secondary)]">
                    {pkg.version || 'unknown'}
                  </td>

                  <td className="py-3 px-5">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]">
                      {pkg.package_type || 'os-pkg'}
                    </span>
                  </td>

                  <td className="py-3 px-5 text-[var(--text-secondary)] text-[11px] font-mono">
                    {pkg.license || 'Unknown'}
                  </td>

                  <td className="py-3 px-5 text-right">
                    {pkg.cve_count > 0 ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
                        <Bug size={13} />
                        <span>{pkg.cve_count} CVEs Detected</span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                        <CheckCircle2 size={13} />
                        Clean
                      </span>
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

