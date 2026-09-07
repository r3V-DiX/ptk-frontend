'use client';

import React from 'react';
import {
  Bug,
  ChevronDown,
  ChevronUp,
  Cpu,
  Terminal,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';
import type { FirmwareSBOMPackage } from '../../types';

interface SbomTableRowProps {
  pkg: FirmwareSBOMPackage;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
}

export function getEcosystemBadge(type?: string) {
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
        Node.js (NPM)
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
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
      {type || 'OS Package'}
    </span>
  );
}

export function SbomTableRow({ pkg: p, isExpanded, onToggleExpand }: SbomTableRowProps) {
  const hasVulns = p.cve_count > 0;
  const isCriticalVuln = p.cve_list?.some((c) => (c.cvss || 0) >= 9.0);

  return (
    <>
      <tr
        onClick={() => onToggleExpand(p.id)}
        className={`hover:bg-[var(--bg-elevated)]/40 transition-colors cursor-pointer ${
          isExpanded ? 'bg-[var(--bg-elevated)]/60' : ''
        }`}
      >
        <td className="py-3.5 px-5 font-mono">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="size-5 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <div>
              <span className="font-bold text-[var(--text-primary)] text-xs block">
                {p.package_name}
              </span>
              {p.purl && (
                <span className="text-[10px] text-[var(--text-muted)] font-mono truncate max-w-xs block">
                  {p.purl}
                </span>
              )}
            </div>
          </div>
        </td>

        <td className="py-3.5 px-5 font-mono text-[var(--text-primary)] text-xs">
          {p.version || <span className="text-[var(--text-muted)]">Unversioned</span>}
        </td>

        <td className="py-3.5 px-5">{getEcosystemBadge(p.package_type)}</td>

        <td className="py-3.5 px-5 text-[var(--text-secondary)] font-mono text-[11px]">
          {p.license ? (
            <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
              {p.license}
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">Proprietary / Unknown</span>
          )}
        </td>

        <td className="py-3.5 px-5 text-right">
          {hasVulns ? (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold shadow-xs ${
                isCriticalVuln
                  ? 'bg-rose-500 text-white shadow-rose-500/25'
                  : 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
              }`}
            >
              <Bug size={13} />
              <span>{p.cve_count} Vulnerabilit{p.cve_count > 1 ? 'ies' : 'y'}</span>
            </span>
          ) : (
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Clean
            </span>
          )}
        </td>
      </tr>

      {/* Expanded CVE List */}
      {isExpanded && (
        <tr className="bg-[var(--bg-elevated)]/20">
          <td colSpan={5} className="p-4 sm:p-5 border-b border-[var(--border-subtle)]">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={15} className="text-indigo-400" />
                  <span className="text-xs font-bold text-[var(--text-primary)] font-mono">
                    Security Advisory &amp; CVE Manifest for {p.package_name} {p.version || ''}
                  </span>
                </div>
              </div>

              {!hasVulns || !p.cve_list || p.cve_list.length === 0 ? (
                <div className="text-xs font-mono text-[var(--text-muted)] py-2 text-center">
                  No public CVEs indexed for this package version in the NVD / OSV databases.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {p.cve_list.map((cve, cIdx) => {
                      const isCrit = (cve.cvss || 0) >= 9.0;
                      const isHigh = (cve.cvss || 0) >= 7.0 && (cve.cvss || 0) < 9.0;

                      return (
                        <div
                          key={cIdx}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-indigo-400 text-xs">
                              {cve.cve_id}
                            </span>
                            {cve.cvss !== undefined && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                  isCrit
                                    ? 'bg-rose-500 text-white'
                                    : isHigh
                                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                }`}
                              >
                                CVSS {cve.cvss.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed m-0 line-clamp-2">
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
