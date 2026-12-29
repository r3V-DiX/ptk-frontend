'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownToLine, ArrowUpFromLine, ChevronLeft, ChevronRight, CircleDollarSign, Info, Layers, RefreshCw, SearchX, Timer, TriangleAlert, X } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { bannerError, isValidTraceId, useLlmTrace, useRateLimit } from '@/features/platform-admin/hooks/use-llm-observability';
import type { LlmSpan } from '@/features/platform-admin/types';
import { formatCompact, formatCount, formatLatency, formatUsd } from '../_lib/chart-utils';
import { CopyButton, LlmPayloadPanel, formatLocalDateTime } from './LlmPayloadPanel';
import './llm-trace-modal.css';

const FOCUSABLE = 'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** Arrow keys belong to these controls, so they do not change the call. */
const ARROW_OWNERS = 'input, textarea, select, [role="tablist"], [contenteditable="true"]';
const NOT_PRICED_HINT = 'No price is configured for this model, so no cost could be calculated.';

/**
 * Wall-clock time of the trace. Spans recorded after the call returned have start/end stamps covering only the
 * write (a few ms) while `latency_ms` holds the measured call, so then the attempts' latencies are added up.
 */
export function traceLatencyMs(spans: LlmSpan[]): number {
  if (spans.length === 0) return 0;
  const recordedLate = spans.some(s => s.latency_ms > Date.parse(s.ended_at) - Date.parse(s.started_at) + 50);
  if (recordedLate) return spans.reduce((sum, s) => sum + s.latency_ms, 0);
  return Math.max(...spans.map(s => Date.parse(s.ended_at))) - Math.min(...spans.map(s => Date.parse(s.started_at)));
}

function NotPriced() {
  return (
    <span className="llm-tip" tabIndex={0} aria-label={`Not priced. ${NOT_PRICED_HINT}`}>
      Not priced <Info size={12} aria-hidden="true" />
      <span role="tooltip">{NOT_PRICED_HINT}</span>
    </span>
  );
}

function TotalCost({ spans }: { spans: LlmSpan[] }) {
  const priced = spans.filter(s => s.estimated_cost_usd !== null);
  if (priced.length === 0) return <NotPriced />;
  const missing = spans.length - priced.length;
  return (
    <>
      {formatUsd(priced.reduce((sum, s) => sum + (s.estimated_cost_usd ?? 0), 0))}
      {missing > 0 && <small> + {missing} <NotPriced /></small>}
    </>
  );
}

function Summary({ icon, label, children, hint }: { icon: React.ReactNode; label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="llm-stat">
      <div className="llm-stat-label">
        <span aria-hidden="true">{icon}</span>
        {label}
      </div>
      <div className="llm-stat-value">{children}</div>
      {hint && <div className="llm-stat-hint">{hint}</div>}
    </div>
  );
}

