'use client';

import React, { useState } from 'react';
import {
  Bug,
  ChevronDown,
  ChevronUp,
  Cpu,
  Terminal,
  ShieldAlert,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  Copy,
  Check,
  Database,
  Layers,
  FileText,
  AlertTriangle,
  PackageCheck,
} from 'lucide-react';
import type { FirmwareSBOMPackage } from '../../types';

interface SbomTableRowProps {
  pkg: FirmwareSBOMPackage;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
}

export function getEcosystemBadge(type?: string) {
  const t = type?.toLowerCase() || 'os-pkg';
  if (t === 'kernel' || t === 'linux-kernel') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
        <Cpu size={12} />
        Linux Kernel
      </span>
    );
  }
  if (t === 'busybox') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <Terminal size={12} />
        BusyBox Applet
      </span>
    );
  }
  if (t === 'python' || t === 'pypi') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
        Python (PyPI)
      </span>
    );
  }
  if (t === 'node' || t === 'npm') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        Node.js (NPM)
      </span>
    );
  }
  if (t === 'golang' || t === 'go') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
        Go Module
      </span>
    );
  }
  if (t === 'opkg' || t === 'openwrt') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
        OpenWrt (opkg)
      </span>
    );
  }
  if (t === 'dpkg' || t === 'deb' || t === 'debian') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        Debian (dpkg)
      </span>
    );
  }
  if (t === 'apk' || t === 'alpine') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-teal-500/15 text-teal-400 border border-teal-500/30">
        Alpine (apk)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
      {type || 'OS Package'}
    </span>
  );
}

