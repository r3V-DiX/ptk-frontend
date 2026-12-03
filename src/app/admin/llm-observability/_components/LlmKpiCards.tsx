'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Coins, Gauge, Layers, Loader2, Zap, type LucideIcon } from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';
import { llmErrorInfo } from '@/features/platform-admin/hooks/use-llm-observability';
import type { LlmSummary } from '@/features/platform-admin/types';
import {
  COUNT_UP_MS,
  easeOutExpo,
  formatCompact,
  formatCount,
  formatKpiCount,
  formatLatency,
  formatPercent,
  formatUsd,
  usePrefersReducedMotion,
} from '../_lib/chart-utils';

const CARD = 'llm-card flex h-full flex-col gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs';
const LABEL = 'text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]';
const TILE = 'flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md';
const VALUE = 'relative inline-block text-[26px] font-black leading-none tracking-tight tabular-nums font-mono text-[var(--text-primary)]';

interface KpiDef {
  label: string;
  Icon: LucideIcon;
  tile: string;
  target: number;
  format: (n: number) => string;
  sub: string;
  staticText?: string;
}

const SHELLS = [
  { label: 'Total calls', Icon: Zap, tile: 'from-indigo-500 to-violet-600 shadow-indigo-500/25' },
  { label: 'Total tokens', Icon: Layers, tile: 'from-blue-500 to-cyan-600 shadow-blue-500/25' },
  { label: 'Estimated cost', Icon: Coins, tile: 'from-emerald-500 to-teal-600 shadow-emerald-500/25' },
  { label: 'Error rate', Icon: AlertTriangle, tile: 'from-rose-500 to-red-600 shadow-rose-500/25' },
  { label: 'P95 latency', Icon: Gauge, tile: 'from-amber-500 to-orange-600 shadow-amber-500/25' },
] as const;

function buildKpis(data: LlmSummary): KpiDef[] {
  const allUnpriced = data.estimated_cost_usd === null;
  const costSub = allUnpriced
    ? `${formatCount(data.unpriced_calls)} unpriced (all)`
    : data.unpriced_calls > 0
      ? `priced only · +${formatCount(data.unpriced_calls)} unpriced`
      : `${formatCount(data.unpriced_calls)} unpriced`;
  const values: Array<Pick<KpiDef, 'target' | 'format' | 'sub' | 'staticText'>> = [
    { target: data.total_calls, format: n => formatKpiCount(Math.round(n)), sub: `${formatCount(data.active_models)} active models` },
    { target: data.total_tokens, format: n => formatKpiCount(Math.round(n)), sub: `${formatCompact(data.input_tokens)} in / ${formatCompact(data.output_tokens)} out` },
    { target: data.estimated_cost_usd ?? 0, format: formatUsd, sub: costSub, staticText: allUnpriced ? 'Unpriced' : undefined },
    { target: data.error_rate, format: formatPercent, sub: `${formatCount(data.error_calls)} failed` },
    { target: data.p95_latency_ms, format: formatLatency, sub: `avg ${formatLatency(data.avg_latency_ms)}` },
  ];
  return values.map((v, i) => ({ ...SHELLS[i], ...v }));
}

const delayOf = (index: number) => ({ '--d': `${120 + index * 30}ms` }) as React.CSSProperties;

/** Counts 0 → target once per mount (remount with `key` to replay). Shows the target at once under reduced motion. */
function useCountUp(target: number, reduced: boolean): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      // The first rAF timestamp can precede `start`, so clamp: easeOutExpo of a negative t goes hugely negative.
      const t = Math.max(0, Math.min(1, (now - start) / COUNT_UP_MS));
      setValue(target * easeOutExpo(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);
  return reduced ? target : value;
}

function KpiBody({ def, changed }: { def: KpiDef; changed: boolean }) {
  const value = useCountUp(def.target, usePrefersReducedMotion());
  const finalLabel = def.staticText ?? def.format(def.target);
  const currentLabel = def.staticText ?? def.format(value);
  return (
    <>
      <div className={VALUE} style={{ minWidth: `${finalLabel.length}ch` }}>
        <span className={changed ? 'llm-swap' : undefined}>{currentLabel}</span>
        {changed && <span className="llm-sweep" aria-hidden="true" />}
      </div>
      <div className="llm-sub text-xs tabular-nums text-[var(--text-muted)]">{def.sub}</div>
    </>
  );
}

function Kpi({ index, def }: { index: number; def: KpiDef }) {
  // Only a change after the first render plays the cross-fade and underline sweep.
  const targetKey = def.staticText ?? def.target;
  const [shown, setShown] = useState<number | string>(targetKey);
  const [changed, setChanged] = useState(false);
  if (shown !== targetKey) {
    setShown(targetKey);
    setChanged(true);
  }
  return (
    <Card index={index} shell={def} lift>
      <KpiBody key={targetKey} def={def} changed={changed} />
    </Card>
  );
}

function RetryButton({ onRetry }: { onRetry: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onRetry();
        } finally {
          setBusy(false);
        }
      }}
      className="llm-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-progress disabled:opacity-60"
    >
      {busy && <Loader2 size={11} className="animate-spin" aria-hidden="true" />}
      Retry
    </button>
  );
}

/** One wrapper for every state, so the entrance plays once and is not replayed when data replaces the skeleton. */
function Card({ index, shell, lift, skeleton, children }: { index: number; shell: Pick<KpiDef, 'label' | 'Icon' | 'tile'>; lift?: boolean; skeleton?: boolean; children: React.ReactNode }) {
  return (
    <div className={`llm-enter${lift ? ' llm-lift' : ''}`} style={delayOf(index)}>
      <div className={CARD}>
        <div className="flex items-center justify-between gap-3">
          {skeleton ? <div className="llm-skel h-[14px] w-24 rounded" /> : <span className={LABEL}>{shell.label}</span>}
          {skeleton ? <div className="llm-skel size-9 rounded-xl" /> : <span className={`${TILE} ${shell.tile}`}><shell.Icon size={16} strokeWidth={2.2} aria-hidden="true" /></span>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function LlmKpiCards({ query, paused = false }: { query: UseQueryResult<LlmSummary>; paused?: boolean }) {
  const { data, isLoading, isError, error, refetch } = query;

  if (isError) {
    const info = llmErrorInfo(error);
    return (
      <div className="llm-kpis">
        {SHELLS.map((shell, i) => (
          <Card key={shell.label} index={i} shell={shell}>
            <div className={`${VALUE} text-[var(--text-muted)]`} aria-label="Unavailable">—</div>
            <div className="llm-fade flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>{info.short}</span>
              {!paused && <RetryButton onRetry={() => refetch()} />}
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="llm-kpis" aria-busy="true">
        {SHELLS.map((shell, i) => (
          <Card key={shell.label} index={i} shell={shell} skeleton>
            <div className="llm-skel h-[26px] w-32 rounded" />
            <div className="llm-skel h-[14px] w-28 rounded" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="llm-kpis">
      {buildKpis(data).map((def, i) => <Kpi key={def.label} index={i} def={def} />)}
    </div>
  );
}
