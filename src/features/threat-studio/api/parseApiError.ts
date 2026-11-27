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
    response?: {
      status?: number;
      headers?: Record<string, unknown>;
      data?: unknown;
    };
  };

  // Network error (no response)
  if (!anyErr.response) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Network error: unable to reach the server. Please check your connection.',
      location: null,
    };
  }

  const status = anyErr.response.status ?? 0;
  const headers = anyErr.response.headers;
  const data = anyErr.response.data as Record<string, unknown> | string | undefined;
  const retryAfter = status === 429 ? parseRetryAfter(headers) : undefined;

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

  // New envelope: { error: { code, message, location } }
  if (data && typeof data === 'object' && 'error' in data && data.error && typeof data.error === 'object') {
    const env = data.error as Record<string, unknown>;
    return {
      code: String(env.code || `HTTP_${status || 500}`),
      message: String(env.message || 'Request failed.'),
      location: env.location != null ? String(env.location) : null,
      retryAfter,
    };
  }

  // Legacy FastAPI / string detail
  if (data && typeof data === 'object' && 'detail' in data) {
    const detail = data.detail;
    if (typeof detail === 'string') {
      return {
        code: status === 422 ? 'VALIDATION_ERROR' : `HTTP_${status || 500}`,
        message: detail,
        location: null,
        retryAfter,
      };
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as Record<string, unknown>;
      const loc = Array.isArray(first?.loc) ? first.loc.join('.') : null;
      return {
        code: 'VALIDATION_ERROR',
        message: String(first?.msg || 'Validation failed.'),
        location: loc,
        retryAfter,
      };
    }
  }

  if (typeof data === 'string' && data.trim()) {
    return {
      code: `HTTP_${status || 500}`,
      message: data,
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
