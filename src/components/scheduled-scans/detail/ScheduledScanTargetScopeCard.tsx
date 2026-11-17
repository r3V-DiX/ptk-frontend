'use client';

import React, { useState, useMemo } from 'react';
import { Target, Copy, Check, Search } from 'lucide-react';

interface ScheduledScanTargetScopeCardProps {
  targets: string[];
  isBulk: boolean;
}

export function ScheduledScanTargetScopeCard({
  targets,
  isBulk,
}: ScheduledScanTargetScopeCardProps) {
  const [targetSearch, setTargetSearch] = useState('');
  const [copiedTarget, setCopiedTarget] = useState(false);

  const filteredTargets = useMemo(() => {
    if (!targetSearch.trim()) return targets;
    const q = targetSearch.toLowerCase().trim();
    return targets.filter((t) => t.toLowerCase().includes(q));
  }, [targets, targetSearch]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTarget(true);
    setTimeout(() => setCopiedTarget(false), 2000);
  };

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Target size={15} strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                Target Scope
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                {targets.length} {targets.length === 1 ? 'host' : 'hosts'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
              Hostnames, domains, and CIDR targets evaluated on each cycle
            </p>
          </div>
        </div>

        {targets.length > 1 && (
          <button
            type="button"
            onClick={() => handleCopy(targets.join('\n'))}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs"
          >
            {copiedTarget ? (
              <>
                <Check size={11} className="text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied</span>
              </>
            ) : (
              <>
                <Copy size={11} />
                <span>Copy All</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Target Filter (if multiple targets) */}
      {targets.length > 5 && (
        <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={targetSearch}
              onChange={(e) => setTargetSearch(e.target.value)}
              placeholder="Filter targets…"
              className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {/* Target List */}
      <div className="p-3 sm:p-4 max-h-[280px] overflow-y-auto space-y-1.5">
        {filteredTargets.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-4 m-0">
            No targets match your filter.
          </p>
        ) : (
          filteredTargets.map((t, idx) => (
            <div
              key={`${t}-${idx}`}
              className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong,var(--border-default))] flex items-center justify-between gap-3 text-xs group transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[10px] text-[var(--text-muted)] font-mono size-5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="font-mono text-[var(--text-primary)] font-medium truncate">
                  {t}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(t)}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition shrink-0"
                title="Copy host"
                aria-label={`Copy host ${t}`}
              >
                <Copy size={11} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
