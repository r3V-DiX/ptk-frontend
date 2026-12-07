'use client';
// Path: src/features/pqc/components/PqcCodeFixDrawer.tsx
// Modal/Drawer displaying Post-Quantum Upgrade Guide (TLS/Cert) or AI-generated drop-in code remediation.

import React, { useState } from 'react';
import { X, Sparkles, Copy, Check, Package, ShieldCheck } from 'lucide-react';
import { getDefaultTargetPqc } from '../hooks';
import type { PqcCodeFixResponse, PqcFinding } from '../types';

export interface PqcCodeFixDrawerProps {
  finding: PqcFinding | null;
  codeFix: PqcCodeFixResponse | null;
  loading: boolean;
  error: string;
  onClose: () => void;
  onRegenerate: (targetPqc: string) => void;
  onGenerate?: (targetPqc: string) => void;
  onTargetChange?: (targetPqc: string) => void;
}

export function PqcCodeFixDrawer({
  finding,
  codeFix,
  loading,
  error,
  onClose,
  onRegenerate,
  onGenerate,
  onTargetChange,
}: PqcCodeFixDrawerProps) {
  const [prevFindingId, setPrevFindingId] = useState<string | null>(finding?.id ?? null);
  const [targetPqc, setTargetPqc] = useState<string>(() => getDefaultTargetPqc(finding));
  const [copied, setCopied] = useState(false);

  if ((finding?.id ?? null) !== prevFindingId) {
    setPrevFindingId(finding?.id ?? null);
    setTargetPqc(getDefaultTargetPqc(finding));
  }

  if (!finding) return null;

  const triggerGeneration = () => {
    if (codeFix) {
      onRegenerate(targetPqc);
    } else {
      (onGenerate ?? onRegenerate)(targetPqc);
    }
  };

  const handleTargetSelect = (nextTarget: string) => {
    setTargetPqc(nextTarget);
    onTargetChange?.(nextTarget);
  };

  const handleCopy = async () => {
    if (!codeFix?.replacement_code) return;
    await navigator.clipboard.writeText(codeFix.replacement_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const details = (finding.details ?? {}) as Record<string, unknown>;
  const locationObj =
    details.location && typeof details.location === 'object'
      ? (details.location as Record<string, unknown>)
      : null;
  const locationType =
    typeof details.location_type === 'string'
      ? details.location_type
      : typeof locationObj?.location_type === 'string'
        ? locationObj.location_type
        : '';
  const locationSource = typeof locationObj?.source === 'string' ? locationObj.source.trim().toLowerCase() : '';
  const hasNonCodeSource = locationSource.startsWith('[endpoint]') || locationSource.startsWith('[cert');
  const hasNonCodeLocationType = ['endpoint_tls', 'tls_endpoint', 'endpoint', 'certificate'].includes(locationType);
  const hasCodeContext = Boolean(
    details.file ||
      details.file_path ||
      details.snippet ||
      details.code ||
      locationObj?.file ||
      locationObj?.file_path,
  );
  const isNonCodeFinding =
    hasNonCodeLocationType ||
    hasNonCodeSource ||
    (Boolean(finding.rule_id?.startsWith('pqc.policy.')) && !hasCodeContext);

  const algStr = typeof details.algorithm === 'string' ? details.algorithm : '';
  const algHaystack = `${finding.rule_id ?? ''} ${algStr}`.toLowerCase();
  const classification = (finding.assessment?.classification ?? '').toLowerCase();
  const isSymmetricOrClassical =
    /(aes|sha|chacha|unknown)/i.test(algHaystack) ||
    classification === 'quantum_safe' ||
    classification === 'classical';
  const showTargetSelector = !isSymmetricOrClassical;

  const remediation =
    details.remediation && typeof details.remediation === 'object'
      ? (details.remediation as Record<string, unknown>)
      : null;
  const guidance = typeof remediation?.guidance === 'string' ? remediation.guidance : null;
  const replacementAlgorithm =
    typeof remediation?.replacement_algorithm === 'string' ? remediation.replacement_algorithm : null;
  const hybridOption =
    typeof remediation?.hybrid_option === 'string' ? remediation.hybrid_option : null;
  const standard = typeof remediation?.standard === 'string' ? remediation.standard : null;
  const remediationLibsList = Array.isArray(remediation?.libraries)
    ? (remediation.libraries as unknown[]).map((lib) => String(lib))
    : null;
  const remediationLibsMap =
    !Array.isArray(remediation?.libraries) &&
    remediation?.libraries &&
    typeof remediation.libraries === 'object'
      ? (remediation.libraries as Record<string, unknown>)
      : null;
  const hasRemediationLibs = Boolean(
    (remediationLibsList && remediationLibsList.length > 0) ||
      (remediationLibsMap && Object.keys(remediationLibsMap).length > 0),
  );
  const hasRemediation = Boolean(
    remediation && (guidance || replacementAlgorithm || hybridOption || standard || hasRemediationLibs),
  );

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-default)] shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
              {isNonCodeFinding ? <ShieldCheck size={16} /> : <Sparkles size={16} />}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">
                {isNonCodeFinding ? 'Post-Quantum Upgrade Guide' : 'AI Post-Quantum Code Fix'}
              </h2>
              <p className="text-[11px] font-mono text-[var(--text-muted)] m-0 truncate">
                {finding.rule_id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {(!isNonCodeFinding || codeFix) && (
          <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
            {!isNonCodeFinding && showTargetSelector ? (
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Target PQC Standard:</label>
                <select
                  value={targetPqc}
                  onChange={(e) => handleTargetSelect(e.target.value)}
                  className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                >
                  <option value="ML-KEM-768">ML-KEM-768 (FIPS 203)</option>
                  <option value="ML-KEM-1024">ML-KEM-1024 (FIPS 203)</option>
                  <option value="ML-DSA-65">ML-DSA-65 (FIPS 204)</option>
                  <option value="SLH-DSA-SHA2-128f">SLH-DSA (FIPS 205)</option>
                </select>
              </div>
            ) : (
              <div />
            )}
            <button
              type="button"
              disabled={loading}
              onClick={triggerGeneration}
              className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {loading
                ? 'Generating...'
                : codeFix
                  ? isNonCodeFinding
                    ? 'Regenerate Example'
                    : 'Regenerate Fix'
                  : 'Generate AI Code Fix'}
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {loading && (
            <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <div className="size-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              <span>
                {isNonCodeFinding
                  ? 'Synthesizing sample configuration & code example...'
                  : 'Synthesizing drop-in post-quantum replacement...'}
              </span>
            </div>
          )}

          {error && (
            <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
              {error}
            </div>
          )}

          {!loading && !codeFix && isNonCodeFinding && (
            <div className="flex flex-col gap-4">
              {hasRemediation ? (
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] p-4 flex flex-col gap-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    <ShieldCheck size={15} />
                    <span>Recommended Upgrade Plan</span>
                  </div>

                  {guidance && (
                    <p className="m-0 text-xs text-[var(--text-primary)] leading-relaxed">{guidance}</p>
                  )}

                  {(replacementAlgorithm || standard) && (
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 flex flex-col gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Recommended Upgrade
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {replacementAlgorithm && (
                          <span className="text-xs font-semibold font-mono text-[var(--text-primary)]">
                            {replacementAlgorithm}
                          </span>
                        )}
                        {standard && (
                          <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
                            {standard}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {hybridOption && (
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 flex flex-col gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Transitional / Hybrid Option
                      </span>
                      <span className="text-xs font-mono text-[var(--text-primary)]">{hybridOption}</span>
                    </div>
                  )}

                  {hasRemediationLibs && (
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 flex flex-col gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                        <Package size={12} />
                        <span>Supported Libraries &amp; Versions</span>
                      </span>
                      {remediationLibsList && remediationLibsList.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {remediationLibsList.map((lib) => (
                            <span
                              key={lib}
                              className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px]"
                            >
                              {lib}
                            </span>
                          ))}
                        </div>
                      )}
                      {remediationLibsMap && Object.keys(remediationLibsMap).length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {Object.entries(remediationLibsMap).map(([lib, minVer]) => (
                            <div key={lib} className="text-xs font-mono text-[var(--text-secondary)] truncate">
                              <span className="text-[var(--text-muted)]">{lib}:</span> {String(minVer)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] p-4 text-xs text-[var(--text-secondary)]">
                  {showTargetSelector
                    ? `Upgrade your TLS server or certificate configuration to a NIST post-quantum standard (${targetPqc}).`
                    : 'Review the cryptographic configuration and follow NIST post-quantum readiness guidance for symmetric or unclassified algorithms.'}
                </div>
              )}

              <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-4 flex flex-col gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Need a sample snippet?
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {showTargetSelector
                      ? `Generate an example configuration or code snippet for ${targetPqc}.`
                      : 'Generate an example configuration or code snippet for this finding.'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {showTargetSelector && (
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        Target PQC Standard:
                      </label>
                      <select
                        value={targetPqc}
                        onChange={(e) => handleTargetSelect(e.target.value)}
                        className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                      >
                        <option value="ML-KEM-768">ML-KEM-768 (FIPS 203)</option>
                        <option value="ML-KEM-1024">ML-KEM-1024 (FIPS 203)</option>
                        <option value="ML-DSA-65">ML-DSA-65 (FIPS 204)</option>
                        <option value="SLH-DSA-SHA2-128f">SLH-DSA (FIPS 205)</option>
                      </select>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={triggerGeneration}
                    className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Sparkles size={13} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Generate AI Config / Code Example</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loading && !codeFix && !isNonCodeFinding && (
            <div className="flex flex-col gap-4">
              {hasRemediation && (
                <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 p-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    <ShieldCheck size={14} />
                    <span>Deterministic Migration Guidance</span>
                  </div>
                  {guidance && (
                    <p className="m-0 text-xs text-[var(--text-primary)] leading-relaxed">{guidance}</p>
                  )}
                  {(replacementAlgorithm || hybridOption || standard) && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {replacementAlgorithm && (
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-primary)]">
                          Target: {replacementAlgorithm}
                        </span>
                      )}
                      {hybridOption && (
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)]">
                          Hybrid: {hybridOption}
                        </span>
                      )}
                      {standard && (
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)]">
                          {standard}
                        </span>
                      )}
                    </div>
                  )}
                  {remediationLibsList && remediationLibsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-indigo-500/20">
                      {remediationLibsList.map((lib) => (
                        <span
                          key={lib}
                          className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px]"
                        >
                          {lib}
                        </span>
                      ))}
                    </div>
                  )}
                  {remediationLibsMap && Object.keys(remediationLibsMap).length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1.5 border-t border-indigo-500/20">
                      {Object.entries(remediationLibsMap).map(([lib, minVer]) => (
                        <div key={lib} className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
                          <span className="text-[var(--text-muted)]">{lib}:</span> {String(minVer)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 flex flex-col items-center text-center gap-3">
                <div className="size-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div className="flex flex-col gap-1 max-w-md">
                  <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">
                    {showTargetSelector
                      ? `Ready to synthesize a drop-in ${targetPqc} replacement`
                      : 'Ready to synthesize a drop-in remediation'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                    {showTargetSelector
                      ? 'Select your target PQC standard above and click below to generate language-specific replacement code and a unified diff.'
                      : 'Click below to generate language-specific remediation code and a unified diff.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={triggerGeneration}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <Sparkles size={13} />
                  <span>Generate AI Code Fix</span>
                </button>
              </div>
            </div>
          )}

          {!loading && codeFix && (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono">
                  Lang: {codeFix.language}
                </span>
                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono">
                  {codeFix.algorithm} → {codeFix.target_pqc}
                </span>
                {codeFix.is_fallback && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-mono">
                    Template Fallback
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                  Explanation
                </h3>
                <p className="text-xs text-[var(--text-primary)] leading-relaxed m-0 whitespace-pre-wrap">
                  {codeFix.explanation}
                </p>
              </div>

              {(codeFix.required_libraries?.length > 0 || codeFix.libraries?.length > 0) && (
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Package size={13} />
                    <span>Required Libraries</span>
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(codeFix.required_libraries?.length ? codeFix.required_libraries : codeFix.libraries).map((lib) => (
                      <span
                        key={lib}
                        className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px]"
                      >
                        {lib}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider m-0">
                    Drop-in Replacement Code
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    {copied ? <Check size={12} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-slate-950 border border-[var(--border-default)] text-[11px] font-mono text-slate-200 overflow-x-auto m-0">
                  {codeFix.replacement_code}
                </pre>
              </div>

              {codeFix.diff && (
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                    Unified Diff
                  </h3>
                  <pre className="p-3 rounded-lg bg-slate-950 border border-[var(--border-default)] text-[11px] font-mono text-emerald-300 overflow-x-auto m-0">
                    {codeFix.diff}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