function Attempts({ spans, selected, onSelect }: { spans: LlmSpan[]; selected: LlmSpan; onSelect: (id: string) => void }) {
  const longest = Math.max(...spans.map(s => s.latency_ms), 1);
  return (
    <section aria-label="Attempts" className="llm-attempts">
      <ol>
        {spans.map(span => {
          const estimate = span.tokens_estimated ? '~' : '';
          return (
            <li key={span.id}>
              <button type="button" className="llm-attempt" data-status={span.status} aria-pressed={span.id === selected.id} onClick={() => onSelect(span.id)}>
                <span className="llm-attempt-row">
                  <strong>Attempt {span.attempt}</strong>
                  {span.status === 'ok' ? <StatusBadge kind="completed" label="OK" /> : <StatusBadge kind="failed" label="Error" />}
                  <span className="llm-attempt-time">
                    {formatLatency(span.latency_ms, { subMs: Date.parse(span.ended_at) > Date.parse(span.started_at) })}
                  </span>
                </span>
                <span className="llm-attempt-track" aria-hidden="true">
                  <span style={{ width: `${Math.max((span.latency_ms / longest) * 100, 2)}%` }} />
                </span>
                <span className="llm-attempt-meta">
                  {span.model} · {estimate}{formatCount(span.total_tokens)} tokens ·{' '}
                  {span.estimated_cost_usd === null ? 'Not priced' : formatUsd(span.estimated_cost_usd)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export interface LlmTraceModalProps {
  traceId: string | null;
  /** Element that opened the popup; receives focus again on close. */
  trigger: HTMLElement | null;
  onClose: () => void;
  /** Trace ids of the calls currently listed, in table order; enables previous/next. */
  traceIds?: string[];
  onNavigate?: (traceId: string) => void;
}

export function LlmTraceModal({ traceId, ...rest }: LlmTraceModalProps) {
  // A malformed id never opens the popup, so it can never reach the API.
  if (!isValidTraceId(traceId)) return null;
  return <OpenModal traceId={traceId} {...rest} />;
}

function OpenModal({ traceId, trigger, onClose, traceIds = [], onNavigate }: LlmTraceModalProps & { traceId: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const query = useLlmTrace(traceId);
  const limit = useRateLimit([{ error: query.error, errorUpdatedAt: query.errorUpdatedAt }]);
  // Remembered per trace, so a new call starts on its first attempt.
  const [picked, setPicked] = useState<{ traceId: string; spanId: string } | null>(null);

  const spans = query.data
    ? [...query.data.spans].sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at) || a.attempt - b.attempt)
    : [];
  const selected = spans.find(s => picked?.traceId === traceId && s.id === picked.spanId) ?? spans[0];
  const final = spans[spans.length - 1];
  // A failed final attempt is the outcome of the call, so its error shows even while an earlier attempt is selected.
  const errored = selected?.status === 'error' ? selected : final?.status === 'error' ? final : undefined;

  const position = traceIds.indexOf(traceId);
  const previousId = position > 0 ? traceIds[position - 1] : null;
  const nextId = position >= 0 && position < traceIds.length - 1 ? traceIds[position + 1] : null;
  const go = (id: string | null) => {
    if (id && !limit.active) onNavigate?.(id);
  };

  useEffect(() => {
    panel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      trigger?.focus();
    };
  }, [trigger]);

  // On the document, so the keys still work if the focused control has just disappeared.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const root = panel.current;
      if (!root) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const target = e.target as Element;
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        if (target.closest?.(ARROW_OWNERS)) return;
        e.preventDefault();
        go(e.key === 'ArrowLeft' ? previousId : nextId);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!root.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  let body: React.ReactNode;
  if (query.isError) {
    body = (
      <div className="llm-modal-pad">
        <ErrorRetryBanner compact error={bannerError(query.error)} title="Trace failed to load" onRetry={limit.active ? undefined : async () => { await query.refetch(); }} />
      </div>
    );
  } else if (query.isLoading) {
    body = (
      <div className="llm-modal-pad" aria-busy="true">
        <div className="llm-stats">
          {[0, 1, 2, 3].map(i => <div key={i} className="llm-skel h-[86px] rounded-xl" />)}
        </div>
        <div className="llm-skel h-20 rounded-xl" />
        <div className="llm-skel h-64 rounded-xl" />
      </div>
    );
  } else if (!selected) {
    body = <EmptyState compact icon={<SearchX size={22} />} title="No spans in this trace" />;
  } else {
    const estimate = spans.some(s => s.tokens_estimated) ? '~' : '';
    const input = spans.reduce((sum, s) => sum + s.input_tokens, 0);
    const output = spans.reduce((sum, s) => sum + s.output_tokens, 0);
    const failed = spans.filter(s => s.status === 'error').length;
    body = (
      <div className="llm-modal-pad">
        {errored && (
          <div className="llm-error-banner" role="alert">
            <TriangleAlert size={18} aria-hidden="true" />
            <div>
              <strong>{errored.error_type ?? 'Error'}</strong>
              {spans.length > 1 && <small> · attempt {errored.attempt}</small>}
              <p>{errored.error_message ?? 'The call failed. No error message was recorded.'}</p>
            </div>
          </div>
        )}
        <div className="llm-stats">
          <Summary icon={<CircleDollarSign size={14} />} label="Total cost">
            <TotalCost spans={spans} />
          </Summary>
          <Summary icon={<Layers size={14} />} label="Tokens" hint={`${estimate}${formatCount(input + output)} total`}>
            <span className="llm-inout">
              <ArrowDownToLine size={13} aria-hidden="true" /> {estimate}{formatCompact(input)} <small>in</small>
              <ArrowUpFromLine size={13} aria-hidden="true" /> {estimate}{formatCompact(output)} <small>out</small>
            </span>
          </Summary>
          <Summary icon={<Timer size={14} />} label="Total latency" hint={spans.length > 1 ? 'All attempts' : undefined}>
            {formatLatency(traceLatencyMs(spans))}
          </Summary>
          <Summary
            icon={<RefreshCw size={14} />}
            label="Attempts"
            hint={spans.length === 1 ? 'No retries' : `${spans.length - 1} ${spans.length === 2 ? 'retry' : 'retries'} · ${failed} failed`}
          >
            {spans.length}
          </Summary>
        </div>
        <Attempts spans={spans} selected={selected} onSelect={spanId => setPicked({ traceId, spanId })} />
        <LlmPayloadPanel
          key={`${traceId}:${selected.span_id}`}
          traceId={traceId}
          span={selected}
          meta={query.data?.payloads?.find(p => p.span_id === selected.span_id)}
          paused={limit.active}
          captureEnabled={query.data?.payload_capture_enabled === true}
        />
      </div>
    );
  }

  const modal = (
    <div className="llm-modal-root">
      <div className="llm-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Trace" tabIndex={-1} className="llm-modal">
        <header className="llm-modal-head">
          <div className="llm-modal-title">
            <div className="llm-modal-name">
              <h2>{selected?.feature ?? 'Trace'}</h2>
              {final && (final.status === 'ok' ? <StatusBadge kind="completed" label="OK" /> : <StatusBadge kind="failed" label="Error" />)}
            </div>
            <div className="llm-modal-sub">
              {selected && <span className="llm-chip">{selected.model}</span>}
              {selected && <time dateTime={selected.started_at}>{formatLocalDateTime(selected.started_at)}</time>}
              <span className="llm-traceid">
                <code title={traceId}>{traceId}</code>
                <CopyButton label="Copy trace ID" value={traceId} />
              </span>
            </div>
          </div>
          <div className="llm-modal-actions">
            {position >= 0 && (
              <>
                <span className="llm-position">{position + 1} of {traceIds.length}</span>
                <button type="button" className="llm-icon-btn llm-icon-btn-lg llm-press" aria-label="Previous call" title="Previous call (←)" disabled={!previousId || limit.active} onClick={() => go(previousId)}>
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button type="button" className="llm-icon-btn llm-icon-btn-lg llm-press" aria-label="Next call" title="Next call (→)" disabled={!nextId || limit.active} onClick={() => go(nextId)}>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </>
            )}
            <button type="button" className="llm-icon-btn llm-icon-btn-lg llm-press" aria-label="Close trace" title="Close (Esc)" onClick={onClose}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div key={traceId} className="llm-modal-body">{body}</div>
      </div>
    </div>
  );

  // Out of the page's container queries (which would clip a fixed child), but still inside [data-admin],
  // whose selector carries the admin theme tokens.
  return createPortal(modal, document.querySelector('[data-admin]') ?? document.body);
}