export function SbomTableRow({ pkg: p, isExpanded, onToggleExpand }: SbomTableRowProps) {
  const [copiedPurl, setCopiedPurl] = useState(false);
  const hasVulns = p.cve_count > 0;
  const isCriticalVuln = p.cve_list?.some((c) => (c.cvss || 0) >= 9.0);

  const handleCopyPurl = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (p.purl) {
      navigator.clipboard.writeText(p.purl);
      setCopiedPurl(true);
      setTimeout(() => setCopiedPurl(false), 2000);
    }
  };

  const nvdSearchUrl = `https://nvd.nist.gov/vuln/search/results?form_type=Basic&results_type=overview&query=${encodeURIComponent(
    p.package_name
  )}`;
  const osvSearchUrl = `https://osv.dev/list?q=${encodeURIComponent(p.package_name)}`;

  return (
    <>
      <tr
        onClick={() => onToggleExpand(p.id)}
        className={`hover:bg-[var(--bg-elevated)]/50 transition-colors cursor-pointer select-none ${
          isExpanded ? 'bg-[var(--bg-elevated)]/70 font-medium' : ''
        }`}
      >
        <td className="py-3.5 px-5 font-mono">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className={`size-6 rounded-lg flex items-center justify-center transition-all ${
                isExpanded
                  ? 'bg-indigo-500 text-white shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
              title={isExpanded ? 'Collapse row' : 'Expand row details'}
            >
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[var(--text-primary)] text-xs truncate">
                  {p.package_name}
                </span>
                {hasVulns && (
                  <span className="size-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                )}
              </div>
              {p.purl && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] text-[var(--text-muted)] font-mono truncate max-w-xs block">
                    {p.purl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPurl}
                    className="text-[var(--text-muted)] hover:text-indigo-400 p-0.5 rounded transition-colors shrink-0"
                    title="Copy Package URL (PURL)"
                  >
                    {copiedPurl ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </td>

        <td className="py-3.5 px-5 font-mono text-xs">
          {p.version ? (
            <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold">
              {p.version}
            </span>
          ) : (
            <span className="text-[var(--text-muted)] italic text-[11px]">Unversioned</span>
          )}
        </td>

        <td className="py-3.5 px-5">{getEcosystemBadge(p.package_type)}</td>

        <td className="py-3.5 px-5 text-[var(--text-secondary)] font-mono text-[11px]">
          {p.license ? (
            <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] font-medium">
              {p.license}
            </span>
          ) : (
            <span className="text-[var(--text-muted)] text-[11px]">Proprietary / Unknown</span>
          )}
        </td>

        <td className="py-3.5 px-5 text-right">
          {hasVulns ? (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold shadow-xs ${
                isCriticalVuln
                  ? 'bg-rose-500 text-white shadow-rose-500/25'
                  : 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
              }`}
            >
              <Bug size={13} />
              <span>
                {p.cve_count} Vulnerabilit{p.cve_count > 1 ? 'ies' : 'y'}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
              <CheckCircle2 size={12} />
              Verified Clean
            </span>
          )}
        </td>
      </tr>

      {/* Expanded Details Row */}
      {isExpanded && (
        <tr className="bg-[var(--bg-elevated)]/25">
          <td colSpan={5} className="p-4 sm:p-6 border-b border-[var(--border-default)]">
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4 shadow-sm">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`size-8 rounded-xl flex items-center justify-center shrink-0 ${
                      hasVulns
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {hasVulns ? (
                      <ShieldAlert size={18} strokeWidth={2.2} />
                    ) : (
                      <ShieldCheck size={18} strokeWidth={2.2} />
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono m-0 flex items-center gap-2">
                      <span>{p.package_name}</span>
                      {p.version && <span className="text-[var(--text-muted)] font-normal">v{p.version}</span>}
                    </h4>
                    <p className="text-[11px] text-[var(--text-muted)] m-0">
                      {hasVulns
                        ? `Identified ${p.cve_count} security advisory match${p.cve_count > 1 ? 'es' : ''} in vulnerability databases`
                        : 'Component verified against NVD, OSV.dev, and embedded advisory catalogs — 0 known vulnerabilities'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={nvdSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  >
                    <span>Search NVD</span>
                    <ExternalLink size={12} className="text-indigo-400" />
                  </a>
                  <a
                    href={osvSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  >
                    <span>OSV.dev</span>
                    <ExternalLink size={12} className="text-indigo-400" />
                  </a>
                </div>
              </div>

              {/* Body Content */}
              {!hasVulns || !p.cve_list || p.cve_list.length === 0 ? (
                /* Rich Clean State Card */
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Provenance Box */}
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <Layers size={14} className="text-indigo-400" />
                        <span>Package Provenance</span>
                      </div>
                      <div className="space-y-1 text-[11px] font-mono">
                        <div className="flex justify-between text-[var(--text-muted)]">
                          <span>Ecosystem:</span>
                          <span className="text-[var(--text-primary)] font-semibold capitalize">
                            {p.package_type || 'OS Package'}
                          </span>
                        </div>
                        <div className="flex justify-between text-[var(--text-muted)]">
                          <span>Package Name:</span>
                          <span className="text-[var(--text-primary)] font-semibold truncate max-w-[150px]">
                            {p.package_name}
                          </span>
                        </div>
                        <div className="flex justify-between text-[var(--text-muted)]">
                          <span>Installed Version:</span>
                          <span className="text-[var(--text-primary)] font-semibold">
                            {p.version || 'Unversioned'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Audit Verification Box */}
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                        <PackageCheck size={14} />
                        <span>Vulnerability Audit</span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed m-0">
                        Evaluated against NIST NVD, Google OSV.dev, and Curated Firmware Advisory catalog for known exploit chains.
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-500 pt-0.5">
                        <CheckCircle2 size={12} />
                        <span>0 Matching CVEs (Clean Baseline)</span>
                      </div>
                    </div>

                    {/* License & Supply Chain Box */}
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <FileText size={14} className="text-indigo-400" />
                        <span>License Assessment</span>
                      </div>
                      <div className="space-y-1 text-[11px] font-mono">
                        <div className="flex justify-between text-[var(--text-muted)]">
                          <span>Declared License:</span>
                          <span className="text-[var(--text-primary)] font-semibold truncate max-w-[140px]">
                            {p.license || 'Proprietary / Unknown'}
                          </span>
                        </div>
                        <div className="flex justify-between text-[var(--text-muted)]">
                          <span>Export Spec:</span>
                          <span className="text-[var(--text-primary)]">CycloneDX 1.5 / SPDX 2.3</span>
                        </div>
                        <div className="flex justify-between text-[var(--text-muted)]">
                          <span>Risk Assessment:</span>
                          <span className="text-emerald-400 font-semibold">Standard Pass</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {p.purl && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs font-mono">
                      <div className="flex items-center gap-2 min-w-0">
                        <Database size={13} className="text-[var(--text-muted)] shrink-0" />
                        <span className="text-[var(--text-muted)] shrink-0">PURL:</span>
                        <span className="text-[var(--text-primary)] truncate">{p.purl}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPurl}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shrink-0 cursor-pointer"
                      >
                        {copiedPurl ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                        <span>{copiedPurl ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Vulnerabilities List */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
                    <span className="flex items-center gap-1.5 font-bold text-rose-400">
                      <AlertTriangle size={13} />
                      Active Vulnerability Matches ({p.cve_list.length})
                    </span>
                    <span>Sorted by CVSS Severity</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {p.cve_list.map((cve, cIdx) => {
                      const cvssVal = cve.cvss || 0;
                      const isCrit = cvssVal >= 9.0;
                      const isHigh = cvssVal >= 7.0 && cvssVal < 9.0;
                      const isMed = cvssVal >= 4.0 && cvssVal < 7.0;

                      const cveNvdUrl = `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve.cve_id)}`;

                      return (
                        <div
                          key={cIdx}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs space-y-2.5 hover:border-[var(--border-default)] transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <a
                              href={cveNvdUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 text-xs"
                            >
                              <span>{cve.cve_id}</span>
                              <ExternalLink size={11} />
                            </a>
                            <div className="flex items-center gap-1.5">
                              {cve.severity && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                                  {cve.severity}
                                </span>
                              )}
                              {cve.cvss !== undefined && (
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                    isCrit
                                      ? 'bg-rose-500 text-white'
                                      : isHigh
                                      ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                      : isMed
                                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                      : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                  }`}
                                >
                                  CVSS {cve.cvss.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed m-0">
                            {cve.description || 'Vulnerability identified in this software component version.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

