'use client';

import React from 'react';
import { Route, Gem, Crosshair, ChevronRight } from 'lucide-react';
import { TS_TYPOGRAPHY } from '../../../constants/theme';

interface AttackPathsSectionProps {
  attackPaths: any[];
  selectedAttackPath?: any | null;
  onSelectAttackPath?: (path: any | null) => void;
}

export function AttackPathsSection({
  attackPaths,
  selectedAttackPath,
  onSelectAttackPath,
}: AttackPathsSectionProps) {
  if (attackPaths.length === 0) {
    return (
      <div className="py-12 text-center space-y-2">
        <Route className="size-8 mx-auto text-[var(--text-muted)] opacity-35" />
        <p className="text-xs font-medium text-[var(--text-muted)]">
          No multi-hop attack paths identified yet.
        </p>
        <p className="text-[11px] text-[var(--text-muted)] opacity-75 px-4">
          Connect external gateways to sensitive datastores to trace attacker reachability.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {attackPaths.map((path: any) => {
        const isActive = selectedAttackPath?.id === path.id;
        return (
          <button
            key={path.id}
            type="button"
            onClick={() => onSelectAttackPath?.(isActive ? null : path)}
            title={isActive ? 'Clear Canvas Highlight' : 'Highlight on Canvas'}
            className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
              isActive
                ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/40 shadow-sm'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sev-high-text)]">
                <Gem className="size-3" />
                {path.target_crown_jewel_name || 'Crown Jewel'}
              </span>
              <span className={`${TS_TYPOGRAPHY.monoMetric} text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]`}>
                Score {Number(path.path_risk_score ?? 0).toFixed(1)} · {path.is_blocked ? 'Blocked' : 'Open Vector'}
              </span>
            </div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)] mb-0.5">
              Traversal Route
            </div>
            <p className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2">
              {path.summary || `${(path.hop_components || []).length}-hop reachability path`}
            </p>
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Crosshair className="size-3" />
                {(path.choke_point_ids || []).length} choke point(s)
              </span>
              <ChevronRight className="size-3.5" />
            </div>
          </button>
        );
      })}
    </div>
  );
}
