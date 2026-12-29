'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { bannerError, isValidTraceId } from '@/features/platform-admin/hooks/use-llm-observability';
import type {
  LlmCostStatus,
  LlmSortDir,
  LlmSpan,
  LlmSpanSortBy,
  LlmSpanStatus,
  LlmSpansPage,
} from '@/features/platform-admin/types';
import { formatCompact, formatCount, formatLatency, formatLocalDateTime, formatUsd } from '../_lib/chart-utils';

export const SPANS_PAGE_SIZE = 25;
export const ALL = 'ALL';

export type TableDatePreset = 'dashboard' | '24h' | '7d' | '30d' | '90d' | 'custom';

export interface SpanFilters {
  model: string;
  provider: string;
  feature: string;
  operation: string;
  status: string;
  costStatus: string;
  minCost: string;
  maxCost: string;
  minTotalTokens: string;
  maxTotalTokens: string;
  minInputTokens: string;
  maxInputTokens: string;
  minOutputTokens: string;
  maxOutputTokens: string;
  minLatencyMs: string;
  maxLatencyMs: string;
  datePreset: TableDatePreset;
  fromLocal: string;
  toLocal: string;
  search: string;
}

export const NO_FILTERS: SpanFilters = {
  model: ALL,
  provider: ALL,
  feature: ALL,
  operation: ALL,
  status: ALL,
  costStatus: ALL,
  minCost: '',
  maxCost: '',
  minTotalTokens: '',
  maxTotalTokens: '',
  minInputTokens: '',
  maxInputTokens: '',
  minOutputTokens: '',
  maxOutputTokens: '',
  minLatencyMs: '',
  maxLatencyMs: '',
  datePreset: 'dashboard',
  fromLocal: '',
  toLocal: '',
  search: '',
};

/** Sorted, de-duplicated filter values; the active selection is always kept so the select never goes blank. */
export function filterOptions(values: readonly string[] | undefined, selected: string): string[] {
  return [...new Set([...(values ?? []), ...(selected === ALL ? [] : [selected])])].sort();
}

export function isSpanStatus(value: string): value is LlmSpanStatus {
  return value === 'ok' || value === 'error';
}

export function isCostStatus(value: string): value is LlmCostStatus {
  return value === 'priced' || value === 'unpriced';
}

