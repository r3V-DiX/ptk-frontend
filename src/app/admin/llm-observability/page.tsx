// Path: src/app/admin/llm-observability/page.tsx
// Platform Admin — LLM usage, cost, error and latency observability.

'use client';

import { useCallback, useMemo, useState } from 'react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import {
  isValidTraceId,
  useDebouncedValue,
  useLlmByFeature,
  useLlmByModel,
  useLlmSpans,
  useLlmSummary,
  useLlmTimeseries,
  useRateLimit,
} from '@/features/platform-admin/hooks/use-llm-observability';
import type { LlmBucket, LlmSortDir, LlmSpanSortBy } from '@/features/platform-admin/types';
import { LlmCharts } from './_components/LlmCharts';
import { LlmHeader } from './_components/LlmHeader';
import { LlmKpiCards } from './_components/LlmKpiCards';
import {
  ALL,
  LlmSpansTable,
  NO_FILTERS,
  SPANS_PAGE_SIZE,
  filterOptions,
  isCostStatus,
  isSpanStatus,
  parseNonNegInt,
  parseNonNegNumber,
  type SpanFilters,
} from './_components/LlmSpansTable';
import { LlmTraceDrawer } from './_components/LlmTraceDrawer';
import { DEFAULT_RANGE, bucketForRange, rangeWindow, type RangeKey } from './_lib/chart-utils';

const orUndefined = (value: string) => (value === ALL ? undefined : value);
const QUERY_DEBOUNCE_MS = 300;

function validRangePair(lo: number | undefined, hi: number | undefined): [number | undefined, number | undefined] {
  if (lo !== undefined && hi !== undefined && lo > hi) return [undefined, undefined];
  return [lo, hi];
}

function resolveSpansTimeRange(filters: SpanFilters, dashboardRange: { from: string; to: string }, anchor: number): { from: string; to: string } {
  if (filters.datePreset === 'dashboard') return dashboardRange;
  if (filters.datePreset === 'custom') {
    const f = filters.fromLocal ? Date.parse(filters.fromLocal) : NaN;
    const t = filters.toLocal ? Date.parse(filters.toLocal) : NaN;
    if (Number.isFinite(f) && Number.isFinite(t) && f < t) {
      return { from: new Date(f).toISOString(), to: new Date(t).toISOString() };
    }
    return dashboardRange;
  }
  return rangeWindow(filters.datePreset, anchor);
}

