'use client';
// Path: src/features/pqc/components/PqcCodeFixDrawer.tsx
// Modal/Drawer displaying AI-generated drop-in post-quantum code remediation.

import React, { useState } from 'react';
import { X, Sparkles, Copy, Check, Package } from 'lucide-react';
import type { PqcCodeFixResponse, PqcFinding } from '../types';

interface PqcCodeFixDrawerProps {
  finding: PqcFinding | null;
  codeFix: PqcCodeFixResponse | null;
  loading: boolean;
  error: string;
  onClose: () => void;
  onRegenerate: (targetPqc: string) => void;
}

export function PqcCodeFixDrawer({
  finding,
  codeFix,
  loading,
  error,
  onClose,
  onRegenerate,
}: PqcCodeFixDrawerProps) {
  const [targetPqc, setTargetPqc] = useState('ML-KEM-768');
  const [copied, setCopied] = useState(false);

  if (!finding) return null;

  const handleCopy = async () => {
    if (!codeFix?.replacement_code) return;
    await navigator.clipboard.writeText(codeFix.replacement_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-default)] shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
              <Sparkles size={16} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">
                AI Post-Quantum Code Fix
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

        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">Target PQC Standard:</label>
            <select
              value={targetPqc}
              onChange={(e) => setTargetPqc(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
            >
              <option value="ML-KEM-768">ML-KEM-768 (FIPS 203)</option>
              <option value="ML-KEM-1024">ML-KEM-1024 (FIPS 203)</option>
              <option value="ML-DSA-65">ML-DSA-65 (FIPS 204)</option>
              <option value="SLH-DSA-SHA2-128f">SLH-DSA (FIPS 205)</option>
            </select>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => onRegenerate(targetPqc)}
            className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Generating...' : 'Regenerate Fix'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {loading && (
            <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <div className="size-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              <span>Synthesizing drop-in post-quantum replacement...</span>
            </div>
          )}

          {error && (
            <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
              {error}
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
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-mono">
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
                        className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-mono text-[11px]"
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
                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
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