export function parseNonNegNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseNonNegInt(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

export function validateSpanFilters(f: SpanFilters): string[] {
  const errors: string[] = [];
  const checkPair = (label: string, lo: number | undefined, hi: number | undefined) => {
    if (lo !== undefined && hi !== undefined && lo > hi) {
      errors.push(`${label}: minimum cannot exceed maximum`);
    }
  };
  checkPair('Cost', parseNonNegNumber(f.minCost), parseNonNegNumber(f.maxCost));
  checkPair('Total tokens', parseNonNegInt(f.minTotalTokens), parseNonNegInt(f.maxTotalTokens));
  checkPair('Input tokens', parseNonNegInt(f.minInputTokens), parseNonNegInt(f.maxInputTokens));
  checkPair('Output tokens', parseNonNegInt(f.minOutputTokens), parseNonNegInt(f.maxOutputTokens));
  checkPair('Latency', parseNonNegInt(f.minLatencyMs), parseNonNegInt(f.maxLatencyMs));

  if (f.datePreset === 'custom' && (f.fromLocal || f.toLocal)) {
    if (!f.fromLocal || !f.toLocal) {
      errors.push('Date range: both From and To are required');
    } else if (Date.parse(f.fromLocal) >= Date.parse(f.toLocal)) {
      errors.push('Date range: From must be earlier than To');
    }
  }
  return errors;
}

export interface LlmSpansTableProps {
  query: UseQueryResult<LlmSpansPage>;
  page: number;
  filters: SpanFilters;
  sortBy: LlmSpanSortBy;
  sortDir: LlmSortDir;
  modelOptions: string[];
  providerOptions: string[];
  featureOptions: string[];
  operationOptions: string[];
  selectedTraceId: string | null;
  /** A 429 is active: filters, paging, rows and Retry are inert until it elapses. */
  paused?: boolean;
  onFiltersChange: (filters: SpanFilters) => void;
  onSortChange: (sortBy: LlmSpanSortBy, sortDir?: LlmSortDir) => void;
  onPageChange: (page: number) => void;
  onOpenTrace: (traceId: string, trigger: HTMLElement | null) => void;
}

const HEADERS: ReadonlyArray<{ label: string; right?: boolean; sortKey?: LlmSpanSortBy }> = [
  { label: 'Time', sortKey: 'started_at' },
  { label: 'Feature', sortKey: 'feature' },
  { label: 'Operation', sortKey: 'operation_type' },
  { label: 'Model / Provider', sortKey: 'model' },
  { label: 'Tokens', right: true, sortKey: 'total_tokens' },
  { label: 'Cost', right: true, sortKey: 'estimated_cost_usd' },
  { label: 'Latency', right: true, sortKey: 'latency_ms' },
  { label: 'Status', sortKey: 'status' },
  { label: 'Trace ID' },
];

const SORT_PRESETS: ReadonlyArray<{ value: string; label: string; sortBy: LlmSpanSortBy; sortDir: LlmSortDir }> = [
  { value: 'started_at:desc', label: 'Newest first', sortBy: 'started_at', sortDir: 'desc' },
  { value: 'started_at:asc', label: 'Oldest first', sortBy: 'started_at', sortDir: 'asc' },
  { value: 'estimated_cost_usd:desc', label: 'Highest cost', sortBy: 'estimated_cost_usd', sortDir: 'desc' },
  { value: 'estimated_cost_usd:asc', label: 'Lowest cost', sortBy: 'estimated_cost_usd', sortDir: 'asc' },
  { value: 'latency_ms:desc', label: 'Highest latency', sortBy: 'latency_ms', sortDir: 'desc' },
  { value: 'latency_ms:asc', label: 'Lowest latency', sortBy: 'latency_ms', sortDir: 'asc' },
  { value: 'total_tokens:desc', label: 'Most tokens', sortBy: 'total_tokens', sortDir: 'desc' },
  { value: 'total_tokens:asc', label: 'Fewest tokens', sortBy: 'total_tokens', sortDir: 'asc' },
];

interface FilterSelectProps {
  label: string;
  allLabel: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  disabled: boolean;
  onChange: (value: string) => void;
}

function FilterSelect({ label, allLabel, value, options, disabled, onChange }: FilterSelectProps) {
  return (
    <div className="relative inline-flex items-center">
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        className="llm-select cursor-pointer appearance-none rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] py-2 pl-3 pr-8 text-xs text-[var(--text-primary)] shadow-2xs outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value={ALL}>{allLabel}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-2.5 text-[var(--text-muted)]" aria-hidden="true" />
    </div>
  );
}

function NumberInput({
  label,
  value,
  placeholder,
  step,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  step?: string;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type="number"
      min="0"
      step={step ?? '1'}
      aria-label={label}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      className="w-full min-w-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs tabular-nums text-[var(--text-primary)] shadow-2xs outline-none transition-colors placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
}

function SpanRow({ span, index, selected, inert, onOpenTrace }: { span: LlmSpan; index: number; selected: boolean; inert: boolean; onOpenTrace: LlmSpansTableProps['onOpenTrace'] }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const estimate = span.tokens_estimated ? '~' : '';
  // A trace id that is not 32 lowercase hex characters can never open a trace.
  const openable = !inert && isValidTraceId(span.trace_id);
  return (
    <tr
      className={openable ? 'llm-row cursor-pointer' : 'llm-row'}
      style={{ '--i': index } as React.CSSProperties}
      data-selected={selected || undefined}
      onClick={openable ? () => onOpenTrace(span.trace_id, trigger.current) : undefined}
    >
      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[var(--text-secondary)]">
        <time dateTime={span.started_at}>{formatLocalDateTime(span.started_at)}</time>
      </td>
      <td className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--text-primary)]">{span.feature}</td>
      <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{span.operation_type}</td>
      <td className="whitespace-nowrap px-4 py-3">
        <div className="font-semibold text-[var(--text-primary)]">{span.model}</div>
        <div className="text-[11px] text-[var(--text-muted)]">{span.provider}</div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
        <div className="font-semibold text-[var(--text-primary)]">{estimate}{formatCount(span.total_tokens)}</div>
        <div className="text-[11px] text-[var(--text-muted)]">{estimate}{formatCompact(span.input_tokens)} / {estimate}{formatCompact(span.output_tokens)}</div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
        {span.estimated_cost_usd === null ? <span className="text-[var(--text-muted)]">unpriced</span> : formatUsd(span.estimated_cost_usd)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
        {formatLatency(span.latency_ms, { subMs: Date.parse(span.ended_at) > Date.parse(span.started_at) })}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">
        {span.status === 'ok' ? <StatusBadge kind="completed" label="OK" /> : <StatusBadge kind="failed" label="Error" />}
      </td>
      <td className="whitespace-nowrap px-4 py-3">
        {openable ? (
          <button ref={trigger} type="button" aria-label={`Open trace ${span.trace_id}`} className="cursor-pointer rounded font-mono text-[11px] text-[var(--accent-primary-text)] hover:underline">
            {span.trace_id.slice(0, 8)}
          </button>
        ) : (
          <span className="font-mono text-[11px] text-[var(--text-muted)]">{span.trace_id.slice(0, 8)}</span>
        )}
      </td>
    </tr>
  );
}

const PAGER_BTN =
  'llm-press rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2 text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--bg-hover)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40';

interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export function LlmSpansTable({
  query,
  page,
  filters,
  sortBy,
  sortDir,
  modelOptions,
  providerOptions,
  featureOptions,
  operationOptions,
  selectedTraceId,
  paused = false,
  onFiltersChange,
  onSortChange,
  onPageChange,
  onOpenTrace,
}: LlmSpansTableProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { data, isLoading, isError, error, isPlaceholderData, refetch } = query;
  const set = useCallback((patch: Partial<SpanFilters>) => onFiltersChange({ ...filters, ...patch }), [filters, onFiltersChange]);
  const toOptions = (values: string[]) => values.map(v => ({ value: v, label: v }));
  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  // The range shown is the one the data was fetched for; `page` may be ahead of it while requests are debounced.
  const offset = data?.offset ?? page * SPANS_PAGE_SIZE;
  const first = offset + 1;
  const last = Math.min(total, offset + rows.length);
  const showFooter = !isError && rows.length > 0;

  const validationErrors = useMemo(() => validateSpanFilters(filters), [filters]);

  const advancedCount = useMemo(() => {
    let count = 0;
    if (filters.costStatus !== ALL) count++;
    if (filters.minCost || filters.maxCost) count++;
    if (filters.minTotalTokens || filters.maxTotalTokens) count++;
    if (filters.minInputTokens || filters.maxInputTokens) count++;
    if (filters.minOutputTokens || filters.maxOutputTokens) count++;
    if (filters.minLatencyMs || filters.maxLatencyMs) count++;
    if (filters.datePreset !== 'dashboard') count++;
    return count;
  }, [filters]);

  const chips = useMemo<FilterChip[]>(() => {
    const out: FilterChip[] = [];
    if (filters.search.trim()) out.push({ key: 'search', label: `Search: "${filters.search.trim()}"`, onRemove: () => set({ search: '' }) });
    if (filters.model !== ALL) out.push({ key: 'model', label: `Model: ${filters.model}`, onRemove: () => set({ model: ALL }) });
    if (filters.provider !== ALL) out.push({ key: 'provider', label: `Provider: ${filters.provider}`, onRemove: () => set({ provider: ALL }) });
    if (filters.feature !== ALL) out.push({ key: 'feature', label: `Feature: ${filters.feature}`, onRemove: () => set({ feature: ALL }) });
    if (filters.operation !== ALL) out.push({ key: 'operation', label: `Operation: ${filters.operation}`, onRemove: () => set({ operation: ALL }) });
    if (filters.status !== ALL) out.push({ key: 'status', label: `Status: ${filters.status === 'ok' ? 'OK' : 'Error'}`, onRemove: () => set({ status: ALL }) });
    if (filters.costStatus !== ALL) out.push({ key: 'costStatus', label: `Pricing: ${filters.costStatus}`, onRemove: () => set({ costStatus: ALL }) });
    if (filters.minCost || filters.maxCost) {
      out.push({ key: 'cost', label: `Cost: ${filters.minCost || '0'}–${filters.maxCost || '∞'} USD`, onRemove: () => set({ minCost: '', maxCost: '' }) });
    }
    if (filters.minTotalTokens || filters.maxTotalTokens) {
      out.push({ key: 'totalTokens', label: `Total tokens: ${filters.minTotalTokens || '0'}–${filters.maxTotalTokens || '∞'}`, onRemove: () => set({ minTotalTokens: '', maxTotalTokens: '' }) });
    }
    if (filters.minInputTokens || filters.maxInputTokens) {
      out.push({ key: 'inputTokens', label: `Input tokens: ${filters.minInputTokens || '0'}–${filters.maxInputTokens || '∞'}`, onRemove: () => set({ minInputTokens: '', maxInputTokens: '' }) });
    }
    if (filters.minOutputTokens || filters.maxOutputTokens) {
      out.push({ key: 'outputTokens', label: `Output tokens: ${filters.minOutputTokens || '0'}–${filters.maxOutputTokens || '∞'}`, onRemove: () => set({ minOutputTokens: '', maxOutputTokens: '' }) });
    }
    if (filters.minLatencyMs || filters.maxLatencyMs) {
      out.push({ key: 'latency', label: `Latency: ${filters.minLatencyMs || '0'}–${filters.maxLatencyMs || '∞'} ms`, onRemove: () => set({ minLatencyMs: '', maxLatencyMs: '' }) });
    }
    if (filters.datePreset !== 'dashboard') {
      const label = filters.datePreset === 'custom'
        ? `Date: ${filters.fromLocal || '…'} → ${filters.toLocal || '…'}`
        : `Date: Last ${filters.datePreset}`;
      out.push({ key: 'date', label, onRemove: () => set({ datePreset: 'dashboard', fromLocal: '', toLocal: '' }) });
    }
    return out;
  }, [filters, set]);

  const sortPresetValue = `${sortBy}:${sortDir}`;
  const isCustomSortPreset = !SORT_PRESETS.some(p => p.value === sortPresetValue);

  let body: React.ReactNode;
  if (isError) {
    body = <div className="llm-fade p-4"><ErrorRetryBanner compact error={bannerError(error)} title="Spans failed to load" onRetry={paused ? undefined : async () => { await refetch(); }} /></div>;
  } else if (isLoading || !data) {
    body = (
      <div aria-busy="true" className="px-4 pb-2">
        {Array.from({ length: SPANS_PAGE_SIZE }, (_, i) => <div key={i} className="llm-skel my-2 h-9 rounded-lg" />)}
      </div>
    );
  } else if (rows.length === 0) {
    body = (
      <div className="llm-fade">
        <EmptyState
          compact
          icon={<SearchX size={22} />}
          title={chips.length > 0 ? 'No matching LLM calls' : 'No LLM calls in this range'}
        />
      </div>
    );
  } else {
    body = (
      <div className="overflow-x-auto" style={{ opacity: isPlaceholderData ? 0.55 : 1, transition: 'opacity 180ms' }}>
        <table className="w-full min-w-[980px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {HEADERS.map(h => {
                const active = h.sortKey === sortBy;
                const ariaSort = h.sortKey ? (active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined;
                const SortIcon = active ? (sortDir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
                return (
                  <th key={h.label} aria-sort={ariaSort} className={`whitespace-nowrap px-4 py-3.5 ${h.right ? 'text-right' : ''}`}>
                    {h.sortKey ? (
                      <button
                        type="button"
                        disabled={isLoading || paused}
                        onClick={() => onSortChange(h.sortKey!)}
                        className={`inline-flex cursor-pointer items-center gap-1 uppercase tracking-wider transition-colors hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50 ${h.right ? 'flex-row-reverse' : ''}`}
                      >
                        <span>{h.label}</span>
                        <SortIcon size={11} className={active ? 'text-[var(--accent-primary)]' : 'opacity-50'} aria-hidden="true" />
                      </button>
                    ) : (
                      h.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody key={query.dataUpdatedAt} className="divide-y divide-[var(--border-subtle)] text-xs">
            {rows.map((span, i) => (
              <SpanRow key={span.id} span={span} index={i} selected={span.trace_id === selectedTraceId} inert={paused} onOpenTrace={onOpenTrace} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className="llm-enter" style={{ '--d': '420ms' } as React.CSSProperties} aria-label="LLM calls">
      <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] p-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">LLM calls</h2>
              {data && (
                <span className="rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
                  {formatCount(total)} {chips.length > 0 ? 'matching' : 'total'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative inline-flex items-center">
                <select
                  aria-label="Sort LLM calls"
                  value={isCustomSortPreset ? 'custom' : sortPresetValue}
                  disabled={isLoading || paused}
                  onChange={e => {
                    const preset = SORT_PRESETS.find(p => p.value === e.target.value);
                    if (preset) onSortChange(preset.sortBy, preset.sortDir);
                  }}
                  className="llm-select cursor-pointer appearance-none rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] py-2 pl-3 pr-8 text-xs text-[var(--text-primary)] shadow-2xs outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {SORT_PRESETS.map(p => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                  {isCustomSortPreset && <option value="custom">{`${sortBy} (${sortDir})`}</option>}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 text-[var(--text-muted)]" aria-hidden="true" />
              </div>

              <button
                type="button"
                aria-expanded={showAdvanced}
                disabled={isLoading || paused}
                onClick={() => setShowAdvanced(v => !v)}
                className="llm-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <SlidersHorizontal size={13} aria-hidden="true" />
                <span>Advanced Filters</span>
                {advancedCount > 0 && (
                  <span className="rounded-full bg-[var(--accent-primary)] px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {advancedCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex min-w-[240px] flex-1 items-center">
              <Search size={14} className="pointer-events-none absolute left-3 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search LLM calls"
                value={filters.search}
                disabled={isLoading || paused}
                onChange={e => set({ search: e.target.value })}
                placeholder="Search feature, operation, model, provider, trace ID, span ID, error…"
                maxLength={128}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] py-2 pl-9 pr-8 text-xs text-[var(--text-primary)] shadow-2xs outline-none transition-colors placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-search-cancel-button]:hidden"
              />
              {filters.search.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear search"
                  disabled={isLoading || paused}
                  onClick={() => set({ search: '' })}
                  className="absolute right-2 rounded-md p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>

            <FilterSelect label="Filter by model" allLabel="All models" value={filters.model} options={toOptions(modelOptions)} disabled={isLoading || paused} onChange={model => set({ model })} />
            <FilterSelect label="Filter by provider" allLabel="All providers" value={filters.provider} options={toOptions(providerOptions)} disabled={isLoading || paused} onChange={provider => set({ provider })} />
            <FilterSelect label="Filter by feature" allLabel="All features" value={filters.feature} options={toOptions(featureOptions)} disabled={isLoading || paused} onChange={feature => set({ feature })} />
            <FilterSelect label="Filter by operation" allLabel="All operations" value={filters.operation} options={toOptions(operationOptions)} disabled={isLoading || paused} onChange={operation => set({ operation })} />
            <FilterSelect
              label="Filter by status"
              allLabel="All statuses"
              value={filters.status}
              options={[{ value: 'ok', label: 'OK' }, { value: 'error', label: 'Error' }]}
              disabled={isLoading || paused}
              onChange={status => set({ status })}
            />
          </div>

          {showAdvanced && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Date &amp; Time (Table)</span>
                <div className="flex flex-wrap gap-1">
                  {(['dashboard', '24h', '7d', '30d', '90d', 'custom'] as const).map(preset => (
                    <button
                      key={preset}
                      type="button"
                      disabled={isLoading || paused}
                      aria-pressed={filters.datePreset === preset}
                      onClick={() => set({ datePreset: preset, ...(preset !== 'custom' ? { fromLocal: '', toLocal: '' } : {}) })}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                        filters.datePreset === preset
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary-text)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {preset === 'dashboard' ? 'Dashboard' : preset === 'custom' ? 'Custom' : preset}
                    </button>
                  ))}
                </div>
                {filters.datePreset === 'custom' && (
                  <div className="mt-1 grid grid-cols-1 gap-1.5">
                    <input
                      type="datetime-local"
                      aria-label="Filter from date"
                      value={filters.fromLocal}
                      disabled={isLoading || paused}
                      onChange={e => set({ fromLocal: e.target.value })}
                      className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                    <input
                      type="datetime-local"
                      aria-label="Filter to date"
                      value={filters.toLocal}
                      disabled={isLoading || paused}
                      onChange={e => set({ toLocal: e.target.value })}
                      className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Cost (USD)</span>
                <FilterSelect
                  label="Filter by cost status"
                  allLabel="All pricing"
                  value={filters.costStatus}
                  options={[{ value: 'priced', label: 'Priced' }, { value: 'unpriced', label: 'Unpriced' }]}
                  disabled={isLoading || paused}
                  onChange={costStatus => set({ costStatus })}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <NumberInput label="Minimum cost USD" placeholder="Min $" step="0.0001" value={filters.minCost} disabled={isLoading || paused} onChange={minCost => set({ minCost })} />
                  <NumberInput label="Maximum cost USD" placeholder="Max $" step="0.0001" value={filters.maxCost} disabled={isLoading || paused} onChange={maxCost => set({ maxCost })} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Tokens</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <NumberInput label="Minimum total tokens" placeholder="Min total" value={filters.minTotalTokens} disabled={isLoading || paused} onChange={minTotalTokens => set({ minTotalTokens })} />
                  <NumberInput label="Maximum total tokens" placeholder="Max total" value={filters.maxTotalTokens} disabled={isLoading || paused} onChange={maxTotalTokens => set({ maxTotalTokens })} />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <NumberInput label="Minimum input tokens" placeholder="Min in" value={filters.minInputTokens} disabled={isLoading || paused} onChange={minInputTokens => set({ minInputTokens })} />
                  <NumberInput label="Maximum input tokens" placeholder="Max in" value={filters.maxInputTokens} disabled={isLoading || paused} onChange={maxInputTokens => set({ maxInputTokens })} />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <NumberInput label="Minimum output tokens" placeholder="Min out" value={filters.minOutputTokens} disabled={isLoading || paused} onChange={minOutputTokens => set({ minOutputTokens })} />
                  <NumberInput label="Maximum output tokens" placeholder="Max out" value={filters.maxOutputTokens} disabled={isLoading || paused} onChange={maxOutputTokens => set({ maxOutputTokens })} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Latency (ms)</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <NumberInput label="Minimum latency ms" placeholder="Min ms" value={filters.minLatencyMs} disabled={isLoading || paused} onChange={minLatencyMs => set({ minLatencyMs })} />
                  <NumberInput label="Maximum latency ms" placeholder="Max ms" value={filters.maxLatencyMs} disabled={isLoading || paused} onChange={maxLatencyMs => set({ maxLatencyMs })} />
                </div>
              </div>
            </div>
          )}

          {validationErrors.length > 0 && (
            <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              {validationErrors[0]}
            </div>
          )}

          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
              {chips.map(chip => (
                <button
                  key={chip.key}
                  type="button"
                  disabled={isLoading || paused}
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label}`}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>{chip.label}</span>
                  <X size={11} className="text-[var(--text-muted)]" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                disabled={isLoading || paused}
                onClick={() => onFiltersChange(NO_FILTERS)}
                className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--accent-primary-text)] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {body}

        {showFooter && (
          <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] p-4 sm:px-6">
            <span className="text-xs tabular-nums text-[var(--text-muted)]">
              Showing <span className="font-bold text-[var(--text-primary)]">{formatCount(first)}–{formatCount(last)}</span> of{' '}
              <span className="font-bold text-[var(--text-primary)]">{formatCount(total)}</span>
            </span>
            <div className="flex items-center gap-2">
              <button type="button" className={PAGER_BTN} disabled={paused || page === 0} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <button type="button" className={PAGER_BTN} disabled={paused || last >= total} onClick={() => onPageChange(page + 1)} aria-label="Next page">
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
