/**
 * src/features/auth/utils/auth-errors.ts
 *
 * Shared error helpers for the auth feature (FI-A3.0).
 * Re-exports and delegates to central error utilities in src/lib/utils/api-error.ts.
 */

import {
  extractApiError,
  extractApiErrorDetails,
  type ExtractedApiError,
} from '@/lib/utils/api-error';

/**
 * The error shapes the API client surfaces. Kept for backwards-compatibility.
 */
export interface ApiErrorLike {
  response?: { status?: number; data?: ApiErrorLike };
  error?: ApiErrorLike;
  statusCode?: number;
  status_code?: number;
  code?: string;
  message?: string;
  detail?: string;
  errors?: Array<string | { field?: string; message?: string }>;
  meta?: { request_id?: string | null };
}

export function getErrorStatus(err: unknown): number {
  return extractApiErrorDetails(err).status_code ?? 0;
}

export function getErrorCode(err: unknown): string | null {
  return extractApiErrorDetails(err).code;
}

export function getErrorRequestId(err: unknown): string | null {
  return extractApiErrorDetails(err).request_id;
}

export function getErrorMessage(err: unknown, fallback = 'An unexpected error occurred.'): string {
  const msg = extractApiError(err, fallback);
  if (/^Too many requests\.\s*Limit:/i.test(msg)) {
    return 'Too many attempts. Please wait a few minutes before trying again.';
  }
  return msg;
}

/**
 * Build a client-side error object with the standard ErrorResponse shape,
 * so existing pages can keep using getErrorCode() / getErrorMessage() on
 * flow-level failures that never reach the network.
 */
export function authError(code: string, message: string): ApiErrorLike {
  return {
    code,
    message,
    detail: message,
    status_code: 400,
    error: {
      code,
      message,
      detail: message,
      status_code: 400,
    },
  };
}

