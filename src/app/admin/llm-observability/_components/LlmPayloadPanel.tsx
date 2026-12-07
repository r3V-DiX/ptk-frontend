'use client';

import { Eye, EyeOff } from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { bannerError, llmErrorInfo, useRevealLlmPayload } from '@/features/platform-admin/hooks/use-llm-observability';
import type { LlmPayloadMessage, LlmPayloadMeta, LlmPayloadReveal } from '@/features/platform-admin/types';
import { extractApiErrorDetails } from '@/lib/utils/api-error';
import { formatCount } from '../_lib/chart-utils';

// Everything below renders server text as plain React text children. There is no dangerouslySetInnerHTML, no
// markdown and no link detection, so a prompt or response can never inject markup or a clickable URL.
const TEXT_STYLE: React.CSSProperties = { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word' };

const ROLE_LABEL: Record<string, string> = {
  system: 'System',
  user: 'User',
  assistant: 'Assistant',
  tool: 'Tool',
  other: 'Other',
};

function roleLabel(role: string): string {
  return ROLE_LABEL[role] ?? ROLE_LABEL.other;
}

function Block({ label, tone, children }: { label: string; tone: 'system' | 'user' | 'assistant' | 'neutral'; children: string }) {
  const accent =
    tone === 'system' ? 'var(--text-muted)' : tone === 'assistant' ? 'var(--accent, var(--text-primary))' : 'var(--text-secondary)';
  return (
    <li className="m-0 list-none rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]" data-role={label.toLowerCase()}>
      <div
        className="border-b border-[var(--border-subtle)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
        style={{ color: accent }}
      >
        {label}
      </div>
      <pre
        className="m-0 max-h-[280px] overflow-y-auto px-2.5 py-2 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]"
        style={TEXT_STYLE}
      >
        {children}
      </pre>
    </li>
  );
}

function Truncation({ shown, total, omitted, what }: { shown: boolean; total: number | null; omitted?: number; what: string }) {
  if (!shown) return null;
  return (
    <p role="note" className="m-0 mt-1 text-[11px] font-bold text-[var(--warning,var(--text-secondary))]">
      Truncated: this {what} was {total === null ? 'longer than the storage limit' : `${formatCount(total)} characters`} and only the
      first part is stored.{omitted ? ` ${omitted} later message${omitted === 1 ? '' : 's'} not stored.` : ''}
    </p>
  );
}

function tone(role: LlmPayloadMessage['role']): 'system' | 'user' | 'assistant' | 'neutral' {
  return role === 'system' || role === 'user' || role === 'assistant' ? role : 'neutral';
}

function Revealed({ data }: { data: LlmPayloadReveal }) {
  return (
    <div className="mt-3 flex flex-col gap-3" data-testid="llm-payload">
      <p className="m-0 text-[11px] text-[var(--text-muted)]">
        Stored copy. Secret values are replaced with [REDACTED]; everything else is as it was sent. Shown as plain text. Expires{' '}
        {new Date(data.expires_at).toLocaleString()}.
      </p>
      {(data.target || data.url) && (
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px]">
          {data.target && (
            <>
              <dt className="font-bold text-[var(--text-muted)]">Target host</dt>
              <dd className="m-0 break-all font-mono text-[var(--text-secondary)]">{data.target}</dd>
            </>
          )}
          {data.url && (
            <>
              <dt className="font-bold text-[var(--text-muted)]">URL (host + path)</dt>
              <dd className="m-0 break-all font-mono text-[var(--text-secondary)]">{data.url}</dd>
            </>
          )}
        </dl>
      )}

      <section aria-label="Prompt">
        <h3 className="m-0 mb-1.5 text-xs font-bold text-[var(--text-primary)]">
          Prompt <span className="font-normal text-[var(--text-muted)]">· {data.messages.length} message{data.messages.length === 1 ? '' : 's'}</span>
        </h3>
        {data.messages.length === 0 ? (
          <p className="m-0 text-[11px] text-[var(--text-muted)]">No prompt was stored for this call.</p>
        ) : (
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {data.messages.map((m, i) => (
              <Block key={i} label={roleLabel(m.role)} tone={tone(m.role)}>
                {m.content}
              </Block>
            ))}
          </ol>
        )}
        <Truncation shown={data.prompt_truncated} total={data.prompt_chars} omitted={data.prompt_omitted_messages} what="prompt" />
      </section>

      <section aria-label="Response">
        <h3 className="m-0 mb-1.5 text-xs font-bold text-[var(--text-primary)]">Response</h3>
        {data.response === null ? (
          <p className="m-0 text-[11px] text-[var(--text-muted)]">No response was stored (the call may have failed).</p>
        ) : (
          <ol className="m-0 list-none p-0">
            <Block label="Assistant" tone="assistant">
              {data.response}
            </Block>
          </ol>
        )}
        <Truncation shown={data.response_truncated} total={data.response_chars} what="response" />
      </section>
    </div>
  );
}

export interface LlmPayloadPanelProps {
  traceId: string;
  spanId: string;
  meta: LlmPayloadMeta;
  /** Disables the button while a 429 is active. */
  paused?: boolean;
}

/**
 * Reveal-on-click view of one span's stored prompt and response. Nothing is requested until the admin clicks;
 * the server audits every click. The text lives only in this component's mutation state, so closing the drawer
 * (or Hide) discards it.
 */
export function LlmPayloadPanel({ traceId, spanId, meta, paused = false }: LlmPayloadPanelProps) {
  const reveal = useRevealLlmPayload(traceId, spanId);
  const status = reveal.isError ? extractApiErrorDetails(reveal.error).status_code : null;

  if (reveal.isSuccess) {
    return (
      <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => reveal.reset()}
          className="llm-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <EyeOff size={13} aria-hidden="true" /> Hide prompt &amp; response
        </button>
        <Revealed data={reveal.data} />
      </div>
    );
  }

  return (
    <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
      <button
        type="button"
        disabled={reveal.isPending || paused}
        onClick={() => reveal.mutate()}
        className="llm-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Eye size={13} aria-hidden="true" /> {reveal.isPending ? 'Revealing…' : 'Reveal prompt & response'}
      </button>
      <p className="m-0 mt-1 text-[11px] text-[var(--text-muted)]">
        Stored redacted until {new Date(meta.expires_at).toLocaleDateString()}. Revealing is recorded in the audit log.
      </p>
      {reveal.isError &&
        (status === 404 ? (
          <p role="alert" className="m-0 mt-2 text-[11px] text-[var(--text-secondary)]">
            This stored copy is no longer available: it expired, or capture was switched off.
          </p>
        ) : (
          <div className="mt-2">
            <ErrorRetryBanner
              compact
              error={bannerError(reveal.error)}
              title={llmErrorInfo(reveal.error).kind === 'other' ? 'Could not reveal' : 'Reveal unavailable'}
              onRetry={paused ? undefined : async () => { reveal.mutate(); }}
            />
          </div>
        ))}
    </div>
  );
}
