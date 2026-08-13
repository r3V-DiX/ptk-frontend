/**
 * src/features/auth/utils/auth-errors.ts
 *
 * Shared error helpers for the auth feature (FI-A3.0). Extracted from
 * use-auth.ts so the hook stays under the file-size limit and the helpers can
 * be reused by the React Query auth hooks (use-auth-queries.ts).
 *
 * The helpers read both the shared-service envelope (Auth V2's standard
 * { success, error: { code, detail, status_code }, message } shape — what the
 * API client rejects with) and the legacy AxiosError-like shape, so they are
 * safe against any runtime error object.
 *
 * Error messages are CENTRALISED in src/lib/utils/api-error.ts (CODE_MESSAGES,
 * the same map the dashboard uses via extractApiError). getErrorMessage() looks
 * the backend code up there first, then falls back to the raw detail/message —
 * so auth pages never hardcode backend copy and every known code (401, 409,
 * 429, network, V2 session/verification/account codes) surfaces the same
 * curated text everywhere.
 */

import { getCuratedErrorMessage } from '@/lib/utils/api-error';

/**
 * The error shapes the API client surfaces. All fields optional and read with
 * optional chaining, so the helpers are safe against any runtime shape
 * without using `any`.
 */
export interface ApiErrorLike {
  response?: { status?: number; data?: ApiErrorLike };
  error?: ApiErrorLike;
  statusCode?: number;
  status_code?: number;
  code?: string;
  message?: string;
  detail?: string;
  errors?: string[];
  meta?: { request_id?: string | null };
}

export function getErrorStatus(err: unknown): number {
  const e = err as ApiErrorLike;
  if (e?.response?.status) return e.response.status;
  if (e?.response?.data?.statusCode) return e.response.data.statusCode;
  if (e?.response?.data?.status_code) return e.response.data.status_code;
  // Real runtime shape (see client.ts's ErrorResponse/ErrorDetail): the
  // client's own interceptor already normalizes on `error.status_code`
  // (snake_case) — `error.statusCode` never actually exists at runtime, so it
  // must be checked too, not instead of, the snake_case field below.
  if (e?.error?.statusCode) return e.error.statusCode;
  if (e?.error?.status_code) return e.error.status_code;
  if (e?.statusCode) return e.statusCode;
  if (e?.status_code) return e.status_code;
  return 0;
}

export function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as ApiErrorLike;

  // 1) Curated, centralised message for a known backend code (auth V2 codes,
  //    rate limiting, network…). VALIDATION_ERROR is excluded here because it
  //    carries a per-field errors[] list handled below.
  const code = getErrorCode(err);
  if (code && code !== 'VALIDATION_ERROR') {
    const curated = getCuratedErrorMessage(code);
    if (curated) return curated;
  }

  if (e?.error?.detail) return e.error.detail;
  if (e?.error?.message) return e.error.message;

  const data = e?.response?.data ?? e;

  if (data?.code && data.code !== 'VALIDATION_ERROR') {
    return data.message || fallback;
  }

  if (data?.code === 'VALIDATION_ERROR') {
    return data?.errors?.[0] || data?.message || fallback;
  }

  return data?.message || e?.message || fallback;
}

export function getErrorCode(err: unknown): string | null {
  const e = err as ApiErrorLike;
  return (
    e?.response?.data?.code ||
    e?.code ||
    e?.error?.code ||
    null
  );
}

/**
 * The backend's `meta.request_id` for this error, or `null` when unavailable
 * — e.g. client.ts's own NETWORK_ERROR fallback (client.ts:104-121) always
 * sets `meta.request_id: null` because no response was ever received to
 * carry one. Never fabricate an id here — `null` means "no request ever
 * reached/returned from the backend for this attempt," which is itself
 * meaningful signal, not a gap to paper over.
 */
export function getErrorRequestId(err: unknown): string | null {
  const e = err as ApiErrorLike;
  return e?.meta?.request_id ?? e?.response?.data?.meta?.request_id ?? null;
}

/**
 * Build a client-side error object with the same shape the API client rejects
 * with ({ code, message, detail }), so existing pages can keep using
 * getErrorCode() / getErrorMessage() on flow-level failures that never reach
 * the network — e.g. a V2 login/begin decision that is not OTP (register /
 * oauth / sso).
 */
export function authError(code: string, message: string): ApiErrorLike {
  return { code, message, detail: message };
}
