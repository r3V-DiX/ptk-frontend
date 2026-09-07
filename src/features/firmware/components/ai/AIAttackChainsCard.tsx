'use client';

import React from 'react';
import { Flame, Zap, ArrowRight, ShieldAlert, Target } from 'lucide-react';
import type { CompoundAttackChain } from '../../types';

interface AIAttackChainsCardProps {
  attackChains: CompoundAttackChain[];
  onOpenCopilot?: (initialPrompt?: string) => void;
}

export function AIAttackChainsCard({ attackChains, onOpenCopilot }: AIAttackChainsCardProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Flame size={18} className="text-rose-500" />
            <span>Synthesized Compound Attack Chains</span>
          </h3>
          <p className="text-xs text-[var(--text-secondary)] m-0 font-sans">
            Correlated multi-stage exploit graphs demonstrating how individual vulnerabilities combine into complete system compromise.
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-[var(--text-primary)] bg-[var(--bg-elevated)] px-3 py-1 rounded-xl border border-[var(--border-default)] shrink-0 self-start sm:self-auto shadow-2xs">
          {attackChains.length} Attack Chains
        </span>
      </div>

      {attackChains.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs font-mono text-[var(--text-muted)]">
          No active compound attack chains identified for this profile.
        </div>
      ) : (
        <div className="space-y-5">
          {attackChains.map((chain: CompoundAttackChain, idx: number) => {
            const isChainCritical = chain.severity?.toLowerCase() === 'critical';

            return (
              <div
                key={chain.id || `chain-${idx}`}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs hover:border-indigo-500/40 transition-all"
              >
                {/* ── Chain Header ─────────────────────────────────── */}
                <div className="p-5 bg-[var(--bg-elevated)]/40 border-b border-[var(--border-default)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider ${
                          isChainCritical
                            ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/30'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        {chain.severity || 'HIGH'}
                      </span>

                      <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 truncate">
                        {chain.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] flex-wrap pt-0.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <span className="text-[var(--text-muted)]">Access:</span>
                        <strong className="text-[var(--text-primary)]">{chain.initial_access}</strong>
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <span className="text-[var(--text-muted)]">Escalation:</span>
                        <strong className="text-rose-500 dark:text-rose-400">{chain.privilege_escalation}</strong>
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <span className="text-[var(--text-muted)]">Impact:</span>
                        <strong className="text-amber-500 dark:text-amber-400">{chain.impact}</strong>
                      </span>
                    </div>
                  </div>

                  {/* MITRE Badges */}
                  {chain.mitre_attack_ids && chain.mitre_attack_ids.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      {chain.mitre_attack_ids.map((mitre) => (
                        <span
                          key={mitre}
                          className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border border-indigo-500/25"
                        >
                          MITRE {mitre}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* ── Chain Body ───────────────────────────────────── */}
                <div className="p-5 space-y-4">
                  <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed m-0 font-sans">
                    {chain.narrative}
                  </p>

                  {/* Multi-Step Sequential Graph */}
                  {chain.steps && chain.steps.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                        <Target size={13} className="text-indigo-400" />
                        <span>Exploitation Sequence Flow:</span>
                      </span>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {chain.steps.map((step, stepIdx) => (
                          <div
                            key={step.step || stepIdx}
                            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 space-y-2.5 relative hover:border-indigo-500/30 transition-all shadow-2xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="size-6 rounded-lg bg-indigo-500/20 text-indigo-500 dark:text-indigo-400 text-xs font-mono font-bold flex items-center justify-center border border-indigo-500/30">
                                {step.step || stepIdx + 1}
                              </span>

                              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                                {step.phase}
                              </span>
                            </div>

                            <p className="text-xs text-[var(--text-primary)] font-semibold leading-snug m-0 font-sans">
                              {step.description}
                            </p>

                            {step.target && (
                              <div className="text-[11px] font-mono text-indigo-500 dark:text-indigo-400 truncate bg-[var(--bg-card)] px-2.5 py-1 rounded-lg border border-[var(--border-subtle)]">
                                {step.target}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ask Copilot */}
                  {onOpenCopilot && (
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCopilot(
                            `How can I mitigate the attack chain "${chain.title}" specifically regarding ${chain.privilege_escalation}?`
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs text-indigo-500 hover:text-indigo-400 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold cursor-pointer transition-colors"
                      >
                        <Zap size={14} className="text-amber-400" />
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
  );
}
