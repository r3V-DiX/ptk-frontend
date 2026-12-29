/**
 * Shared error parser for Threat Studio V2 APIs.
 * Handles {error:{code,message,location}}, legacy string errors,
 * 413, 422, 429 (with Retry-After seconds), and network failures.
 */

import type { ParsedApiError } from '../types/threatStudio';

function parseRetryAfter(headers: Record<string, unknown> | undefined): number | undefined {
  if (!headers) return undefined;
  const raw = headers['retry-after'] ?? headers['Retry-After'];
  if (raw == null) return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? Math.ceil(num) : undefined;
}

export function parseApiError(err: unknown): ParsedApiError {
  if (!err || typeof err !== 'object') {
    return {
      code: 'UNKNOWN_ERROR',
      message: typeof err === 'string' && err.trim() ? err : 'An unexpected error occurred.',
      location: null,
    };
  }

  const anyErr = err as {
    message?: string;
    code?: string;
    status_code?: number;
    isAxiosError?: boolean;
    error?: {
      code?: string;
      detail?: unknown;
      status_code?: number;
      message?: string;
      location?: string;
    };
    response?: {
      status?: number;
      headers?: Record<string, unknown>;
      data?: unknown;
    };
    headers?: Record<string, unknown>;
  };

  const status =
    anyErr.error?.status_code ??
    anyErr.status_code ??
    anyErr.response?.status ??
    (anyErr.error?.code === 'TIMEOUT_ERROR' ? 408 : 0);

  const headers = anyErr.response?.headers ?? anyErr.headers;
  const retryAfter = status === 429 ? parseRetryAfter(headers) : undefined;

  // Explicit network or timeout error (client-side connection failure or timeout)
  if (
    anyErr.error?.code === 'NETWORK_ERROR' ||
    anyErr.code === 'NETWORK_ERROR' ||
    (anyErr.isAxiosError && !anyErr.response && !status)
  ) {
    return {
      code: 'NETWORK_ERROR',
      message: anyErr.message || 'Network error: unable to reach the server. Please check your connection.',
      location: null,
    };
  }

  if (anyErr.error?.code === 'TIMEOUT_ERROR' || status === 408) {
    return {
      code: 'TIMEOUT_ERROR',
      message: 'Request timed out. Please try again.',
      location: null,
    };
  }

  if (status === 413) {
    return {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Payload exceeds the 10 MB size limit.',
      location: 'body',
    };
  }

  if (status === 429) {
    const waitText = retryAfter != null ? ` Please wait ${retryAfter}s before retrying.` : '';
    return {
      code: 'RATE_LIMITED',
      message: `Too many requests.${waitText}`,
      location: null,
      retryAfter,
    };
  }

  // Extract error data from ptkClient transformed envelope, Axios response, or direct properties
  const responseData = anyErr.response?.data;
  const rawDetail =
    anyErr.error?.detail ??
    (responseData && typeof responseData === 'object' && 'detail' in responseData ? (responseData as any).detail : undefined);

  // Case 1: Structured detail object: { code: "NO_COMPLETED_SCAN", message: "...", location: "..." }
  if (rawDetail && typeof rawDetail === 'object' && !Array.isArray(rawDetail)) {
    const d = rawDetail as Record<string, unknown>;
    return {
      code: String(d.code || `HTTP_${status || 500}`),
      message: String(d.message || 'Request failed.'),
      location: d.location != null ? String(d.location) : null,
      retryAfter,
    };
  }

  // Case 2: New envelope: { error: { code, message, location } }
  if (
    responseData &&
    typeof responseData === 'object' &&
    'error' in responseData &&
    responseData.error &&
    typeof responseData.error === 'object'
  ) {
    const env = responseData.error as Record<string, unknown>;
    return {
      code: String(env.code || `HTTP_${status || 500}`),
      message: String(env.message || 'Request failed.'),
      location: env.location != null ? String(env.location) : null,
      retryAfter,
    };
  }

  // Case 3: ptkClient direct error when code is not generic 'API_ERROR'
  if (anyErr.error && typeof anyErr.error === 'object' && anyErr.error.code && anyErr.error.code !== 'API_ERROR') {
    return {
      code: String(anyErr.error.code),
      message: String(anyErr.error.message || anyErr.message || 'Request failed.'),
      location: anyErr.error.location != null ? String(anyErr.error.location) : null,
      retryAfter,
    };
  }

  // Case 4: String detail
  if (typeof rawDetail === 'string' && rawDetail.trim()) {
    return {
      code: status === 422 ? 'VALIDATION_ERROR' : `HTTP_${status || 500}`,
      message: rawDetail,
      location: null,
      retryAfter,
    };
  }

  // Case 5: FastAPI validation error array: [{ loc, msg }]
  if (Array.isArray(rawDetail) && rawDetail.length > 0) {
    const first = rawDetail[0] as Record<string, unknown>;
    const loc = Array.isArray(first?.loc) ? first.loc.join('.') : null;
    return {
      code: 'VALIDATION_ERROR',
      message: String(first?.msg || 'Validation failed.'),
      location: loc,
      retryAfter,
    };
  }

  // Case 6: String response payload
  if (typeof responseData === 'string' && responseData.trim()) {
    return {
      code: `HTTP_${status || 500}`,
      message: responseData,
      location: null,
      retryAfter,
    };
  }

  return {
    code: `HTTP_${status || 500}`,
    message: anyErr.message || 'Request failed.',
    location: null,
    retryAfter,
  };
}
