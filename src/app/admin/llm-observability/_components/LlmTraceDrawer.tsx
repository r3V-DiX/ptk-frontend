'use client';

import { useEffect, useId, useRef } from 'react';
import { SearchX, X } from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { bannerError, isValidTraceId, useLlmTrace, useRateLimit } from '@/features/platform-admin/hooks/use-llm-observability';
import type { LlmPayloadMeta, LlmSpan } from '@/features/platform-admin/types';
import { CHART_COLORS, formatCompact, formatCount, formatLatency, formatUsd } from '../_lib/chart-utils';
import { LlmPayloadPanel } from './LlmPayloadPanel';

const FOCUSABLE = 'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function traceWindow(spans: LlmSpan[]): { start: number; duration: number } {
  const start = Math.min(...spans.map(s => Date.parse(s.started_at)));
  const end = Math.max(...spans.map(s => Date.parse(s.ended_at)));
  return { start, duration: Math.max(end - start, 1) };
}

function totalCost(spans: LlmSpan[]): string {
  const priced = spans.filter(s => s.estimated_cost_usd !== null);
  if (priced.length === 0) return 'unpriced';
  const sum = formatUsd(priced.reduce((acc, s) => acc + (s.estimated_cost_usd ?? 0), 0));
  const unpriced = spans.length - priced.length;
  return unpriced > 0 ? `${sum} + ${unpriced} unpriced` : sum;
}

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

function Metric({ label, value, index }: { label: string; value: string; index: number }) {
  return (
    <div className="llm-pop min-w-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-3" style={delay(140 + index * 60)}>
      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 text-sm font-bold tabular-nums text-[var(--text-primary)]">{value}</div>
    </div>
  );
}

function IdField({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-[var(--border-subtle)] px-6 py-3">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-all font-mono text-xs text-[var(--text-secondary)]">{value}</div>
    </div>
  );
}

interface TimelineItemProps {
  span: LlmSpan;
  index: number;
  bounds: { start: number; duration: number };
  traceId: string;
  /** Present only when a stored prompt/response exists for this span. */
  payload?: LlmPayloadMeta;
  paused: boolean;
}

function TimelineItem({ span, index, bounds, traceId, payload, paused }: TimelineItemProps) {
  const offset = ((Date.parse(span.started_at) - bounds.start) / bounds.duration) * 100;
  const width = Math.max((span.latency_ms / bounds.duration) * 100, 1.5);
  const estimate = span.tokens_estimated ? '~' : '';
  return (
    <li className="llm-tl" style={delay(260 + index * 80)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-3 text-xs font-bold text-[var(--text-primary)]">
          <span className="tabular-nums">Attempt {span.attempt}</span>
          {span.status === 'ok' ? <StatusBadge kind="completed" label="OK" /> : <StatusBadge kind="failed" label="Error" />}
        </div>
        <span className="text-xs tabular-nums text-[var(--text-secondary)]">
          {formatLatency(span.latency_ms, { subMs: Date.parse(span.ended_at) > Date.parse(span.started_at) })}
        </span>
      </div>
      <div className="mt-1 text-xs text-[var(--text-secondary)]">
        {span.model} <span className="text-[var(--text-muted)]">· {span.provider}</span>
      </div>
      <div className="llm-tl-track" aria-hidden="true">
        <span
          className="llm-tl-bar"
          style={{ left: `${Math.min(offset, 100 - width)}%`, width: `${width}%`, background: span.status === 'error' ? 'var(--danger)' : CHART_COLORS.primary }}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] tabular-nums text-[var(--text-muted)]">
        <span>Span <code className="font-mono">{span.span_id}</code></span>
        <span>{estimate}{formatCount(span.total_tokens)} tokens ({estimate}{formatCompact(span.input_tokens)} in / {estimate}{formatCompact(span.output_tokens)} out)</span>
        <span>{span.estimated_cost_usd === null ? 'unpriced' : formatUsd(span.estimated_cost_usd)}</span>
      </div>
      {(span.error_type || span.error_message) && (
        <div className="mt-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[11px] text-[var(--text-secondary)]">
          {span.error_type && <div className="font-bold text-[var(--text-primary)]">{span.error_type}</div>}
          {span.error_message && <p className="m-0" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{span.error_message}</p>}
        </div>
      )}
      {payload && <LlmPayloadPanel traceId={traceId} spanId={span.span_id} meta={payload} paused={paused} />}
    </li>
  );
}

