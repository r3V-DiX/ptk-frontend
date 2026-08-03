/**
 * src/lib/utils/api-error.ts
 *
 * Extracts a user-facing message from any error thrown by ptkClient.
 *
 * ptkClient normalises all errors into ErrorResponse shape before rejection:
 *   { error: { code: string, detail: string, status_code: number }, message: string }
 *
 * Usage:
 *   catch (err) { setError(extractApiError(err)) }
 */

import { ErrorCodes } from '@/types/api/base-response.types';

/** Map backend error codes to friendly user-facing messages. */
const CODE_MESSAGES: Partial<Record<string, string>> = {
  [ErrorCodes.SCAN_ACTIVE]:
    'This scan is still active. Cancel it first, then delete.',
  [ErrorCodes.SCAN_NOT_FOUND]:
    'Scan not found.',
  [ErrorCodes.SCAN_CANNOT_CANCEL]:
    'This scan cannot be cancelled in its current state.',
  [ErrorCodes.FINDING_NOT_FOUND]:
    'Finding not found.',
  [ErrorCodes.RATE_LIMITED]:
    'Too many requests. Please wait a moment and try again.',
  NETWORK_ERROR:
    'Network error. Check your connection and try again.',
};

/**
 * Extract a user-facing error string from a ptkClient rejection.
 * Falls back to `fallback` if no structured message is available.
 */
export function extractApiError(
  err: unknown,
  fallback = 'An unexpected error occurred.',
): string {
  if (!err || typeof err !== 'object') return fallback;

  const e = err as Record<string, unknown>;

  // Structured ErrorResponse from ptkClient — check code first
  const code   = (e.error as Record<string, unknown> | undefined)?.code as string | undefined;
  const detail = (e.error as Record<string, unknown> | undefined)?.detail as string | undefined;
  const msg    = e.message as string | undefined;

  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code]!;
  if (detail) return detail;
  if (msg)    return msg;

  return fallback;
}
