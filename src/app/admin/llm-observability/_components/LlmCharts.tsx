'use client';

import { useId, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  usePlotArea,
} from 'recharts';
import type { UseQueryResult } from '@tanstack/react-query';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { bannerError } from '@/features/platform-admin/hooks/use-llm-observability';
import type {
  LlmBucket,
  LlmFeatureUsage,
  LlmModelUsage,
  LlmTimeseries,
  LlmTimeseriesBucket,
} from '@/features/platform-admin/types';
import {
  CHART_COLORS,
  CHART_MOTION,
  TICK_LABEL_PX,
  formatBucketTick,
  formatBucketTooltip,
  formatCompact,
  formatCount,
  formatUsd,
  pickTicks,
  placeholderLabel,
  truncate,
  usePrefersReducedMotion,
} from '../_lib/chart-utils';

const TOP_N = 8;
const AXIS_TICK = { fontSize: 11, fill: CHART_COLORS.axis } as const;
const COUNT_DOMAIN: [number, (max: number) => number] = [0, max => Math.max(1, max)];
const COST_DOMAIN: [number, (max: number) => number] = [0, max => Math.max(0.01, max)];

// Premium indigo → violet → lavender palette inspired by modern SaaS analytics
const PALETTE = {
  indigo: '#4f46e5',
  indigoSoft: '#818cf8',
  violet: '#7c3aed',
  purple: '#a855f7',
  lavender: '#c4b5fd',
  lavenderMuted: '#ddd6fe',
  rose: '#f43f5e',
  track: 'rgba(148, 163, 184, 0.14)',
} as const;

const ISO_3D = {
  indigo: { front: '#4f46e5', top: '#818cf8', side: '#3730a3' },
  violet: { front: '#7c3aed', top: '#a78bfa', side: '#5b21b6' },
  purple: { front: '#a855f7', top: '#d8b4fe', side: '#7e22ce' },
  lavender: { front: '#8b5cf6', top: '#ddd6fe', side: '#6d28d9' },
  rose: { front: '#f43f5e', top: '#fda4af', side: '#be123c' },
} as const;

type CallsView = 'track' | 'grouped' | '3d';
type CostView = 'combo' | 'stacked' | 'pill' | '3d';
type ModelView = 'grouped' | 'split' | 'ranked' | '3d';
type FeatureView = 'progress' | 'dual' | 'cost' | '3d';

interface IsoShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  tone?: keyof typeof ISO_3D;
  horizontal?: boolean;
}

/** True isometric 3D extruded prism bar with specular top cap and shaded side face. */
function IsoBar3D({ x = 0, y = 0, width = 0, height = 0, tone = 'indigo' }: IsoShapeProps) {
  if (width <= 0 || height <= 0) return null;
  const c = ISO_3D[tone];
  const depth = Math.min(11, Math.max(5, width * 0.42));
  const dx = depth;
  const dy = depth * 0.55;
  return (
    <g className="llm-bar">
      <rect x={x} y={y} width={width} height={height} rx={2} fill={c.front} />
      <polygon points={`${x},${y} ${x + dx},${y - dy} ${x + width + dx},${y - dy} ${x + width},${y}`} fill={c.top} />
      <polygon
        points={`${x + width},${y} ${x + width + dx},${y - dy} ${x + width + dx},${y + height - dy} ${x + width},${y + height}`}
        fill={c.side}
      />
      <line x1={x} y1={y} x2={x + width} y2={y} stroke="rgba(255,255,255,0.45)" strokeWidth={1} />
    </g>
  );
}

/** Horizontal 3D extruded prism bar for horizontal BarChart views. */
function IsoHorizBar3D({ x = 0, y = 0, width = 0, height = 0, tone = 'indigo' }: IsoShapeProps) {
  if (width <= 0 || height <= 0) return null;
  const c = ISO_3D[tone];
  const depth = Math.min(9, Math.max(4, height * 0.48));
  const dx = depth;
  const dy = depth * 0.55;
  return (
    <g className="llm-bar llm-bar-h">
      <rect x={x} y={y} width={width} height={height} rx={2} fill={c.front} />
      <polygon points={`${x},${y} ${x + dx},${y - dy} ${x + width + dx},${y - dy} ${x + width},${y}`} fill={c.top} />
      <polygon
        points={`${x + width},${y} ${x + width + dx},${y - dy} ${x + width + dx},${y + height - dy} ${x + width},${y + height}`}
        fill={c.side}
      />
      <line x1={x} y1={y} x2={x + width} y2={y} stroke="rgba(255,255,255,0.4)" strokeWidth={0.9} />
    </g>
  );
}

// ─── Shared Pieces ───────────────────────────────────────────────────────────

/** Dashed neutral line drawn across the plot when there is nothing (or one point) to draw a trend from. */
function PlaceholderLine({ points }: { points: number }) {
  const area = usePlotArea();
  if (!area) return null;
  const y = area.y + area.height * 0.55;
  return (
    <g data-testid="chart-placeholder">
      <line x1={area.x} x2={area.x + area.width} y1={y} y2={y} stroke={CHART_COLORS.placeholder} strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="6 5" />
      <text x={area.x + area.width / 2} y={y - 8} textAnchor="middle" fontSize={11} fill={CHART_COLORS.placeholder}>
        {placeholderLabel(points)}
      </text>
    </g>
  );
}