export default function AdminLlmObservabilityPage() {
  useSetBreadcrumb('llm-observability', 'LLM Observability');

  const [range, setRange] = useState<RangeKey>(DEFAULT_RANGE);
  const [bucket, setBucket] = useState<LlmBucket>('day');
  // The window ends at the moment it was chosen or refreshed, so query keys stay stable between renders.
  const [anchor, setAnchor] = useState(() => Date.now());
  const [filters, setFilters] = useState<SpanFilters>(NO_FILTERS);
  const [sortBy, setSortBy] = useState<LlmSpanSortBy>('started_at');
  const [sortDir, setSortDir] = useState<LlmSortDir>('desc');
  const [page, setPage] = useState(0);
  const [openTrace, setOpenTrace] = useState<{ traceId: string; trigger: HTMLElement | null } | null>(null);

  // Controls respond at once; the requests follow after a short quiet period, so rapid clicks cannot flood the API.
  const wanted = useMemo(() => ({ timeRange: rangeWindow(range, anchor), bucket, filters, sortBy, sortDir, page }), [range, anchor, bucket, filters, sortBy, sortDir, page]);
  const sent = useDebouncedValue(wanted, QUERY_DEBOUNCE_MS);
  const trimmedSearch = sent.filters.search.trim();

  const spansTimeRange = resolveSpansTimeRange(sent.filters, sent.timeRange, anchor);
  const [minCost, maxCost] = validRangePair(parseNonNegNumber(sent.filters.minCost), parseNonNegNumber(sent.filters.maxCost));
  const [minTotalTokens, maxTotalTokens] = validRangePair(parseNonNegInt(sent.filters.minTotalTokens), parseNonNegInt(sent.filters.maxTotalTokens));
  const [minInputTokens, maxInputTokens] = validRangePair(parseNonNegInt(sent.filters.minInputTokens), parseNonNegInt(sent.filters.maxInputTokens));
  const [minOutputTokens, maxOutputTokens] = validRangePair(parseNonNegInt(sent.filters.minOutputTokens), parseNonNegInt(sent.filters.maxOutputTokens));
  const [minLatencyMs, maxLatencyMs] = validRangePair(parseNonNegInt(sent.filters.minLatencyMs), parseNonNegInt(sent.filters.maxLatencyMs));

  // One range (`sent.timeRange`) drives every query; only the table adds its own filters and page.
  const summary = useLlmSummary(sent.timeRange);
  const timeseries = useLlmTimeseries({ ...sent.timeRange, bucket: sent.bucket });
  const byModel = useLlmByModel(sent.timeRange);
  const byFeature = useLlmByFeature(sent.timeRange);
  const spans = useLlmSpans({
    ...spansTimeRange,
    model: orUndefined(sent.filters.model),
    provider: orUndefined(sent.filters.provider),
    feature: orUndefined(sent.filters.feature),
    operation_type: orUndefined(sent.filters.operation),
    status: isSpanStatus(sent.filters.status) ? sent.filters.status : undefined,
    cost_status: isCostStatus(sent.filters.costStatus) ? sent.filters.costStatus : undefined,
    min_cost: minCost,
    max_cost: maxCost,
    min_total_tokens: minTotalTokens,
    max_total_tokens: maxTotalTokens,
    min_input_tokens: minInputTokens,
    max_input_tokens: maxInputTokens,
    min_output_tokens: minOutputTokens,
    max_output_tokens: maxOutputTokens,
    min_latency_ms: minLatencyMs,
    max_latency_ms: maxLatencyMs,
    search: trimmedSearch ? trimmedSearch : undefined,
    sort_by: sent.sortBy !== 'started_at' || sent.sortDir !== 'desc' ? sent.sortBy : undefined,
    sort_dir: sent.sortBy !== 'started_at' || sent.sortDir !== 'desc' ? sent.sortDir : undefined,
    limit: SPANS_PAGE_SIZE,
    offset: sent.page * SPANS_PAGE_SIZE,
  });

  const queries = [summary, timeseries, byModel, byFeature, spans];
  const isLoading = queries.every(q => q.isLoading);
  const isFetching = queries.some(q => q.isFetching);
  // While a 429's Retry-After is running nothing may be sent; the user retries after it elapses.
  const { active: paused } = useRateLimit(queries);

  const handleRangeChange = (next: RangeKey) => {
    setRange(next);
    setBucket(current => bucketForRange(next, current));
    setAnchor(Date.now());
    setPage(0);
  };
  const handleFiltersChange = (next: SpanFilters) => {
    setFilters(next);
    setPage(0);
  };
  const handleSortChange = (nextCol: LlmSpanSortBy, explicitDir?: LlmSortDir) => {
    if (explicitDir) {
      setSortBy(nextCol);
      setSortDir(explicitDir);
    } else if (nextCol === sortBy) {
      setSortDir(d => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(nextCol);
      setSortDir('desc');
    }
    setPage(0);
  };
  const closeTrace = useCallback(() => setOpenTrace(null), []);

  return (
    <div className="llm-page">
      <style>{PAGE_CSS}</style>
      <div role="status" aria-live="polite" className="sr-only">
        {isLoading ? 'Loading LLM observability data' : ''}
      </div>

      <div className="llm-cq">
        <LlmHeader
          range={range}
          bucket={bucket}
          isLoading={isLoading}
          isFetching={isFetching}
          paused={paused}
          onRangeChange={handleRangeChange}
          onBucketChange={setBucket}
          onRefresh={() => setAnchor(Date.now())}
        />

        <LlmKpiCards query={summary} paused={paused} />

        <LlmCharts bucket={bucket} timeseries={timeseries} byModel={byModel} byFeature={byFeature} paused={paused} />

        <LlmSpansTable
          query={spans}
          page={page}
          filters={filters}
          sortBy={sortBy}
          sortDir={sortDir}
          modelOptions={filterOptions(byModel.data?.items.map(m => m.model), filters.model)}
          providerOptions={filterOptions(byModel.data?.items.map(m => m.provider), filters.provider)}
          featureOptions={filterOptions(byFeature.data?.items.map(f => f.feature), filters.feature)}
          operationOptions={filterOptions(spans.data?.items.map(s => s.operation_type), filters.operation)}
          selectedTraceId={openTrace?.traceId ?? null}
          paused={paused}
          onFiltersChange={handleFiltersChange}
          onSortChange={handleSortChange}
          onPageChange={setPage}
          onOpenTrace={(traceId, trigger) => {
            if (isValidTraceId(traceId) && !paused) setOpenTrace({ traceId, trigger });
          }}
        />
      </div>

      {/* Outside .llm-cq: container queries contain fixed descendants, which would clip the drawer. */}
      <LlmTraceDrawer traceId={openTrace?.traceId ?? null} trigger={openTrace?.trigger ?? null} onClose={closeTrace} />
    </div>
  );
}

// Scoped to this page (llm- prefix) and built on app tokens only. The admin shell pins light surface tokens, so every colour derives from them.
// Only transform and opacity animate (plus colour on row hover); all motion sits behind no-preference.
const PAGE_CSS = `
.llm-page{min-width:0;padding-bottom:40px;
  --llm-c1:var(--accent-primary);
  --llm-c2:color-mix(in srgb,var(--accent-primary) 45%,var(--bg-card));
  --llm-err:var(--danger);--llm-ink:var(--text-primary);--llm-grid:var(--border-default);--llm-axis:var(--text-muted);--llm-ph:var(--text-muted)}
.llm-cq{container:llm / inline-size;display:flex;flex-direction:column;gap:20px;min-width:0}

.llm-kpis{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
@container llm (min-width:420px){
  .llm-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .llm-kpis > :last-child{grid-column:1 / -1}
}
@container llm (min-width:700px){
  .llm-kpis{grid-template-columns:repeat(6,minmax(0,1fr))}
  .llm-kpis > *{grid-column:span 2}
  .llm-kpis > :nth-child(n+4){grid-column:span 3}
}
@container llm (min-width:1100px){
  .llm-kpis{grid-template-columns:repeat(5,minmax(0,1fr))}
  .llm-kpis > *,.llm-kpis > :nth-child(n+4){grid-column:span 1}
}
.llm-charts{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@container llm (min-width:900px){.llm-charts{grid-template-columns:repeat(2,minmax(0,1fr))}}
.llm-charts > *{min-width:0}

.llm-seg-pill{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px) / var(--n));border-radius:.5rem;background:var(--bg-card);border:1px solid var(--border-subtle);box-shadow:var(--shadow-xs);transform:translateX(calc(var(--idx) * 100%))}
.llm-seg-btn{position:relative;z-index:1;padding:6px 12px;border:0;border-radius:.5rem;background:transparent;font-size:12px;font-weight:700;color:var(--text-muted);cursor:pointer;white-space:nowrap}
.llm-seg-btn:hover:not(:disabled){color:var(--text-primary)}
.llm-seg-btn[aria-pressed="true"]{color:var(--text-primary)}
.llm-seg-btn:disabled{cursor:not-allowed}
.llm-seg-btn[data-unavailable]{opacity:.4}
.llm-seg-btn:focus-visible,.llm-legend-btn:focus-visible,.llm-select:focus-visible,.llm-press:focus-visible{outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--accent-primary) 35%,transparent)}

.llm-legend{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;min-height:28px}
.llm-legend-btn{display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border:1px solid transparent;border-radius:8px;background:transparent;font-size:11px;font-weight:600;color:var(--text-secondary);cursor:pointer}
.llm-legend-btn:hover{background:var(--bg-hover)}
.llm-legend-btn[aria-pressed="false"]{opacity:.35}
.llm-legend-swatch{display:inline-block;width:10px;height:10px;border-radius:3px}

.llm-skel{position:relative;overflow:hidden;background:var(--bg-elevated)}
.llm-sweep{display:none}
.llm-bar{transform-box:fill-box;transform-origin:50% 100%}
.llm-bar-h{transform-origin:0 50%}

.llm-row{position:relative}
.llm-row:hover,.llm-row[data-selected]{background:var(--bg-hover)}
.llm-row > td:first-child{position:relative}
.llm-row > td:first-child::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--accent-primary);transform:scaleY(0)}
.llm-row:hover > td:first-child::before,.llm-row[data-selected] > td:first-child::before{transform:scaleY(1)}

.llm-drawer-root{position:fixed;inset:0;z-index:var(--z-modal);display:flex;justify-content:flex-end}
.llm-backdrop{position:absolute;inset:0;background:var(--bg-overlay)}
.llm-drawer{position:relative;display:flex;flex-direction:column;width:560px;max-width:100vw;height:100%;outline:none}
.llm-tl{margin:0 0 12px;padding:12px;border:1px solid var(--border-default);border-radius:12px;background:var(--bg-card)}
.llm-tl-track{position:relative;height:6px;margin-top:10px;border-radius:3px;background:var(--bg-elevated)}
.llm-tl-bar{position:absolute;top:0;bottom:0;border-radius:3px;transform-origin:left}

@media (prefers-reduced-motion: no-preference){
  @keyframes llm-enter{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:none}}
  @keyframes llm-fade{from{opacity:0}to{opacity:1}}
  @keyframes llm-pop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
  @keyframes llm-grow{from{transform:scaleX(0)}to{transform:none}}
  @keyframes llm-sweep{0%{transform:scaleX(0);opacity:1}60%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
  @keyframes llm-shimmer{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
  @keyframes llm-bar-v{from{transform:scaleY(0)}to{transform:none}}
  @keyframes llm-bar-h{from{transform:scaleX(0)}to{transform:none}}
  @keyframes llm-drawer-in{from{transform:translateX(100%)}to{transform:none}}
  @keyframes llm-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  @keyframes llm-tip{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

  .llm-enter{animation:llm-enter 520ms cubic-bezier(.22,1,.36,1) backwards;animation-delay:var(--d,0ms)}
  .llm-fade{animation:llm-fade 260ms cubic-bezier(.4,0,.2,1) backwards}
  .llm-pop{animation:llm-pop 320ms cubic-bezier(.22,1,.36,1) backwards;animation-delay:var(--d,0ms)}
  .llm-sub{animation:llm-fade 320ms cubic-bezier(.4,0,.2,1) 700ms backwards}
  .llm-swap{display:inline-block;animation:llm-fade 320ms cubic-bezier(.4,0,.2,1) backwards}
  .llm-sweep{display:block;position:absolute;left:0;right:0;bottom:-7px;height:2px;border-radius:2px;background:var(--accent-primary);transform-origin:left;animation:llm-sweep 900ms cubic-bezier(.4,0,.2,1) both}

  .llm-skel::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--text-primary) 7%,transparent),transparent);animation:llm-shimmer 1.4s linear infinite}

  .llm-card{transition:transform 220ms cubic-bezier(.4,0,.2,1),border-color 220ms cubic-bezier(.4,0,.2,1),box-shadow 220ms cubic-bezier(.4,0,.2,1)}
  .llm-lift:hover > .llm-card{transform:translateY(-2px)}
  .llm-lift:hover > .llm-card{border-color:color-mix(in srgb,var(--accent-primary) 40%,var(--border-default));box-shadow:0 0 0 3px color-mix(in srgb,var(--accent-primary) 12%,transparent),var(--shadow-card)}

  .llm-seg-pill{transition:transform 260ms cubic-bezier(.4,0,.2,1)}
  .llm-seg-btn{transition:color 180ms cubic-bezier(.4,0,.2,1)}
  .llm-legend-btn{transition:opacity 180ms cubic-bezier(.4,0,.2,1),background-color 150ms cubic-bezier(.4,0,.2,1)}
  .llm-press{transition:transform 120ms cubic-bezier(.4,0,.2,1),background-color 150ms cubic-bezier(.4,0,.2,1)}
  .llm-press:active:not(:disabled){transform:scale(.95)}

  .llm-plot .recharts-area-area{animation:llm-rise 700ms cubic-bezier(.22,1,.36,1) backwards}
  .llm-plot .llm-dot{transform-box:fill-box;transform-origin:center;animation:llm-pop 260ms cubic-bezier(.22,1,.36,1) 800ms backwards}
  .llm-plot .recharts-default-tooltip{animation:llm-tip 150ms cubic-bezier(.22,1,.36,1)}
  .llm-bar{animation:llm-bar-v 800ms cubic-bezier(.22,1,.36,1) backwards;animation-delay:calc(var(--i,0) * 30ms + 80ms);transition:opacity 180ms cubic-bezier(.4,0,.2,1)}
  .llm-bar-h{animation-name:llm-bar-h}
  .llm-plot:has(.llm-bar:hover) .llm-bar:not(:hover){opacity:.55}

  .llm-row{animation:llm-fade 260ms cubic-bezier(.4,0,.2,1) backwards;animation-delay:calc(var(--i,0) * 20ms);transition:background-color 150ms cubic-bezier(.4,0,.2,1)}
  .llm-row > td:first-child::before{transition:transform 150ms cubic-bezier(.4,0,.2,1)}

  .llm-backdrop{animation:llm-fade 220ms cubic-bezier(.4,0,.2,1)}
  .llm-drawer{animation:llm-drawer-in 320ms cubic-bezier(.22,1,.36,1)}
  .llm-tl{animation:llm-enter 420ms cubic-bezier(.22,1,.36,1) backwards;animation-delay:var(--d,0ms)}
  .llm-tl-bar{animation:llm-grow 600ms cubic-bezier(.22,1,.36,1) backwards;animation-delay:calc(var(--d,0ms) + 160ms)}
}
`;
