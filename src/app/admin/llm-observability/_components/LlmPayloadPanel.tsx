'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Lock, Search, X } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { bannerError, llmErrorInfo, useRevealLlmPayload } from '@/features/platform-admin/hooks/use-llm-observability';
import type { LlmPayloadMeta, LlmPayloadReveal, LlmSpan } from '@/features/platform-admin/types';
import { extractApiErrorDetails } from '@/lib/utils/api-error';
import { formatCount } from '../_lib/chart-utils';
import { findMatches, formatSegments, type Segment } from '../_lib/payload-format';

// Everything below renders server text as plain React text children. There is no dangerouslySetInnerHTML, no
// markdown and no link detection, so a prompt or response can never inject markup or a clickable URL.

const ROLE_LABEL: Record<string, string> = { system: 'System', user: 'User', assistant: 'Assistant', tool: 'Tool', other: 'Other' };

type TabKey = 'prompt' | 'response' | 'details';

export function formatLocalDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);
  return (
    <button
      type="button"
      className="llm-icon-btn llm-press"
      aria-label={label}
      title={copied ? 'Copied' : label}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => setCopied(true), () => {});
      }}
    >
      {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
    </button>
  );
}

// ─── Text cards ──────────────────────────────────────────────────────────────

interface Card {
  key: string;
  role: string;
  content: string;
}

/** Renders segments, wrapping every search hit in <mark>. Hits are found per segment. */
function Highlighted({ segments, query, offset, active }: { segments: Segment[]; query: string; offset: number; active: number }) {
  let hit = offset;
  return (
    <>
      {segments.map((segment, s) => {
        const parts: React.ReactNode[] = [];
        let from = 0;
        for (const start of findMatches(segment.text, query)) {
          const index = hit++;
          parts.push(segment.text.slice(from, start));
          parts.push(
            <mark key={start} className="llm-hit" data-active={index === active || undefined}>
              {segment.text.slice(start, start + query.length)}
            </mark>,
          );
          from = start + query.length;
        }
        parts.push(segment.text.slice(from));
        return (
          <span key={s} className={segment.json ? 'llm-json' : undefined}>
            {parts}
          </span>
        );
      })}
    </>
  );
}

function Truncation({ shown, total, omitted, what }: { shown: boolean; total: number | null; omitted?: number; what: string }) {
  if (!shown) return null;
  return (
    <p role="note" className="llm-warn-note">
      Truncated: this {what} was {total === null ? 'longer than the storage limit' : `${formatCount(total)} characters`} and only the
      first part is stored.{omitted ? ` ${omitted} later message${omitted === 1 ? '' : 's'} not stored.` : ''}
    </p>
  );
}