/** Standalone SVG placeholder for custom HTML pill/progress views when there are 0 data points. */
function EmptyPlotPlaceholder({ height, points }: { height: number; points: number }) {
  return (
    <svg width="100%" height={height} className="block" data-testid="chart-placeholder" role="img" aria-label={placeholderLabel(points)}>
      <line x1="16" x2="96%" y1={height * 0.52} y2={height * 0.52} stroke={CHART_COLORS.placeholder} strokeOpacity={0.65} strokeWidth={1.5} strokeDasharray="6 5" />
      <text x="50%" y={height * 0.52 - 10} textAnchor="middle" fontSize={11} fill={CHART_COLORS.placeholder}>
        {placeholderLabel(points)}
      </text>
    </svg>
  );
}

function Plot({ height, children }: { height: number; children: (width: number) => React.ReactElement }) {
  const [width, setWidth] = useState(0);
  return (
    <ResponsiveContainer width="100%" height={height} onResize={w => setWidth(w)}>
      {children(width)}
    </ResponsiveContainer>
  );
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | string | null;
  color?: string;
  payload?: Record<string, unknown>;
}

interface DarkPillTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<TooltipPayloadItem>;
  labelFormatter?: (label: string | number, payload?: ReadonlyArray<TooltipPayloadItem>) => string;
  valueFormatter?: (value: number | string | null | undefined, name: string, item: TooltipPayloadItem) => string;
}