export interface LlmTraceDrawerProps {
  traceId: string | null;
  /** Element that opened the drawer; receives focus again on close. */
  trigger: HTMLElement | null;
  onClose: () => void;
}

export function LlmTraceDrawer({ traceId, trigger, onClose }: LlmTraceDrawerProps) {
  // A malformed id never opens the drawer, so it can never reach the API.
  if (!isValidTraceId(traceId)) return null;
  return <OpenDrawer traceId={traceId} trigger={trigger} onClose={onClose} />;
}

function OpenDrawer({ traceId, trigger, onClose }: { traceId: string; trigger: HTMLElement | null; onClose: () => void }) {
  const query = useLlmTrace(traceId);
  const limit = useRateLimit([{ error: query.error, errorUpdatedAt: query.errorUpdatedAt }]);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    panel.current?.focus();
    return () => trigger?.focus();
  }, [trigger]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const firstItem = items[0];
    const lastItem = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === firstItem || active === panel.current)) {
      e.preventDefault();
      lastItem.focus();
    } else if (!e.shiftKey && active === lastItem) {
      e.preventDefault();
      firstItem.focus();
    }
  };

  const spans = query.data
    ? [...query.data.spans].sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at) || a.attempt - b.attempt)
    : [];
  const bounds = spans.length > 0 ? traceWindow(spans) : null;
  const orgId = spans.find(s => s.org_id)?.org_id;
  const scanId = spans.find(s => s.scan_id)?.scan_id;
  const payloads = new Map((query.data?.payloads ?? []).map(p => [p.span_id, p]));
  const captureEnabled = query.data?.payload_capture_enabled === true;

  let body: React.ReactNode;
  if (query.isError) {
    body = <div className="llm-fade p-6"><ErrorRetryBanner compact error={bannerError(query.error)} title="Trace failed to load" onRetry={limit.active ? undefined : async () => { await query.refetch(); }} /></div>;
  } else if (query.isLoading) {
    body = (
      <div className="flex flex-col gap-3 p-6" aria-busy="true">
        <div className="llm-skel h-[58px] rounded-xl" />
        <div className="llm-skel h-24 rounded-xl" />
        <div className="llm-skel h-24 rounded-xl" />
      </div>
    );
  } else if (bounds === null) {
    body = <div className="llm-fade"><EmptyState compact icon={<SearchX size={22} />} title="No spans in this trace" /></div>;
  } else {
    body = (
      <>
        <div className="grid grid-cols-2 gap-3 border-b border-[var(--border-subtle)] px-6 py-4">
          <Metric index={0} label="Total latency" value={formatLatency(bounds.duration)} />
          <Metric index={1} label="Total cost" value={totalCost(spans)} />
        </div>
        <IdField label="Trace ID" value={traceId} />
        {orgId && <IdField label="Organization ID" value={orgId} />}
        {scanId && <IdField label="Scan ID" value={scanId} />}
        <ol className="m-0 list-none p-6 pb-2">
          {spans.map((span, i) => (
            <TimelineItem key={span.id} span={span} index={i} bounds={bounds} traceId={traceId} payload={payloads.get(span.span_id)} paused={limit.active} />
          ))}
        </ol>
        <p className="m-0 px-6 pb-6 text-[11px] text-[var(--text-muted)]">
          {payloads.size > 0
            ? 'Prompts and responses are stored redacted for a short time. Reveal one per call; each reveal is audited.'
            : captureEnabled
              ? 'No prompt or response is stored for this trace: its feature is not captured, or the stored copy has expired.'
              : 'No prompt, response, target or URL is stored.'}
        </p>
      </>
    );
  }

  return (
    <div className="llm-drawer-root" onKeyDown={onKeyDown}>
      <div className="llm-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="llm-drawer border-l border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-6 py-5">
          <div>
            <h2 id={titleId} className="m-0 text-base font-bold text-[var(--text-primary)]">Trace</h2>
            <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">{traceId.slice(0, 8)}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close trace" className="llm-press cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
      </div>
    </div>
  );
}
