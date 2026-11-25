'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-finding-scope.tsx
// Shown at the top of the finding modal on the Bulk Scan page: which target this detail belongs to and, when the same
// issue was found on several targets, a way to switch between them.

import React from 'react';
import { Crosshair } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';

/** Beyond this many targets the chips become a select so the banner stays one or two lines. */
const MAX_CHIPS = 8;

interface BulkFindingScopeProps {
  finding: Finding;
  /** Every finding of the consolidated row, one per target occurrence. */
  scope: readonly Finding[];
  onNavigate: (finding: Finding) => void;
}

function targetOf(finding: Finding): string {
  return finding.scan_info?.target || finding.target || 'Unknown target';
}

/** Distinct label per entry: a target that reports the same issue twice gets a counter. */
function labelsFor(scope: readonly Finding[]): string[] {
  const seen = new Map<string, number>();
  const totals = new Map<string, number>();
  for (const finding of scope) totals.set(targetOf(finding), (totals.get(targetOf(finding)) ?? 0) + 1);
  return scope.map((finding) => {
    const target = targetOf(finding);
    const n = (seen.get(target) ?? 0) + 1;
    seen.set(target, n);
    return (totals.get(target) ?? 1) > 1 ? `${target} (${n})` : target;
  });
}

export function BulkFindingScope({ finding, scope, onNavigate }: BulkFindingScopeProps) {
  const index = scope.findIndex((entry) => entry.id === finding.id);
  const labels = labelsFor(scope);
  const current = targetOf(finding);

  if (scope.length <= 1 || index === -1) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
        <Crosshair size={14} className="text-[var(--accent-primary)]" aria-hidden />
        <span>Target</span>
        <b className="font-mono text-[var(--text-primary)] [overflow-wrap:anywhere]">{current}</b>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Targets with this finding"
      className="grid gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
        <Crosshair size={14} className="text-[var(--accent-primary)]" aria-hidden />
        <span>
          Viewing target {index + 1} of {scope.length}:
        </span>
        <b className="font-mono text-[var(--text-primary)] [overflow-wrap:anywhere]">{current}</b>
        <span className="ml-auto hidden sm:inline">Details below belong to this target only.</span>
      </div>
      {scope.length <= MAX_CHIPS ? (
        <div className="flex flex-wrap gap-1.5">
          {scope.map((entry, position) => {
            const active = entry.id === finding.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => onNavigate(entry)}
                className={`max-w-full cursor-pointer rounded-full border px-2.5 py-0.5 text-xs transition-colors [overflow-wrap:anywhere] ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] font-semibold text-[var(--accent-primary-text)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {labels[position]}
              </button>
            );
          })}
        </div>
      ) : (
        <select
          aria-label="Switch target"
          value={finding.id}
          onChange={(event) => {
            const next = scope.find((entry) => entry.id === event.target.value);
            if (next) onNavigate(next);
          }}
          className="h-9 w-full cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:max-w-[420px]"
        >
          {scope.map((entry, position) => (
            <option key={entry.id} value={entry.id}>
              {labels[position]}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