/** Collapsible role cards with one shared search box and a Formatted/Raw switch. */
function TextCards({ cards, what }: { cards: Card[]; what: 'prompt' | 'response' }) {
  const [raw, setRaw] = useState(false);
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState(0);
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const list = useRef<HTMLOListElement>(null);

  const formatted = useMemo(() => cards.map(c => formatSegments(c.content)), [cards]);
  const views = cards.map((card, i) => {
    const segments: Segment[] = raw ? [{ text: card.content, json: false }] : formatted[i];
    return { ...card, segments, hits: segments.reduce((n, s) => n + findMatches(s.text, query).length, 0) };
  });
  const total = views.reduce((n, v) => n + v.hits, 0);
  const active = total === 0 ? -1 : ((current % total) + total) % total;
  const offsets = views.map((_, i) => views.slice(0, i).reduce((n, v) => n + v.hits, 0));
  const hasJson = formatted.some(segments => segments.some(s => s.json));

  useEffect(() => {
    if (active >= 0) list.current?.querySelector('mark[data-active]')?.scrollIntoView?.({ block: 'center' });
  }, [active, query, raw]);

  const toggle = (key: string) =>
    setClosed(previous => {
      const next = new Set(previous);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return (
    <>
      <div className="llm-toolbar">
        <div className="llm-search">
          <Search size={13} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder={`Search the ${what}`}
            aria-label={`Search the ${what}`}
            onChange={e => {
              setQuery(e.target.value);
              setCurrent(0);
            }}
            onKeyDown={e => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              setCurrent(active + (e.shiftKey ? -1 : 1));
            }}
          />
          {query && (
            <>
              <span className="llm-search-count" role="status">
                {total === 0 ? 'No matches' : `${active + 1} of ${total}`}
              </span>
              <button type="button" className="llm-icon-btn" aria-label="Previous match" disabled={total === 0} onClick={() => setCurrent(active - 1)}>
                <ChevronUp size={13} aria-hidden="true" />
              </button>
              <button type="button" className="llm-icon-btn" aria-label="Next match" disabled={total === 0} onClick={() => setCurrent(active + 1)}>
                <ChevronDown size={13} aria-hidden="true" />
              </button>
              <button type="button" className="llm-icon-btn" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={13} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        {hasJson && (
          <div className="llm-switch" role="group" aria-label="Text format">
            <button type="button" aria-pressed={!raw} onClick={() => setRaw(false)}>Formatted</button>
            <button type="button" aria-pressed={raw} onClick={() => setRaw(true)}>Raw</button>
          </div>
        )}
      </div>
      <ol ref={list} className="llm-cards">
        {views.map((view, i) => {
          // A search hit opens its card, so a match is never hidden.
          const open = view.hits > 0 || !closed.has(view.key);
          const label = ROLE_LABEL[view.role] ?? ROLE_LABEL.other;
          return (
            <li key={view.key} className="llm-textcard" data-role={label.toLowerCase()}>
              <div className="llm-textcard-head">
                <button type="button" className="llm-textcard-toggle" aria-expanded={open} onClick={() => toggle(view.key)}>
                  <ChevronDown size={14} aria-hidden="true" />
                  <span>{label}</span>
                  <small>{formatCount(view.content.length)} chars</small>
                </button>
                <CopyButton label={`Copy ${label.toLowerCase()} ${what === 'prompt' ? 'message' : 'response'}`} value={view.segments.map(s => s.text).join('')} />
              </div>
              {open && (
                <pre className="llm-textcard-body">
                  <Highlighted segments={view.segments} query={query} offset={offsets[i]} active={active} />
                </pre>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

// ─── Details ─────────────────────────────────────────────────────────────────

type Row = [label: string, value: string | number | null | undefined];

function DetailGrid({ title, rows }: { title: string; rows: Row[] }) {
  const shown = rows.filter(([, value]) => value !== null && value !== undefined && value !== '');
  if (shown.length === 0) return null;
  return (
    <section aria-label={title} className="llm-detail">
      <h3>{title}</h3>
      <dl>
        {shown.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{String(value)}</dd>
            <CopyButton label={`Copy ${label}`} value={String(value)} />
          </div>
        ))}
      </dl>
    </section>
  );
}

// ─── Panel ───────────────────────────────────────────────────────────────────

export interface LlmPayloadPanelProps {
  traceId: string;
  span: LlmSpan;
  /** Present only when a stored prompt/response exists for this span. */
  meta?: LlmPayloadMeta;
  /** Disables the reveal button while a 429 is active. */
  paused?: boolean;
  /** Capture is switched on, so a span without a stored payload was simply not captured. */
  captureEnabled: boolean;
}

/**
 * Prompt / Response / Details of one attempt. Nothing is requested until the admin clicks Reveal; the server
 * audits every click. The text lives only in this component's mutation state, and the parent keys this
 * component by trace and span, so closing the popup, changing call or attempt, or Hide discards it.
 */
export function LlmPayloadPanel({ traceId, span, meta, paused = false, captureEnabled }: LlmPayloadPanelProps) {
  const reveal = useRevealLlmPayload(traceId, span.span_id);
  const [tab, setTab] = useState<TabKey>('prompt');
  const data: LlmPayloadReveal | undefined = reveal.isSuccess ? reveal.data : undefined;
  const status = reveal.isError ? extractApiErrorDetails(reveal.error).status_code : null;

  const promptCards = useMemo(() => (data?.messages ?? []).map((m, i) => ({ key: `${i}`, role: m.role, content: m.content })), [data]);
  const responseCards = useMemo(
    () => (data && data.response !== null ? [{ key: 'response', role: 'assistant', content: data.response }] : []),
    [data],
  );

  /** What Prompt and Response show while there is no revealed text. */
  const locked = meta ? (
    <div className="llm-locked">
      <span className="llm-locked-icon" aria-hidden="true"><Lock size={20} /></span>
      <h3>Stored content is hidden</h3>
      <p>
        Stored redacted until {new Date(meta.expires_at).toLocaleDateString()}. Revealing is recorded in the audit log.
      </p>
      <button type="button" className="llm-reveal llm-press" disabled={reveal.isPending || paused} onClick={() => reveal.mutate()}>
        <Eye size={14} aria-hidden="true" /> {reveal.isPending ? 'Revealing…' : 'Reveal prompt & response'}
      </button>
      {reveal.isError &&
        (status === 404 ? (
          <p role="alert">This stored copy is no longer available: it expired, or capture was switched off.</p>
        ) : (
          <div className="llm-locked-error">
            <ErrorRetryBanner
              compact
              error={bannerError(reveal.error)}
              title={llmErrorInfo(reveal.error).kind === 'other' ? 'Could not reveal' : 'Reveal unavailable'}
              onRetry={paused ? undefined : async () => { reveal.mutate(); }}
            />
          </div>
        ))}
    </div>
  ) : (
    <div data-testid="llm-not-captured">
      <EmptyState
        compact
        icon={<Lock size={20} />}
        title={captureEnabled ? 'Prompt and response not captured' : 'No prompt, response, target or URL is stored.'}
        description={
          captureEnabled
            ? 'Not stored for this call: its feature is not captured, it was made before capture was on, or the stored copy expired.'
            : 'Prompt and response capture is switched off.'
        }
      />
    </div>
  );

  const noResponse =
    span.status === 'error'
      ? `No response was stored: the call failed${span.error_type ? ` (${span.error_type})` : ''} before one was returned.`
      : `No response was stored: the model returned no text${data?.call_options?.stop_reason ? ` (stop reason: ${data.call_options.stop_reason})` : ''}.`;

  const notice = data && (
    <div className="llm-notice">
      <p>
        Stored copy. Secret values are replaced with [REDACTED]; everything else is as it was sent. Shown as plain text. Expires{' '}
        {formatLocalDateTime(data.expires_at)}.
      </p>
      <button type="button" className="llm-btn llm-press" onClick={() => reveal.reset()}>
        <EyeOff size={13} aria-hidden="true" /> Hide prompt &amp; response
      </button>
    </div>
  );

  return (
    <Tabs value={tab} onValueChange={value => setTab(value as TabKey)} className="llm-tabs">
      <TabsList aria-label="Call content" className="llm-tablist">
        <TabsTrigger value="prompt" badge={data ? <span className="llm-count">{data.messages.length}</span> : undefined}>Prompt</TabsTrigger>
        <TabsTrigger value="response">Response</TabsTrigger>
        <TabsTrigger value="details">Details</TabsTrigger>
      </TabsList>

      <TabsContent value="prompt" className="llm-panel">
        {!data ? (
          locked
        ) : (
          <div data-testid="llm-payload">
            {notice}
            {promptCards.length === 0 ? (
              <p className="llm-muted">No prompt was stored for this call.</p>
            ) : (
              <TextCards cards={promptCards} what="prompt" />
            )}
            <Truncation shown={data.prompt_truncated} total={data.prompt_chars} omitted={data.prompt_omitted_messages} what="prompt" />
          </div>
        )}
      </TabsContent>

      <TabsContent value="response" className="llm-panel">
        {!data ? (
          locked
        ) : (
          <div data-testid="llm-payload">
            {notice}
            {responseCards.length === 0 ? <p className="llm-muted">{noResponse}</p> : <TextCards cards={responseCards} what="response" />}
            <Truncation shown={data.response_truncated} total={data.response_chars} what="response" />
          </div>
        )}
      </TabsContent>

      <TabsContent value="details" className="llm-panel">
        <div className="llm-details">
          <DetailGrid
            title="Call settings"
            rows={[
              ['Temperature', data?.call_options?.temperature],
              ['Max tokens', data?.call_options?.max_tokens],
              ['Stop reason', data?.call_options?.stop_reason],
              ['Attempt', span.attempt],
              ['Status', span.status === 'ok' ? 'OK' : 'Error'],
              ['Error type', span.error_type],
              ['Error', span.error_message],
              ['Operation', span.operation_type],
              ['Provider', span.provider],
              ['Model', span.model],
            ]}
          />
          <DetailGrid
            title="Identifiers"
            rows={[
              ['Organization ID', data?.call_options?.org_id ?? span.org_id],
              ['User ID', data?.call_options?.user_id],
              ['Scan ID', data?.call_options?.scan_id ?? span.scan_id],
              ['Trace ID', traceId],
              ['Span ID', span.span_id],
              ['Parent span ID', span.parent_span_id],
            ]}
          />
          <DetailGrid
            title="Stored copy"
            rows={[
              ['Expires', meta ? formatLocalDateTime(data?.expires_at ?? meta.expires_at) : null],
              ['Target host', data?.target],
              ['URL (host + path)', data?.url],
            ]}
          />
        </div>
        {!data?.call_options && (
          <p className="llm-muted">
            {data
              ? 'Temperature, max tokens, stop reason and user ID were not captured for this call.'
              : meta
                ? 'Temperature, max tokens, stop reason and user ID are shown after Reveal.'
                : 'Temperature, max tokens, stop reason and user ID are not stored for this call.'}
          </p>
        )}
      </TabsContent>
    </Tabs>
  );
}
