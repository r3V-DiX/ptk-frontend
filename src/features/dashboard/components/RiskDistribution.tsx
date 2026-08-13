'use client';
// src/features/dashboard/components/RiskDistribution.tsx
// FI-3 Section 4 — Risk Distribution. Three cards: severity breakdown
// (animated token-colored bars), assets by type, and the 30-day posture
// trend (ScoreHistoryChart). All colors/spacing via FI-1 tokens.

import { Layers, Radar } from 'lucide-react';
import { DashCard } from './DashCard';
import { EmptyState } from './DashBits';
import { ScoreHistoryChart } from './ScoreHistoryChart';
import { SEVERITY_CFG } from './dashboard-types';
import type { ScorePoint } from './dashboard-types';

interface SeverityCounts {
  critical: number;
  high:     number;
  medium:   number;
  low:      number;
  info:     number;
}

interface AssetTypeCount {
  type:  string;
  count: number;
}

interface RiskDistributionProps {
  bySeverity:   SeverityCounts;
  assetTypes:   AssetTypeCount[];
  scoreHistory: ScorePoint[];
}

const ASSET_TYPE_COLOR: Record<string, string> = {
  domain:    'var(--accent-primary)',
  subdomain: 'var(--score-good)',
  ip:        'var(--score-up)',
  ipv6:      'var(--sev-info)',
  url:       'var(--sev-medium)',
  cidr:      'var(--sev-high)',
};

export function RiskDistribution({ bySeverity, assetTypes, scoreHistory }: RiskDistributionProps) {
  const severityRows = SEVERITY_CFG.map((cfg) => ({
    cfg,
    count: bySeverity[cfg.key] ?? 0,
  }));
  const total = severityRows.reduce((sum, row) => sum + row.count, 0);

  return (
    <section aria-labelledby="risk-dist-title" className="grid min-w-0 gap-4 lg:grid-cols-2">
      <h2 id="risk-dist-title" className="sr-only">Risk Distribution</h2>

      {/* ── Severity breakdown ── */}
      <DashCard title="Severity breakdown" subtitle="Open findings by severity" className="motion-safe:animate-[ptk-fade-in_300ms_ease-out_both] [animation-delay:150ms]">
        {total === 0 ? (
          <EmptyState icon={<Radar size={18} />} title="No findings yet" description="Run a scan to see the risk distribution here." />
        ) : (
          <ul className="flex flex-col gap-3">
            {severityRows.map(({ cfg, count }) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <li key={cfg.key}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-secondary-foreground">
                      <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                      {cfg.label}
                    </span>
                    <span className="flex items-baseline gap-1 tabular-nums">
                      <span className="font-semibold text-foreground">{count}</span>
                      <span className="dash-caption">· {pct}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={total} aria-label={`${cfg.label} findings`}>
                    <div
                      className="h-full w-[var(--bar-w)] rounded-full transition-[width] duration-500 ease-out"
                      style={{ '--bar-w': `${pct}%`, backgroundColor: cfg.color } as React.CSSProperties}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </DashCard>

      {/* ── Assets by type ── */}
      <DashCard title="Assets by type" subtitle="Tracked targets grouped by asset class" className="motion-safe:animate-[ptk-fade-in_300ms_ease-out_both] [animation-delay:190ms]">
        {assetTypes.length === 0 ? (
          <EmptyState icon={<Layers size={18} />} title="No assets tracked" description="Import targets to see them grouped by type." />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {assetTypes.map(({ type, count }) => {
              const color = ASSET_TYPE_COLOR[type] ?? 'var(--text-muted)';
              return (
                <li key={type} className="flex items-center justify-between gap-2 rounded-md border border-border bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-secondary-foreground">
                    <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: color }} />
                    <span className="capitalize">{type}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">{count}</span>
                </li>
              );
            })}
          </ul>
        )}
      </DashCard>

      {/* ── Posture trend ── */}
      <DashCard title="Posture trend" subtitle="Security score · last 30 days" className="motion-safe:animate-[ptk-fade-in_300ms_ease-out_both] [animation-delay:230ms] lg:col-span-2">
        {scoreHistory.length < 2 ? (
          <EmptyState icon={<Radar size={18} />} title="Not enough data yet" description="Your security score trend will appear once you run a few scans." />
        ) : (
          <div className="h-60 w-full">
            <ScoreHistoryChart data={scoreHistory} />
          </div>
        )}
      </DashCard>
    </section>
  );
}
