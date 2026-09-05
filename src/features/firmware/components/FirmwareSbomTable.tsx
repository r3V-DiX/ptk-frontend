'use client';

import React, { useState, useMemo } from 'react';
import {
  Package,
  Download,
  Bug,
  Search,
  FileCode,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Terminal,
  ShieldAlert,
} from 'lucide-react';
import type { FirmwareSBOMPackage } from '../types';
import { firmwareService } from '../services/firmware.service';

interface FirmwareSbomTableProps {
  auditId: string;
  packages: FirmwareSBOMPackage[];
  loading?: boolean;
}

export function FirmwareSbomTable({ auditId, packages, loading }: FirmwareSbomTableProps) {
  const [search, setSearch] = useState('');
  const [selectedEcosystem, setSelectedEcosystem] = useState<string>('all');
  const [vulnOnly, setVulnOnly] = useState<boolean>(false);
  const [expandedPkgId, setExpandedPkgId] = useState<string | null>(null);

  // Extract unique ecosystems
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

  const getEcosystemBadge = (type?: string) => {
    const t = type?.toLowerCase() || 'os-pkg';
    if (t === 'kernel') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
          <Cpu size={11} />
          Linux Kernel
        </span>
      );
    }
    if (t === 'busybox') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
          <Terminal size={11} />
          BusyBox Applet
        </span>
      );
    }
    if (t === 'python') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
          Python (PyPI)
        </span>
      );
    }
    if (t === 'node') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          Node.js (npm)
        </span>
      );
    }
    if (t === 'golang') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
          Go Module
        </span>
      );
    }
    if (t === 'rust') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-orange-500/15 text-orange-400 border border-orange-500/30">
          Rust Crate
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
        <Layers size={11} />
        {type || 'OS Package'}
      </span>
    );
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
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                Software Bill of Materials (SBOM)
              </h3>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {packages.length} Components
              </span>
              {totalVulnerable > 0 && (
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  {totalVulnerable} Vulnerable
                </span>
              )}
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
            Multi-ecosystem manifests (opkg, dpkg, apk, Python, Node.js, Go, Rust, Kernel) and semver CVE correlation
          </p>
        </div>

        {/* Action Buttons & Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-44">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search components..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleDownloadCycloneDX}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-colors shadow-2xs cursor-pointer"
            title="Download CycloneDX 1.5 JSON"
          >
            <Download size={13} strokeWidth={2.2} />
            <span>CycloneDX</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSPDX}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 transition-colors shadow-2xs cursor-pointer"
            title="Download SPDX 2.3 JSON"
          >
            <Download size={13} strokeWidth={2.2} />
            <span>SPDX</span>
          </button>
        </div>
      </div>

      {/* Ecosystem & Vulnerability Filter Bar */}
      <div className="px-5 py-3 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedEcosystem('all')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
              selectedEcosystem === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            All Ecosystems ({packages.length})
          </button>
          {ecosystems.map((eco) => (
            <button
              key={eco}
              type="button"
              onClick={() => setSelectedEcosystem(eco)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
                selectedEcosystem === eco
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
              }`}
            >
              {eco} ({packages.filter((p) => p.package_type === eco).length})
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={vulnOnly}
            onChange={(e) => setVulnOnly(e.target.checked)}
            className="size-3.5 rounded text-rose-500 focus:ring-rose-500"
          />
          <span>Vulnerable Only</span>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[650px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <th className="py-3 px-5">Component Name</th>
              <th className="py-3 px-5">Version</th>
              <th className="py-3 px-5">Ecosystem / Type</th>
              <th className="py-3 px-5">License</th>
              <th className="py-3 px-5 text-right">Vulnerability Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  Extracting multi-ecosystem SBOM package manifests...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  No package manifests match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((pkg) => {
                const isExpanded = expandedPkgId === pkg.id;
                const hasCves = pkg.cve_count > 0;

                return (
                  <React.Fragment key={pkg.id}>
                    <tr
                      onClick={() => hasCves && toggleExpand(pkg.id)}
                      className={`transition-colors ${
                        hasCves ? 'cursor-pointer hover:bg-rose-500/[0.04]' : 'hover:bg-[var(--bg-elevated)]/40'
                      }`}
                    >
                      <td className="py-3 px-5 font-bold text-[var(--text-primary)]">
                        <div className="flex items-center gap-2.5">
                          <FileCode size={15} className="text-indigo-400 shrink-0" />
                          <span className="truncate">{pkg.package_name}</span>
                        </div>
                      </td>

                      <td className="py-3 px-5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {pkg.version || 'unknown'}
                      </td>

                      <td className="py-3 px-5">
                        {getEcosystemBadge(pkg.package_type)}
                      </td>

                      <td className="py-3 px-5 text-[var(--text-secondary)] text-[11px] font-mono truncate max-w-[150px]">
                        {pkg.license || 'Unknown'}
                      </td>

                      <td className="py-3 px-5 text-right">
                        {hasCves ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
                              <Bug size={13} />
                              <span>{pkg.cve_count} CVEs</span>
                            </span>
                            {isExpanded ? <ChevronUp size={14} className="text-[var(--text-muted)]" /> : <ChevronDown size={14} className="text-[var(--text-muted)]" />}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                            <CheckCircle2 size={13} />
                            Clean
                          </span>
                        )}
                      </td>
                    </tr>

                    {/* Expandable CVE Details Drawer */}
                    {isExpanded && hasCves && (
                      <tr className="bg-[var(--bg-elevated)]/40">
                        <td colSpan={5} className="px-5 py-4 border-t border-b border-[var(--border-subtle)]">
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400">
                              <ShieldAlert size={15} />
                              <span>Correlated CVE Advisories for {pkg.package_name} ({pkg.version}):</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {pkg.cve_list.map((cve, idx) => (
                                <div
                                  key={idx}
                                  className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-1.5 shadow-2xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <a
                                      href={`https://nvd.nist.gov/vuln/detail/${cve.cve_id}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline text-xs inline-flex items-center gap-1"
                                      title="View on NIST NVD database"
                                    >
                                      <span>{cve.cve_id}</span>
                                    </a>
                                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                                      cve.severity.toLowerCase() === 'critical'
                                        ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/40'
                                        : 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/40'
                                    }`}>
                                      {cve.severity} (CVSS {cve.cvss})
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed">
                                    {cve.description}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