function DarkPillTooltip({ active, label, payload, labelFormatter, valueFormatter }: DarkPillTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const heading = labelFormatter ? labelFormatter(label ?? '', payload) : String(label ?? '');
  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-sm">
      {heading && <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{heading}</div>}
      <div className="flex flex-col gap-1">
        {payload.map((entry, idx) => {
          const name = String(entry.name ?? '');
          const formatted = valueFormatter ? valueFormatter(entry.value, name, entry) : formatCount(Number(entry.value ?? 0));
          return (
            <div key={`${name}-${idx}`} className="flex items-center justify-between gap-4 tabular-nums">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="size-2 rounded-full" style={{ background: entry.color || PALETTE.indigo }} aria-hidden="true" />
                {name}
              </span>
              <span className="font-bold text-white">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ViewOption<T extends string> {
  key: T;
  label: string;
}

function ViewSwitch<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: ReadonlyArray<ViewOption<T>>;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-0.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-0.5"
    >
      {options.map(opt => {
        const active = opt.key === value;
        return (
          <button
            key={opt.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.key)}
            className={
              active
                ? 'cursor-pointer rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition-all dark:bg-indigo-600'
                : 'cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]'
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface LegendItem {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
}

function useHiddenSeries() {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setHidden(prev => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  return { hidden, toggle };
}

function SeriesLegend({ items, hidden, onToggle }: { items: LegendItem[]; hidden: ReadonlySet<string>; onToggle: (key: string) => void }) {
  return (
    <div className="llm-legend" role="group" aria-label="Series">
      {items.map(item => (
        <button key={item.key} type="button" className="llm-legend-btn" aria-pressed={!hidden.has(item.key)} onClick={() => onToggle(item.key)}>
          <span
            className="llm-legend-swatch"
            style={item.dashed ? { borderTop: `2px dashed ${item.color}`, height: 0, borderRadius: 0 } : { background: item.color }}
            aria-hidden="true"
          />
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Legend row, the plot (an image with a text summary for assistive tech) and the animation replay key. */
function ChartFrame({ label, summary, legend, animKey, children }: { label: string; summary: string; legend: React.ReactNode; animKey: number; children: React.ReactNode }) {
  const summaryId = useId();
  return (
    <>
      {legend}
      <div key={animKey} role="img" aria-label={label} aria-describedby={summaryId} className="llm-plot">
        {children}
      </div>
      <p id={summaryId} className="sr-only">{summary}</p>
    </>
  );
}

function timeAxisProps(rows: LlmTimeseriesBucket[], bucket: LlmBucket, width: number) {
  return {
    dataKey: 'bucket_start',
    ticks: pickTicks(rows.map(r => r.bucket_start), width - 90, TICK_LABEL_PX[bucket]),
    tickFormatter: (v: string) => formatBucketTick(v, bucket),
    interval: 0 as const,
    tick: AXIS_TICK,
    axisLine: false as const,
    tickLine: false,
  };
}

const motion = (animate: boolean, begin = 0) => ({
  isAnimationActive: animate,
  animationBegin: begin,
  animationDuration: CHART_MOTION.duration,
  animationEasing: CHART_MOTION.easing,
});

interface ChartCardProps<T> {
  eyebrow: string;
  title: string;
  tag?: string;
  controls?: React.ReactNode;
  index: number;
  height: number;
  query: UseQueryResult<T>;
  paused: boolean;
  children: (data: T, animKey: number) => React.ReactElement;
}

function ChartCard<T>({ eyebrow, title, tag, controls, index, height, query, paused, children }: ChartCardProps<T>) {
  let body: React.ReactNode;
  if (query.isError) {
    body = (
      <div className="llm-fade">
        <ErrorRetryBanner compact error={bannerError(query.error)} title={`${title} failed to load`} onRetry={paused ? undefined : async () => { await query.refetch(); }} />
      </div>
    );
  } else if (query.isLoading || !query.data) {
    body = (
      <div aria-busy="true">
        <div className="mb-2 h-7" />
        <div className="llm-skel w-full rounded-xl" style={{ height }} />
      </div>
    );
  } else {
    body = children(query.data, query.dataUpdatedAt);
  }
  return (
    <section className="llm-enter llm-lift" style={{ '--d': `${240 + index * 40}ms` } as React.CSSProperties}>
      <div className="llm-card h-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{eyebrow}</div>
            <div className="mt-0.5 flex items-center gap-2">
              <h2 className="m-0 text-[15px] font-bold tracking-tight text-[var(--text-primary)]">{title}</h2>
              {tag && (
                <span className="whitespace-nowrap rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {tag}
                </span>
              )}
            </div>
          </div>
          {controls}
        </div>
        {body}
      </div>
    </section>
  );
}

// ─── Card 1: Calls & Errors ──────────────────────────────────────────────────

interface TimeChartProps {
  rows: LlmTimeseriesBucket[];
  bucket: LlmBucket;
  height: number;
  animate: boolean;
  animKey: number;
}

function CallsChart({ rows, bucket, height, animate, animKey, view }: TimeChartProps & { view: CallsView }) {
  const { hidden, toggle } = useHiddenSeries();
  const sparse = rows.length < 2;
  const totalCalls = rows.reduce((n, r) => n + r.calls, 0);
  const totalErrors = rows.reduce((n, r) => n + r.errors, 0);
  const maxCalls = rows.reduce((m, r) => Math.max(m, r.calls), 0);

  return (
    <ChartFrame
      label="Calls and errors over time"
      summary={`${rows.length} ${bucket} buckets in UTC: ${formatCount(totalCalls)} calls, ${formatCount(totalErrors)} errors.`}
      animKey={animKey}
      legend={
        <SeriesLegend
          hidden={hidden}
          onToggle={toggle}
          items={[
            { key: 'calls', label: 'Calls', color: PALETTE.indigo },
            { key: 'errors', label: 'Errors', color: PALETTE.rose },
          ]}
        />
      }
    >
      <Plot height={height}>
        {width => {
          if (view === 'track') {
            return (
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }} barCategoryGap="32%">
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                <XAxis {...timeAxisProps(rows, bucket, width)} />
                <YAxis width={44} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                  content={({ active, label, payload }) => (
                    <DarkPillTooltip
                      active={active}
                      label={label}
                      payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                      labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                    />
                  )}
                />
                <Bar
                  className="llm-bar"
                  hide={hidden.has('calls')}
                  dataKey="calls"
                  name="Calls"
                  maxBarSize={10}
                  radius={[999, 999, 999, 999]}
                  background={{ fill: PALETTE.track, radius: 999 }}
                  {...motion(animate)}
                >
                  {rows.map((entry, idx) => (
                    <Cell
                      key={entry.bucket_start || idx}
                      fill={entry.calls === maxCalls && maxCalls > 0 ? PALETTE.indigo : PALETTE.indigoSoft}
                    />
                  ))}
                </Bar>
                <Bar
                  className="llm-bar"
                  hide={hidden.has('errors')}
                  dataKey="errors"
                  name="Errors"
                  maxBarSize={8}
                  radius={[999, 999, 999, 999]}
                  fill={PALETTE.rose}
                  {...motion(animate, 100)}
                />
                {sparse && <PlaceholderLine points={rows.length} />}
              </BarChart>
            );
          }

          if (view === '3d') {
            return (
              <BarChart data={rows} margin={{ top: 14, right: 20, left: 0, bottom: 0 }} barGap={6} barCategoryGap="24%">
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                <XAxis {...timeAxisProps(rows, bucket, width)} />
                <YAxis width={44} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                  content={({ active, label, payload }) => (
                    <DarkPillTooltip
                      active={active}
                      label={label}
                      payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                      labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                    />
                  )}
                />
                <Bar
                  hide={hidden.has('calls')}
                  dataKey="calls"
                  name="Calls"
                  maxBarSize={18}
                  fill={PALETTE.indigo}
                  shape={(p: unknown) => <IsoBar3D {...(p as IsoShapeProps)} tone="indigo" />}
                  {...motion(animate)}
                />
                <Bar
                  hide={hidden.has('errors')}
                  dataKey="errors"
                  name="Errors"
                  maxBarSize={14}
                  fill={PALETTE.rose}
                  shape={(p: unknown) => <IsoBar3D {...(p as IsoShapeProps)} tone="rose" />}
                  {...motion(animate, 100)}
                />
                {sparse && <PlaceholderLine points={rows.length} />}
              </BarChart>
            );
          }

          return (
            <BarChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }} barGap={4} barCategoryGap="24%">
              <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
              <XAxis {...timeAxisProps(rows, bucket, width)} />
              <YAxis width={44} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
              <Tooltip
                cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                content={({ active, label, payload }) => (
                  <DarkPillTooltip
                    active={active}
                    label={label}
                    payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                    labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                  />
                )}
              />
              <Bar className="llm-bar" hide={hidden.has('calls')} dataKey="calls" name="Calls" maxBarSize={14} radius={[999, 999, 0, 0]} fill={PALETTE.indigo} {...motion(animate)} />
              <Bar className="llm-bar" hide={hidden.has('errors')} dataKey="errors" name="Errors" maxBarSize={14} radius={[999, 999, 0, 0]} fill={PALETTE.lavender} {...motion(animate, 100)} />
              {sparse && <PlaceholderLine points={rows.length} />}
            </BarChart>
          );
        }}
      </Plot>
    </ChartFrame>
  );
}

// ─── Card 2: Cost & Tokens ───────────────────────────────────────────────────

function formatAggregateCost(cost: number | null | undefined, unpricedCalls?: number): string {
  if (cost === null || cost === undefined) return 'Unpriced';
  const base = formatUsd(cost);
  return unpricedCalls && unpricedCalls > 0 ? `${base} (+${formatCount(unpricedCalls)} unpriced)` : base;
}

function CostTokensChart({ rows, bucket, height, animate, animKey, view }: TimeChartProps & { view: CostView }) {
  const { hidden, toggle } = useHiddenSeries();
  const totalTokens = rows.reduce((n, r) => n + r.input_tokens + r.output_tokens, 0);
  const totalCalls = rows.reduce((n, r) => n + r.calls, 0);
  const totalUnpriced = rows.reduce((n, r) => n + (r.unpriced_calls ?? 0), 0);
  const allUnpriced = totalCalls > 0 && totalUnpriced >= totalCalls;
  const totalCost = rows.reduce((n, r) => n + (r.cost_usd ?? 0), 0);
  const costText = allUnpriced ? 'unpriced' : formatAggregateCost(totalCost, totalUnpriced);
  const maxCost = rows.reduce((m, r) => Math.max(m, r.cost_usd ?? 0), 0);

  const legendItems: LegendItem[] =
    view === 'pill'
      ? [{ key: 'cost', label: 'Cost (USD)', color: PALETTE.indigo }]
      : view === 'stacked'
        ? [
            { key: 'input', label: 'Input tokens', color: PALETTE.violet },
            { key: 'output', label: 'Output tokens', color: PALETTE.lavender },
          ]
        : [
            { key: 'input', label: 'Input tokens', color: PALETTE.indigoSoft },
            { key: 'output', label: 'Output tokens', color: PALETTE.lavender },
            { key: 'cost', label: 'Cost (USD)', color: PALETTE.rose },
          ];

  return (
    <ChartFrame
      label="Cost and tokens over time"
      summary={`${rows.length} ${bucket} buckets in UTC: ${formatCount(totalTokens)} tokens, ${costText} cost.`}
      animKey={animKey}
      legend={<SeriesLegend hidden={hidden} onToggle={toggle} items={legendItems} />}
    >
      <Plot height={height}>
        {width => {
          if (view === 'pill') {
            return (
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }} barCategoryGap="26%">
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                <XAxis {...timeAxisProps(rows, bucket, width)} />
                <YAxis width={60} domain={COST_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatUsd} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                  content={({ active, label, payload }) => (
                    <DarkPillTooltip
                      active={active}
                      label={label}
                      payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                      labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                      valueFormatter={(_, __, item) => {
                        const row = item.payload as unknown as LlmTimeseriesBucket | undefined;
                        return formatAggregateCost(row?.cost_usd, row?.unpriced_calls);
                      }}
                    />
                  )}
                />
                <Bar
                  hide={hidden.has('cost')}
                  dataKey="cost_usd"
                  name="Cost"
                  maxBarSize={26}
                  radius={[8, 8, 4, 4]}
                  background={{ fill: PALETTE.track, radius: 8 }}
                  {...motion(animate)}
                >
                  {rows.map((entry, idx) => (
                    <Cell
                      key={entry.bucket_start || idx}
                      fill={(entry.cost_usd ?? 0) === maxCost && maxCost > 0 ? PALETTE.indigo : PALETTE.indigoSoft}
                    />
                  ))}
                </Bar>
                {rows.length === 0 && <PlaceholderLine points={0} />}
              </BarChart>
            );
          }

          if (view === 'stacked') {
            return (
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }} barCategoryGap="26%">
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                <XAxis {...timeAxisProps(rows, bucket, width)} />
                <YAxis width={48} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                <Tooltip
                  cursor={{ fill: 'rgba(124, 58, 237, 0.06)', radius: 8 }}
                  content={({ active, label, payload }) => (
                    <DarkPillTooltip
                      active={active}
                      label={label}
                      payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                      labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                    />
                  )}
                />
                <Bar hide={hidden.has('input')} stackId="tokens" dataKey="input_tokens" name="Input tokens" maxBarSize={26} fill={PALETTE.violet} {...motion(animate)} />
                <Bar hide={hidden.has('output')} stackId="tokens" dataKey="output_tokens" name="Output tokens" maxBarSize={26} radius={[6, 6, 0, 0]} fill={PALETTE.lavender} {...motion(animate, 80)} />
                {rows.length === 0 && <PlaceholderLine points={0} />}
              </BarChart>
            );
          }

          if (view === '3d') {
            return (
              <ComposedChart data={rows} margin={{ top: 14, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                <XAxis {...timeAxisProps(rows, bucket, width)} />
                <YAxis yAxisId="tokens" width={44} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                <YAxis yAxisId="cost" orientation="right" width={64} domain={COST_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatUsd} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                  content={({ active, label, payload }) => (
                    <DarkPillTooltip
                      active={active}
                      label={label}
                      payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                      labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                      valueFormatter={(v, name, item) => {
                        if (name !== 'Cost') return formatCount(Number(v ?? 0));
                        const row = item.payload as unknown as LlmTimeseriesBucket | undefined;
                        return formatAggregateCost(row?.cost_usd, row?.unpriced_calls);
                      }}
                    />
                  )}
                />
                <Bar
                  hide={hidden.has('input')}
                  yAxisId="tokens"
                  stackId="tokens"
                  dataKey="input_tokens"
                  name="Input tokens"
                  maxBarSize={20}
                  fill={PALETTE.indigo}
                  shape={(p: unknown) => <IsoBar3D {...(p as IsoShapeProps)} tone="indigo" />}
                  {...motion(animate)}
                />
                <Bar
                  hide={hidden.has('output')}
                  yAxisId="tokens"
                  stackId="tokens"
                  dataKey="output_tokens"
                  name="Output tokens"
                  maxBarSize={20}
                  fill={PALETTE.purple}
                  shape={(p: unknown) => <IsoBar3D {...(p as IsoShapeProps)} tone="purple" />}
                  {...motion(animate, 60)}
                />
                <Line
                  hide={hidden.has('cost')}
                  yAxisId="cost"
                  dataKey="cost_usd"
                  name="Cost"
                  type="monotone"
                  stroke={PALETTE.rose}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: PALETTE.rose, stroke: '#fff', strokeWidth: 1.5 }}
                  activeDot={{ r: 5.5, fill: PALETTE.rose, stroke: '#fff', strokeWidth: 2 }}
                  {...motion(animate, 150)}
                />
                {rows.length === 0 && <PlaceholderLine points={0} />}
              </ComposedChart>
            );
          }

          return (
            <ComposedChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
              <XAxis {...timeAxisProps(rows, bucket, width)} />
              <YAxis yAxisId="tokens" width={44} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
              <YAxis yAxisId="cost" orientation="right" width={64} domain={COST_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatUsd} />
              <Tooltip
                cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                content={({ active, label, payload }) => (
                  <DarkPillTooltip
                    active={active}
                    label={label}
                    payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                    labelFormatter={l => formatBucketTooltip(String(l), bucket)}
                    valueFormatter={(v, name, item) => {
                      if (name !== 'Cost') return formatCount(Number(v ?? 0));
                      const row = item.payload as unknown as LlmTimeseriesBucket | undefined;
                      return formatAggregateCost(row?.cost_usd, row?.unpriced_calls);
                    }}
                  />
                )}
              />
              <Bar hide={hidden.has('input')} yAxisId="tokens" stackId="tokens" dataKey="input_tokens" name="Input tokens" maxBarSize={20} fill={PALETTE.indigoSoft} {...motion(animate)} />
              <Bar hide={hidden.has('output')} yAxisId="tokens" stackId="tokens" dataKey="output_tokens" name="Output tokens" maxBarSize={20} radius={[6, 6, 0, 0]} fill={PALETTE.lavender} {...motion(animate, 60)} />
              <Line
                hide={hidden.has('cost')}
                yAxisId="cost"
                dataKey="cost_usd"
                name="Cost"
                type="monotone"
                stroke={PALETTE.rose}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: PALETTE.rose, stroke: '#fff', strokeWidth: 1.5 }}
                activeDot={{ r: 5, fill: PALETTE.rose, stroke: '#fff', strokeWidth: 2 }}
                {...motion(animate, 150)}
              />
              {rows.length === 0 && <PlaceholderLine points={0} />}
            </ComposedChart>
          );
        }}
      </Plot>
    </ChartFrame>
  );
}

// ─── Card 3 & 4: Usage Breakdown ─────────────────────────────────────────────

interface UsageRow {
  key: string;
  label: string;
  calls: number;
  cost_usd: number | null;
  unpriced_calls?: number;
  provider?: string;
  input_tokens?: number;
  output_tokens?: number;
}

const usageSummary = (noun: string, rows: UsageRow[]) =>
  `${rows.length} ${noun}: ${rows.map(r => `${r.label} ${formatCount(r.calls)} calls, ${formatAggregateCost(r.cost_usd, r.unpriced_calls)}`).join('; ')}.`;

function ModelChart({ rows, noun, height, animate, animKey, view }: { rows: UsageRow[]; noun: string; height: number; animate: boolean; animKey: number; view: ModelView }) {
  const { hidden, toggle } = useHiddenSeries();

  if (view === 'split') {
    const totalTokensMax = Math.max(1, ...rows.map(r => (r.input_tokens ?? 0) + (r.output_tokens ?? 0)));
    return (
      <ChartFrame
        label="Input vs output token split by model"
        summary={usageSummary(noun, rows)}
        animKey={animKey}
        legend={
          <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] font-medium text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: PALETTE.indigo }} aria-hidden="true" />
              Input tokens
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: PALETTE.purple }} aria-hidden="true" />
              Output tokens
            </span>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyPlotPlaceholder height={height - 28} points={0} />
        ) : (
          <div className="flex flex-col justify-center gap-3.5 overflow-y-auto pr-1" style={{ minHeight: height - 28 }}>
            {rows.map(row => {
              const inTok = row.input_tokens ?? 0;
              const outTok = row.output_tokens ?? 0;
              const total = inTok + outTok;
              const barScale = (total / totalTokensMax) * 100;
              const inPct = total > 0 ? (inTok / total) * 100 : 0;
              const outPct = total > 0 ? (outTok / total) * 100 : 0;
              return (
                <div key={row.key} className="group flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-semibold text-[var(--text-primary)]">{row.label}</span>
                      {row.provider && (
                        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                          {row.provider}
                        </span>
                      )}
                    </div>
                    <div className="shrink-0 tabular-nums text-[11px] text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text-primary)]">{formatCompact(total)}</span> tok · {formatAggregateCost(row.cost_usd, row.unpriced_calls)}
                    </div>
                  </div>
                  <div
                    className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/70"
                    title={`${row.label}: ${formatCount(inTok)} in (${inPct.toFixed(0)}%) / ${formatCount(outTok)} out (${outPct.toFixed(0)}%)`}
                  >
                    <div className="flex h-full overflow-hidden rounded-full transition-all duration-500" style={{ width: `${Math.max(barScale, total > 0 ? 4 : 0)}%` }}>
                      <div style={{ width: `${inPct}%`, background: PALETTE.indigo }} />
                      <div style={{ width: `${outPct}%`, background: PALETTE.purple }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ChartFrame>
    );
  }

  if (view === 'ranked') {
    const maxCalls = Math.max(1, ...rows.map(r => r.calls));
    const totalCalls = Math.max(1, rows.reduce((s, r) => s + r.calls, 0));
    return (
      <ChartFrame label="Ranked model usage" summary={usageSummary(noun, rows)} animKey={animKey} legend={null}>
        {rows.length === 0 ? (
          <EmptyPlotPlaceholder height={height} points={0} />
        ) : (
          <div className="flex flex-col justify-center gap-3.5 overflow-y-auto pr-1" style={{ minHeight: height }}>
            {rows.map((row, idx) => {
              const widthPct = (row.calls / maxCalls) * 100;
              const sharePct = (row.calls / totalCalls) * 100;
              return (
                <div key={row.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-[var(--text-primary)]">{row.label}</span>
                    <span className="shrink-0 tabular-nums text-[11px] text-[var(--text-muted)]">
                      <span className="font-bold text-[var(--text-primary)]">{formatCount(row.calls)}</span> calls ({sharePct.toFixed(1)}%) · {formatAggregateCost(row.cost_usd, row.unpriced_calls)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/70">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(widthPct, 3)}%`,
                        background: idx === 0 ? `linear-gradient(90deg, ${PALETTE.indigo}, ${PALETTE.violet})` : PALETTE.indigoSoft,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ChartFrame>
    );
  }

  return (
    <ChartFrame
      label="Calls and cost by model"
      summary={usageSummary(noun, rows)}
      animKey={animKey}
      legend={
        <SeriesLegend
          hidden={hidden}
          onToggle={toggle}
          items={[
            { key: 'calls', label: 'Calls', color: PALETTE.indigo },
            { key: 'cost', label: 'Cost', color: PALETTE.purple },
          ]}
        />
      }
    >
      <Plot height={height}>
        {() => (
          <BarChart data={rows} margin={{ top: 8, right: 4, left: 16, bottom: 0 }} barGap={6} barCategoryGap="24%">
            <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
            <XAxis dataKey="key" interval={0} angle={-25} textAnchor="end" height={64} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={(k: string) => truncate(rows.find(r => r.key === k)?.label ?? k, 18)} />
            <YAxis yAxisId="calls" width={44} allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
            <YAxis yAxisId="cost" orientation="right" width={64} domain={COST_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatUsd} />
            <Tooltip
              cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
              content={({ active, label, payload }) => (
                <DarkPillTooltip
                  active={active}
                  label={label}
                  payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                  labelFormatter={(k, pl) => {
                    const row = pl?.[0]?.payload as UsageRow | undefined;
                    return row ? `${row.label}${row.provider ? ` · ${row.provider}` : ''}` : String(k);
                  }}
                  valueFormatter={(v, name, item) => {
                    if (name !== 'Cost') return formatCount(Number(v ?? 0));
                    const row = item.payload as unknown as UsageRow | undefined;
                    return formatAggregateCost(row?.cost_usd, row?.unpriced_calls);
                  }}
                />
              )}
            />
            <Bar
              className="llm-bar"
              hide={hidden.has('calls')}
              yAxisId="calls"
              dataKey="calls"
              name="Calls"
              maxBarSize={20}
              radius={[6, 6, 0, 0]}
              fill={PALETTE.indigo}
              shape={view === '3d' ? (p: unknown) => <IsoBar3D {...(p as IsoShapeProps)} tone="indigo" /> : undefined}
              {...motion(animate)}
            />
            <Bar
              className="llm-bar"
              hide={hidden.has('cost')}
              yAxisId="cost"
              dataKey="cost_usd"
              name="Cost"
              maxBarSize={20}
              radius={[6, 6, 0, 0]}
              fill={PALETTE.purple}
              shape={view === '3d' ? (p: unknown) => <IsoBar3D {...(p as IsoShapeProps)} tone="purple" /> : undefined}
              {...motion(animate, 80)}
            />
            {rows.length === 0 && <PlaceholderLine points={0} />}
          </BarChart>
        )}
      </Plot>
    </ChartFrame>
  );
}

function FeatureChart({ rows, noun, height, animate, animKey, view }: { rows: UsageRow[]; noun: string; height: number; animate: boolean; animKey: number; view: FeatureView }) {
  const { hidden, toggle } = useHiddenSeries();

  if (view === 'progress' || view === 'cost') {
    const sorted = view === 'cost' ? [...rows].sort((a, b) => (b.cost_usd ?? -1) - (a.cost_usd ?? -1)) : rows;
    const isCost = view === 'cost';

    return (
      <ChartFrame
        label="Calls and cost by feature"
        summary={usageSummary(noun, sorted)}
        animKey={animKey}
        legend={
          <SeriesLegend
            hidden={hidden}
            onToggle={toggle}
            items={[{ key: isCost ? 'cost' : 'calls', label: isCost ? 'Cost (USD)' : 'Calls', color: isCost ? PALETTE.purple : PALETTE.indigo }]}
          />
        }
      >
        <Plot height={height}>
          {width => {
            const labelWidth = Math.min(150, Math.max(84, Math.round(width * 0.3)));
            return (
              <BarChart layout="vertical" data={sorted} margin={{ top: 6, right: 16, left: 0, bottom: 0 }} barCategoryGap="30%">
                <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  allowDecimals={isCost}
                  domain={isCost ? COST_DOMAIN : COUNT_DOMAIN}
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={isCost ? formatUsd : formatCompact}
                />
                <YAxis
                  type="category"
                  dataKey="key"
                  width={labelWidth}
                  interval={0}
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(k: string) => truncate(sorted.find(r => r.key === k)?.label ?? k, Math.floor(labelWidth / 6.5))}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                  content={({ active, label, payload }) => (
                    <DarkPillTooltip
                      active={active}
                      label={label}
                      payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                      labelFormatter={(k, pl) => (pl?.[0]?.payload as UsageRow | undefined)?.label ?? String(k)}
                      valueFormatter={(v, name, item) => {
                        if (name !== 'Cost') return formatCount(Number(v ?? 0));
                        const row = item.payload as unknown as UsageRow | undefined;
                        return formatAggregateCost(row?.cost_usd, row?.unpriced_calls);
                      }}
                    />
                  )}
                />
                <Bar
                  className="llm-bar llm-bar-h"
                  hide={hidden.has(isCost ? 'cost' : 'calls')}
                  dataKey={isCost ? 'cost_usd' : 'calls'}
                  name={isCost ? 'Cost' : 'Calls'}
                  maxBarSize={10}
                  radius={[999, 999, 999, 999]}
                  background={{ fill: PALETTE.track, radius: 999 }}
                  {...motion(animate)}
                >
                  {sorted.map((entry, idx) => (
                    <Cell
                      key={entry.key || idx}
                      fill={idx === 0 ? PALETTE.indigo : idx === 1 ? PALETTE.violet : PALETTE.indigoSoft}
                    />
                  ))}
                </Bar>
                {sorted.length === 0 && <PlaceholderLine points={0} />}
              </BarChart>
            );
          }}
        </Plot>
      </ChartFrame>
    );
  }

  return (
    <ChartFrame
      label="Calls and cost by feature"
      summary={usageSummary(noun, rows)}
      animKey={animKey}
      legend={
        <SeriesLegend
          hidden={hidden}
          onToggle={toggle}
          items={[
            { key: 'calls', label: 'Calls', color: PALETTE.indigo },
            { key: 'cost', label: 'Cost', color: PALETTE.purple },
          ]}
        />
      }
    >
      <Plot height={height}>
        {width => {
          const labelWidth = Math.min(150, Math.max(84, Math.round(width * 0.3)));
          return (
            <BarChart layout="vertical" data={rows} margin={{ top: 4, right: 12, left: 0, bottom: 0 }} barGap={4} barCategoryGap="24%">
              <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
              <XAxis xAxisId="calls" type="number" allowDecimals={false} domain={COUNT_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
              <XAxis xAxisId="cost" type="number" orientation="top" domain={COST_DOMAIN} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={formatUsd} />
              <YAxis type="category" dataKey="key" width={labelWidth} interval={0} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={(k: string) => truncate(rows.find(r => r.key === k)?.label ?? k, Math.floor(labelWidth / 6.5))} />
              <Tooltip
                cursor={{ fill: 'rgba(99, 102, 241, 0.06)', radius: 8 }}
                content={({ active, label, payload }) => (
                  <DarkPillTooltip
                    active={active}
                    label={label}
                    payload={payload as unknown as ReadonlyArray<TooltipPayloadItem>}
                    labelFormatter={(k, pl) => (pl?.[0]?.payload as UsageRow | undefined)?.label ?? String(k)}
                    valueFormatter={(v, name, item) => {
                      if (name !== 'Cost') return formatCount(Number(v ?? 0));
                      const row = item.payload as unknown as UsageRow | undefined;
                      return formatAggregateCost(row?.cost_usd, row?.unpriced_calls);
                    }}
                  />
                )}
              />
              <Bar
                className="llm-bar llm-bar-h"
                hide={hidden.has('calls')}
                xAxisId="calls"
                dataKey="calls"
                name="Calls"
                maxBarSize={12}
                radius={[0, 6, 6, 0]}
                fill={PALETTE.indigo}
                shape={view === '3d' ? (p: unknown) => <IsoHorizBar3D {...(p as IsoShapeProps)} tone="indigo" /> : undefined}
                {...motion(animate)}
              />
              <Bar
                className="llm-bar llm-bar-h"
                hide={hidden.has('cost')}
                xAxisId="cost"
                dataKey="cost_usd"
                name="Cost"
                maxBarSize={12}
                radius={[0, 6, 6, 0]}
                fill={PALETTE.purple}
                shape={view === '3d' ? (p: unknown) => <IsoHorizBar3D {...(p as IsoShapeProps)} tone="purple" /> : undefined}
                {...motion(animate, 80)}
              />
              {rows.length === 0 && <PlaceholderLine points={0} />}
            </BarChart>
          );
        }}
      </Plot>
    </ChartFrame>
  );
}

// ─── Section ─────────────────────────────────────────────────────────────────

function topUsage<T extends { calls: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.calls - a.calls).slice(0, TOP_N);
}

function topTag(total: number): string | undefined {
  return total > TOP_N ? `Top ${TOP_N} of ${total}` : undefined;
}

export interface LlmChartsProps {
  bucket: LlmBucket;
  timeseries: UseQueryResult<LlmTimeseries>;
  byModel: UseQueryResult<{ items: LlmModelUsage[] }>;
  byFeature: UseQueryResult<{ items: LlmFeatureUsage[] }>;
  paused?: boolean;
}

export function LlmCharts({ bucket, timeseries, byModel, byFeature, paused = false }: LlmChartsProps) {
  const height = useBreakpoint() === 'mobile' ? 240 : 300;
  const animate = !usePrefersReducedMotion();

  const [callsView, setCallsView] = useState<CallsView>('track');
  const [costView, setCostView] = useState<CostView>('combo');
  const [modelView, setModelView] = useState<ModelView>('grouped');
  const [featureView, setFeatureView] = useState<FeatureView>('progress');

  const all3d = callsView === '3d' && costView === '3d' && modelView === '3d' && featureView === '3d';
  const setDimension = (mode: '2d' | '3d') => {
    if (mode === '3d') {
      setCallsView('3d');
      setCostView('3d');
      setModelView('3d');
      setFeatureView('3d');
    } else {
      setCallsView('track');
      setCostView('combo');
      setModelView('grouped');
      setFeatureView('progress');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Visualizations
        </span>
        <div
          role="group"
          aria-label="Chart dimension mode"
          className="inline-flex items-center gap-0.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-0.5 shadow-2xs"
        >
          <button
            type="button"
            aria-pressed={!all3d}
            onClick={() => setDimension('2d')}
            className={
              !all3d
                ? 'cursor-pointer rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white shadow-xs transition-all dark:bg-indigo-600'
                : 'cursor-pointer rounded-lg px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]'
            }
          >
            2D Analytics
          </button>
          <button
            type="button"
            aria-pressed={all3d}
            onClick={() => setDimension('3d')}
            className={
              all3d
                ? 'cursor-pointer rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1 text-[11px] font-semibold text-white shadow-xs transition-all'
                : 'cursor-pointer rounded-lg px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]'
            }
          >
            3D Isometric
          </button>
        </div>
      </div>

      <div className="llm-charts">
      <ChartCard
        eyebrow="Activity"
        title="Calls & errors over time"
        tag="UTC"
        index={0}
        height={height}
        query={timeseries}
        paused={paused}
        controls={
          <ViewSwitch
            ariaLabel="Calls chart view"
            value={callsView}
            onChange={setCallsView}
            options={[
              { key: 'track', label: 'Track' },
              { key: 'grouped', label: 'Grouped' },
              { key: '3d', label: '3D' },
            ]}
          />
        }
      >
        {(data, animKey) => <CallsChart rows={data.buckets} bucket={bucket} height={height} animate={animate} animKey={animKey} view={callsView} />}
      </ChartCard>

      <ChartCard
        eyebrow="Spend & Volume"
        title="Cost & tokens over time"
        tag="UTC"
        index={1}
        height={height}
        query={timeseries}
        paused={paused}
        controls={
          <ViewSwitch
            ariaLabel="Cost and tokens chart view"
            value={costView}
            onChange={setCostView}
            options={[
              { key: 'combo', label: 'Combo' },
              { key: 'stacked', label: 'Stacked' },
              { key: 'pill', label: 'Pills' },
              { key: '3d', label: '3D' },
            ]}
          />
        }
      >
        {(data, animKey) => <CostTokensChart rows={data.buckets} bucket={bucket} height={height} animate={animate} animKey={animKey} view={costView} />}
      </ChartCard>

      <ChartCard
        eyebrow="Statistics"
        title="Usage by model"
        index={2}
        height={height}
        query={byModel}
        paused={paused}
        tag={byModel.data && topTag(byModel.data.items.length)}
        controls={
          <ViewSwitch
            ariaLabel="Model usage view"
            value={modelView}
            onChange={setModelView}
            options={[
              { key: 'grouped', label: 'Grouped' },
              { key: 'split', label: 'Split' },
              { key: 'ranked', label: 'Ranked' },
              { key: '3d', label: '3D' },
            ]}
          />
        }
      >
        {(data, animKey) => {
          const top = topUsage(data.items);
          const rows: UsageRow[] = top.map(m => ({
            key: `${m.provider}/${m.model}`,
            label: top.filter(o => o.model === m.model).length > 1 ? `${m.model} (${m.provider})` : m.model,
            provider: m.provider,
            calls: m.calls,
            cost_usd: m.cost_usd,
            unpriced_calls: m.unpriced_calls,
            input_tokens: m.input_tokens,
            output_tokens: m.output_tokens,
          }));
          return <ModelChart rows={rows} noun="models" height={height} animate={animate} animKey={animKey} view={modelView} />;
        }}
      </ChartCard>

      <ChartCard
        eyebrow="Distribution"
        title="Usage by feature"
        index={3}
        height={height}
        query={byFeature}
        paused={paused}
        tag={byFeature.data && topTag(byFeature.data.items.length)}
        controls={
          <ViewSwitch
            ariaLabel="Feature usage view"
            value={featureView}
            onChange={setFeatureView}
            options={[
              { key: 'progress', label: 'Progress' },
              { key: 'dual', label: 'Dual' },
              { key: 'cost', label: 'Cost' },
              { key: '3d', label: '3D' },
            ]}
          />
        }
      >
        {(data, animKey) => {
          const rows: UsageRow[] = topUsage(data.items).map(f => ({
            key: f.feature,
            label: f.feature,
            calls: f.calls,
            cost_usd: f.cost_usd,
            unpriced_calls: f.unpriced_calls,
          }));
          return <FeatureChart rows={rows} noun="features" height={height} animate={animate} animKey={animKey} view={featureView} />;
        }}
      </ChartCard>
      </div>
    </div>
  );
}
