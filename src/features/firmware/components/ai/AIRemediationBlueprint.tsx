'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  Check,
  Copy,
  Layers,
  Sparkles,
  ArrowRight,
  Package,
} from 'lucide-react';
import type { RemediationBlueprint } from '../../types';
import { ConfigPatchItem } from './ConfigPatchItem';

interface AIRemediationBlueprintProps {
  remediationBlueprint: RemediationBlueprint;
}

export function AIRemediationBlueprint({ remediationBlueprint }: AIRemediationBlueprintProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const hasCompilerFlags = Boolean(remediationBlueprint.compiler_hardening_flags?.length);
  const hasConfigPatches = Boolean(remediationBlueprint.config_patches?.length);
  const hasCveFixes = Boolean(remediationBlueprint.prioritized_cve_fixes?.length);
  const hasArchitectural = Boolean(remediationBlueprint.architectural_guidance);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <ShieldCheck size={18} className="text-emerald-500" />
          <span>Remediation Blueprint &amp; Toolchain Hardening</span>
        </h3>
        <p className="text-xs text-[var(--text-secondary)] m-0">
          Executable GCC compiler hardening flags, configuration diffs, and prioritized package upgrades to eliminate exploit paths.
        </p>
      </div>

      <div className="space-y-6">
        {/* 1. Compiler Hardening Flags Box */}
        {hasCompilerFlags && (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.03] p-5 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Cpu size={16} className="text-indigo-400" />
                <span className="text-xs font-bold font-mono uppercase tracking-wider text-[var(--text-primary)]">
                  Recommended GCC / Clang Toolchain Hardening Flags
                </span>
              </div>

              <button
                type="button"
                onClick={(e) =>
                  handleCopy(
                    remediationBlueprint.compiler_hardening_flags.join(' '),
                    'compiler-flags',
                    e
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer self-start sm:self-auto shadow-2xs"
              >
                {copiedKey === 'compiler-flags' ? (
                  <>
                    <Check size={13} className="text-emerald-500" />
                    <span className="text-emerald-500 font-bold">Copied All Flags</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy All Flags</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {remediationBlueprint.compiler_hardening_flags.map((flag: string) => (
                <button
                  key={flag}
                  type="button"
                  onClick={() => handleCopy(flag, flag)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-indigo-500/30 text-indigo-400 font-mono text-xs font-semibold cursor-pointer hover:bg-indigo-500/10 hover:border-indigo-500/50 transition-all text-left"
                  title="Click to copy single flag"
                >
                  {copiedKey === flag ? (
                    <span className="text-emerald-400 font-bold">Copied!</span>
                  ) : (
                    flag
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 2. Firmware Configuration Patches */}
        {hasConfigPatches && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
                <Sparkles size={14} className="text-amber-400" />
                <span>Firmware Configuration Patches</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  {remediationBlueprint.config_patches.length} Files
                </span>
              </span>
            </div>

            <div className="space-y-3">
              {remediationBlueprint.config_patches.map((patch, idx) => (
                <ConfigPatchItem key={`${patch.file_path}-${idx}`} patch={patch} index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* 3. Prioritized CVE Fixes */}
        {hasCveFixes && (
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
              <Package size={14} className="text-indigo-400" />
              <span>Prioritized Supply Chain &amp; Package Upgrades</span>
            </span>

            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] font-mono text-[11px]">
                      <th className="px-4 py-3 font-semibold">Package</th>
                      <th className="px-4 py-3 font-semibold">CVE ID</th>
                      <th className="px-4 py-3 font-semibold">Version Upgrade</th>
                      <th className="px-4 py-3 font-semibold">Urgency</th>
                      <th className="px-4 py-3 font-semibold">Remediation Rationale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
                    {remediationBlueprint.prioritized_cve_fixes.map((cveFix, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-[var(--text-primary)]">
                          {cveFix.package_name}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-rose-500 dark:text-rose-400">
                          {cveFix.cve_id}
                        </td>
                        <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-rose-500 dark:text-rose-400 font-semibold">{cveFix.current_version}</span>
                            <ArrowRight size={12} className="text-[var(--text-muted)]" />
                            <span className="text-emerald-500 dark:text-emerald-400 font-bold">{cveFix.fixed_version}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20">
                            {cveFix.urgency}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)] leading-relaxed">
                          {cveFix.rationale}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. Strategic Architectural Guidance */}
        {hasArchitectural && (
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-2.5 shadow-xs">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
              <Layers size={15} className="text-indigo-400" />
              <span>Strategic Architectural Recommendations:</span>
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0 whitespace-pre-wrap font-sans">
              {remediationBlueprint.architectural_guidance}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
