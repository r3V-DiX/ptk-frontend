// Path: src/features/platform-admin/hooks/use-llm-observability.ts
// TanStack Query hooks for the Platform Admin LLM Observability page.

'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { extractApiErrorDetails } from '@/lib/utils/api-error';
import { platformAdminAPI } from '../services/platform-admin.service';
import { platformAdminKeys } from './use-platform-admin';
import type { LlmObservabilityParams } from '../types';

// Range-driven reads: no polling and no automatic retry or refetch (focus, reconnect). A failed read is
// retried only when the user clicks Retry; a new range is a new key.
const READ_OPTIONS = {
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retry: false,
  placeholderData: keepPreviousData,
} as const;

/** A trace id is exactly 32 lowercase hex characters; anything else never reaches the API. */
export const TRACE_ID_PATTERN = /^[0-9a-f]{32}$/;

export function isValidTraceId(value: unknown): value is string {
  return typeof value === 'string' && TRACE_ID_PATTERN.test(value);
}

/** A span id is exactly 16 lowercase hex characters; anything else never reaches the API. */
export const SPAN_ID_PATTERN = /^[0-9a-f]{16}$/;

export function isValidSpanId(value: unknown): value is string {
  return typeof value === 'string' && SPAN_ID_PATTERN.test(value);
}

/** Trailing-edge debounce: the returned value follows `value` after `ms` of quiet. */
export function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    if (Object.is(debounced, value)) return;
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, debounced, ms]);
  return debounced;
}

export type LlmErrorKind = 'auth' | 'forbidden' | 'rate' | 'unavailable' | 'other';

export interface LlmErrorInfo {
  kind: LlmErrorKind;
  status: number | null;
  /** Full sentence for banners. */
  message: string;
  /** A few words for small surfaces such as the KPI cards. */
  short: string;
  /** Seconds to wait before a retry (429 only); the server's Retry-After when it was readable. */
  retryAfter: number | null;
}

/** Wait used when a 429 carries no readable Retry-After. */
export const DEFAULT_RATE_LIMIT_WAIT_S = 10;

/** Turns any ptkClient error into a plain, user-facing description. Never includes API-provided markup. */
export function llmErrorInfo(error: unknown): LlmErrorInfo {
  const status = extractApiErrorDetails(error).status_code;
  switch (status) {
    case 401:
      return { kind: 'auth', status, message: 'Your session has expired. Sign in again to continue.', short: 'Session expired', retryAfter: null };
    case 403:
      return { kind: 'forbidden', status, message: 'You do not have permission to view LLM observability.', short: 'No access', retryAfter: null };
    case 429: {
      const header = (error as { retryAfter?: unknown } | null)?.retryAfter;
      const wait = typeof header === 'number' && Number.isFinite(header) && header > 0 ? Math.ceil(header) : null;
      return {
        kind: 'rate',
        status,
        message: wait ? `Too many requests. Try again in ${wait} s.` : 'Too many requests. Wait a moment before retrying.',
        short: wait ? `Try again in ${wait} s` : 'Rate limited',
        retryAfter: wait ?? DEFAULT_RATE_LIMIT_WAIT_S,
      };
    }
    case 503:
      return { kind: 'unavailable', status, message: 'The service is temporarily unavailable. Try again shortly.', short: 'Unavailable', retryAfter: null };
    default:
      return { kind: 'other', status, message: '', short: 'Failed to load', retryAfter: null };
  }
}

/** What a banner should render: our own plain sentence for known statuses, otherwise the original error. */
export function bannerError(error: unknown): unknown {
  const info = llmErrorInfo(error);
  return info.kind === 'other' ? error : info.message;
}

/**
 * While a 429 is active (its Retry-After has not elapsed) the page must not send anything: this reports the
 * seconds left so controls can disable themselves. It only ticks a clock; it never retries a request.
 */
export function useRateLimit(sources: ReadonlyArray<{ error: unknown; errorUpdatedAt: number }>): { active: boolean; remaining: number } {
  const until = Math.max(
    0,
    ...sources.map(({ error, errorUpdatedAt }) => {
      const info = llmErrorInfo(error);
      return info.kind === 'rate' && info.retryAfter ? errorUpdatedAt + info.retryAfter * 1000 : 0;
    }),
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= Date.now()) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(() => {
      tick();
      if (Date.now() >= until) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [until]);
  const remaining = Math.max(0, Math.ceil((until - now) / 1000));
  return { active: remaining > 0, remaining };
}

export function useLlmSummary(params: LlmObservabilityParams) {
  return useQuery({
    queryKey: platformAdminKeys.llmSummary({ ...params }),
    queryFn: () => platformAdminAPI.llmObservability.getSummary(params),
    ...READ_OPTIONS,
  });
}

export function useLlmTimeseries(params: LlmObservabilityParams) {
  return useQuery({
    queryKey: platformAdminKeys.llmTimeseries({ ...params }),
    queryFn: () => platformAdminAPI.llmObservability.getTimeseries(params),
    ...READ_OPTIONS,
  });
}

export function useLlmByModel(params: LlmObservabilityParams) {
  return useQuery({
    queryKey: platformAdminKeys.llmByModel({ ...params }),
    queryFn: () => platformAdminAPI.llmObservability.getByModel(params),
    ...READ_OPTIONS,
  });
}

export function useLlmByFeature(params: LlmObservabilityParams) {
  return useQuery({
    queryKey: platformAdminKeys.llmByFeature({ ...params }),
    queryFn: () => platformAdminAPI.llmObservability.getByFeature(params),
    ...READ_OPTIONS,
  });
}

export function useLlmSpans(params: LlmObservabilityParams) {
  return useQuery({
    queryKey: platformAdminKeys.llmSpans({ ...params }),
    queryFn: () => platformAdminAPI.llmObservability.getSpans(params),
    ...READ_OPTIONS,
  });
}

export function useLlmTrace(traceId: string | null) {
  return useQuery({
    queryKey: platformAdminKeys.llmTrace(traceId ?? ''),
    queryFn: () => {
      if (!isValidTraceId(traceId)) throw new Error('Invalid trace id');
      return platformAdminAPI.llmObservability.getTrace(traceId);
    },
    // Only a well-formed id ever produces a request.
    enabled: isValidTraceId(traceId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/**
 * Reveals the stored prompt/response of one span. A mutation on purpose: nothing is cached or shared, so the
 * text lives only in the component that asked and disappears when it unmounts (drawer closed) or is reset.
 */
export function useRevealLlmPayload(traceId: string, spanId: string) {
  return useMutation({
    mutationFn: () => {
      if (!isValidTraceId(traceId) || !isValidSpanId(spanId)) throw new Error('Invalid id');
      return platformAdminAPI.llmObservability.revealPayload(traceId, spanId);
    },
    retry: false,
    gcTime: 0,
  });
}
