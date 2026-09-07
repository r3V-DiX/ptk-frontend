'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  Check,
  Copy,
  FileCode2,
  Layers,
} from 'lucide-react';
import type { RemediationBlueprint } from '../../types';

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

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <ShieldCheck size={18} className="text-emerald-400" />
          <span>Remediation Blueprint & Toolchain Hardening</span>
        </h3>
        <p className="text-xs text-[var(--text-muted)] m-0">
          Executable GCC compiler hardening flags, configuration diffs, and package patches to eliminate root exploits.
        </p>
      </div>

      <div className="space-y-4">
        {/* 1. Compiler Hardening Flags Box */}
        {remediationBlueprint.compiler_hardening_flags?.length > 0 && (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.02] p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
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
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
              >
                {copiedKey === 'compiler-flags' ? (
                  <>
                    <Check size={13} className="text-emerald-400" />
                    <span className="text-emerald-400">Copied Flags</span>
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
                <span
                  key={flag}
                  onClick={() => handleCopy(flag, flag)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-indigo-500/30 text-indigo-400 font-mono text-xs font-semibold cursor-pointer hover:bg-indigo-500/10 transition-colors"
                  title="Click to copy single flag"
                >
                  {flag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 2. Configuration Patches */}
        {remediationBlueprint.config_patches?.length > 0 && (
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Firmware Configuration Patches:
            </span>

            <div className="space-y-3">
              {remediationBlueprint.config_patches.map((patch, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs"
                >
                  <div className="px-4 py-2.5 bg-[var(--bg-elevated)]/60 border-b border-[var(--border-default)] flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <FileCode2 size={14} className="text-indigo-400" />
                      <span className="font-bold text-[var(--text-primary)]">{patch.file_path}</span>
                    </div>
                    <span className="text-[var(--text-muted)] text-[11px]">{patch.description}</span>
                  </div>

                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                    {patch.current_content && (
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-rose-400">Current (Insecure):</span>
                        <pre className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20 text-rose-300 overflow-x-auto m-0">
                          <code>{patch.current_content}</code>
                        </pre>
                      </div>
                    )}

                    {patch.recommended_content && (
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-emerald-400">Hardened Fix:</span>
                        <pre className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-emerald-300 overflow-x-auto m-0">
                          <code>{patch.recommended_content}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Prioritized CVE Fixes */}
        {remediationBlueprint.prioritized_cve_fixes?.length > 0 && (
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Prioritized Supply Chain & Package Upgrades:
            </span>

            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[var(--text-muted)] font-mono text-[11px]">
                      <th className="px-4 py-3 font-semibold">Package</th>
                      <th className="px-4 py-3 font-semibold">CVE ID</th>
                      <th className="px-4 py-3 font-semibold">Current → Target</th>
                      <th className="px-4 py-3 font-semibold">Urgency</th>
                      <th className="px-4 py-3 font-semibold">Rationale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
                    {remediationBlueprint.prioritized_cve_fixes.map((cveFix, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-elevated)]/30 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-[var(--text-primary)]">
                          {cveFix.package_name}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-rose-400">
                          {cveFix.cve_id}
                        </td>
                        <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                          <span className="text-rose-400">{cveFix.current_version}</span>
                          <span className="mx-1.5 text-[var(--text-muted)]">→</span>
                          <span className="text-emerald-400 font-bold">{cveFix.fixed_version}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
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

        {/* 4. Architectural Guidance */}
        {remediationBlueprint.architectural_guidance && (
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
              <Layers size={15} className="text-indigo-400" />
              <span>Strategic Architectural Recommendations:</span>
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0 whitespace-pre-wrap">
              {remediationBlueprint.architectural_guidance}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
