'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Cpu,
  Layers,
  Flame,
  ArrowRight,
  Copy,
  Check,
  FileCode2,
  Terminal,
  ExternalLink,
  MessageSquareCode,
  Zap,
  Radio,
  Lock,
  PackageCheck,
  Code2,
  AlertTriangle,
} from 'lucide-react';
import type { FirmwareAIInsight, CompoundAttackChain, ThreatVector } from '../types';

interface FirmwareAIInsightsViewProps {
  insights: FirmwareAIInsight | null;
  loading?: boolean;
  regenerating?: boolean;
  onRegenerate?: () => void;
  onOpenCopilot?: (initialPrompt?: string) => void;
}

export function FirmwareAIInsightsView({
  insights,
  loading,
  regenerating,
  onRegenerate,
  onOpenCopilot,
}: FirmwareAIInsightsViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (loading) {
    return (
      <div className="p-16 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col items-center justify-center gap-4 text-center">
        <div className="relative">
          <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Sparkles size={24} className="animate-pulse" />
          </div>
          <div className="absolute -inset-1 rounded-2xl border border-indigo-500/30 animate-ping pointer-events-none" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
            Synthesizing AI Security Posture & Attack Chains...
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 font-mono">
            Querying Claude Bedrock intelligence models with extracted firmware telemetry & checksec metrics.
          </p>
        </div>
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs text-center space-y-4">
        <div className="size-12 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <Sparkles size={24} />
        </div>
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
            AI Threat Intelligence Not Yet Generated
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-md mx-auto">
            Synthesize compound attack chains, threat vectors, and compiler hardening blueprints using Claude Bedrock.
          </p>
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={regenerating}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={regenerating ? 'animate-spin' : ''} />
          <span>{regenerating ? 'Synthesizing...' : 'Generate AI Security Insights'}</span>
        </button>
      </div>
    );
  }

  const {
    executive_summary,
    overall_risk_verdict,
    attack_chains = [],
    threat_vectors = [],
    remediation_blueprint,
    model_used,
    tokens_used,
  } = insights;

  const isCriticalRisk =
    overall_risk_verdict?.toLowerCase().includes('critical') ||
    overall_risk_verdict?.toLowerCase().includes('compromise');
  const isHighRisk = overall_risk_verdict?.toLowerCase().includes('high');

  return (
    <div className="space-y-6">
      {/* ── Executive Briefing Hero Card ───────────────────────────────────── */}
      <div
        className={`rounded-2xl border p-6 sm:p-7 relative overflow-hidden transition-all shadow-sm ${
          isCriticalRisk
            ? 'border-rose-500/30 bg-gradient-to-br from-rose-500/[0.04] via-[var(--bg-card)] to-[var(--bg-card)]'
            : isHighRisk
            ? 'border-amber-500/30 bg-gradient-to-br from-amber-500/[0.04] via-[var(--bg-card)] to-[var(--bg-card)]'
            : 'border-indigo-500/30 bg-gradient-to-br from-indigo-500/[0.04] via-[var(--bg-card)] to-[var(--bg-card)]'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[var(--border-default)]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                <Sparkles size={12} className="text-indigo-400" />
                <span>{model_used || 'Claude Bedrock Intelligence'}</span>
              </span>

              {insights.cached ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  <Zap size={12} className="text-cyan-400" />
                  <span>Cached Intelligence • 0 Tokens</span>
                </span>
              ) : tokens_used > 0 ? (
                <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-1 rounded-lg border border-[var(--border-subtle)]">
                  {tokens_used.toLocaleString()} tokens
                </span>
              ) : null}

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wide uppercase shadow-xs ${
                  isCriticalRisk
                    ? 'bg-rose-500 text-white shadow-rose-500/25'
                    : isHighRisk
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                <span className="size-1.5 rounded-full bg-white animate-pulse" />
                {overall_risk_verdict || 'Security Posture Evaluated'}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <span>Executive Security Posture Briefing</span>
            </h2>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenCopilot && (
              <button
                type="button"
                onClick={() => onOpenCopilot('Explain the strategic risk of this firmware posture.')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] hover:border-indigo-500/50 transition-all cursor-pointer shadow-xs"
              >
                <MessageSquareCode size={14} className="text-indigo-400" />
                <span>Ask Copilot</span>
              </button>
            )}

            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                disabled={regenerating}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-xs shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={regenerating ? 'animate-spin' : ''} />
                <span>{regenerating ? 'Re-analyzing...' : 'Re-synthesize'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Narrative text */}
        <div className="pt-5">
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed m-0 whitespace-pre-wrap font-sans">
            {executive_summary}
          </p>
        </div>
      </div>

      {/* ── Compound Attack Chains Section ─────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Flame size={18} className="text-rose-400" />
              <span>Synthesized Compound Attack Chains</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)] m-0">
              Correlated multi-stage exploit graphs demonstrating how individual vulnerabilities combine into complete system compromise.
            </p>
          </div>

          <span className="text-xs font-mono font-bold text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2.5 py-1 rounded-lg border border-[var(--border-default)]">
            {attack_chains.length} Chains
          </span>
        </div>

        {attack_chains.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs font-mono text-[var(--text-muted)]">
            No active compound attack chains identified for this profile.
          </div>
        ) : (
          <div className="space-y-4">
            {attack_chains.map((chain: CompoundAttackChain, idx: number) => {
              const isChainCritical = chain.severity?.toLowerCase() === 'critical';

              return (
                <div
                  key={chain.id || `chain-${idx}`}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs hover:border-indigo-500/40 transition-all"
                >
                  {/* Chain Header */}
                  <div className="p-5 bg-[var(--bg-elevated)]/40 border-b border-[var(--border-default)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                            isChainCritical
                              ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/30'
                              : 'bg-orange-500 text-white'
                          }`}
                        >
                          {chain.severity || 'HIGH'}
                        </span>

                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {chain.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] flex-wrap pt-0.5">
                        <span>
                          <strong className="text-[var(--text-secondary)]">Initial Access:</strong> {chain.initial_access}
                        </span>
                        <span>·</span>
                        <span>
                          <strong className="text-[var(--text-secondary)]">Escalation:</strong> {chain.privilege_escalation}
                        </span>
                        <span>·</span>
                        <span>
                          <strong className="text-[var(--text-secondary)]">Impact:</strong> {chain.impact}
                        </span>
                      </div>
                    </div>

                    {/* MITRE Badges */}
                    {chain.mitre_attack_ids && chain.mitre_attack_ids.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        {chain.mitre_attack_ids.map((mitre) => (
                          <span
                            key={mitre}
                            className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/25"
                          >
                            MITRE {mitre}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Chain Narrative */}
                  <div className="p-5 space-y-4">
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
                      {chain.narrative}
                    </p>

                    {/* Multi-Step Sequential Graph */}
                    {chain.steps && chain.steps.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Exploitation Sequence Flow:
                        </span>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {chain.steps.map((step, stepIdx) => (
                            <div
                              key={step.step || stepIdx}
                              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 space-y-2 relative"
                            >
                              <div className="flex items-center justify-between">
                                <span className="size-6 rounded-lg bg-indigo-500/20 text-indigo-400 text-xs font-mono font-bold flex items-center justify-center border border-indigo-500/30">
                                  {step.step || stepIdx + 1}
                                </span>

                                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                                  {step.phase}
                                </span>
                              </div>

                              <p className="text-xs text-[var(--text-primary)] font-medium leading-snug m-0">
                                {step.description}
                              </p>

                              {step.target && (
                                <div className="text-[11px] font-mono text-indigo-400 truncate bg-[var(--bg-card)] px-2 py-1 rounded border border-[var(--border-subtle)]">
                                  {step.target}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ask Copilot for this chain */}
                    {onOpenCopilot && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenCopilot(
                              `How can I mitigate the attack chain "${chain.title}" specifically regarding ${chain.privilege_escalation}?`
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                        >
                          <Zap size={13} />
                          <span>Simulate defense against this attack chain in Copilot →</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Threat Vectors Matrix ──────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="space-y-0.5">
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Radio size={18} className="text-indigo-400" />
            <span>Attack Surface Threat Vectors</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] m-0">
            Categorized risk drivers spanning local networks, compiled binaries, cryptographic stores, and supply chain.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {threat_vectors.map((vec: ThreatVector, idx: number) => {
            const isCritical = vec.risk_level?.toLowerCase() === 'critical';
            const isHigh = vec.risk_level?.toLowerCase() === 'high';

            return (
              <div
                key={idx}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2.5 shadow-xs hover:border-indigo-500/40 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold uppercase text-[var(--text-muted)]">
                    {vec.surface}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                      isCritical
                        ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        : isHigh
                        ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
                        : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {vec.risk_level}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  {vec.vector}
                </h4>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
                  {vec.description}
                </p>

                {vec.mitre_technique && (
                  <div className="pt-1">
                    <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      MITRE {vec.mitre_technique}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Dynamic Remediation Blueprint & Hardening Studio ───────────────── */}
      {remediation_blueprint && (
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
            {remediation_blueprint.compiler_hardening_flags?.length > 0 && (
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
                        remediation_blueprint.compiler_hardening_flags.join(' '),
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
                  {remediation_blueprint.compiler_hardening_flags.map((flag: string) => (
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
            {remediation_blueprint.config_patches?.length > 0 && (
              <div className="space-y-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Firmware Configuration Patches:
                </span>

                <div className="space-y-3">
                  {remediation_blueprint.config_patches.map((patch, idx) => (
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
            {remediation_blueprint.prioritized_cve_fixes?.length > 0 && (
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
                        {remediation_blueprint.prioritized_cve_fixes.map((cveFix, idx) => (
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
            {remediation_blueprint.architectural_guidance && (
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
                  <Layers size={15} className="text-indigo-400" />
                  <span>Strategic Architectural Recommendations:</span>
                </span>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0 whitespace-pre-wrap">
                  {remediation_blueprint.architectural_guidance}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
