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

import { ErrorCodes, V2ErrorCodes } from '@/types/api/base-response.types';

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

  // ── Auth V2 (FI-A3.0) — app/api/v2/auth/deps.py _ERROR_MAP ────────────────
  [V2ErrorCodes.ACCOUNT_LOCKED]:
    'Your account is locked. Contact support to regain access.',
  [V2ErrorCodes.ACCOUNT_SUSPENDED]:
    'Your account has been suspended. Contact support for details.',
  [V2ErrorCodes.ACCOUNT_DISABLED]:
    'Your account has been disabled. Contact support to re-enable it.',
  [V2ErrorCodes.LOGIN_BLOCKED]:
    'This login attempt was blocked. Please try again in a few minutes.',
  [V2ErrorCodes.SESSION_REVOKED]:
    'Your session was revoked. Please sign in again.',
  [V2ErrorCodes.SESSION_EXPIRED]:
    'Your session has expired. Please sign in again.',
  [V2ErrorCodes.SESSION_INVALID]:
    'Your session is no longer valid. Please sign in again.',
  [V2ErrorCodes.SESSION_NOT_FOUND]:
    'Session not found. Please sign in again.',
  [V2ErrorCodes.VERIFICATION_NOT_FOUND]:
    'The verification request was not found. Please request a new code.',
  [V2ErrorCodes.VERIFICATION_EXPIRED]:
    'This code has expired. Please request a new one.',
  [V2ErrorCodes.VERIFICATION_INVALID]:
    'This code is not valid. Please check and try again.',
  [V2ErrorCodes.VERIFICATION_ALREADY_USED]:
    'This code has already been used. Please request a new one.',
  [V2ErrorCodes.VERIFICATION_ATTEMPTS_EXHAUSTED]:
    'Too many incorrect attempts. Please request a new code.',
  [V2ErrorCodes.IDENTITY_NOT_FOUND]:
    'No account was found for this email.',
  [V2ErrorCodes.INVALID_EMAIL]:
    'Please enter a valid email address.',
  [V2ErrorCodes.PUBLIC_EMAIL_REJECTED]:
    'This email provider is not allowed. Use a work email address.',
  [V2ErrorCodes.ACCOUNT_ALREADY_EXISTS]:
    'An account already exists for this email. Try signing in.',
  [V2ErrorCodes.INVALID_ACCOUNT_TYPE]:
    'This account type is not supported.',
  [V2ErrorCodes.INVALID_OAUTH_PROVIDER]:
    'This sign-in provider is not supported.',
  [V2ErrorCodes.SUBJECT_ALREADY_LINKED]:
    'This account is already linked to another sign-in provider.',
  [V2ErrorCodes.ORGANIZATION_UNAVAILABLE]:
    'This organization is not available.',
  [V2ErrorCodes.WORKSPACE_UNAVAILABLE]:
    'This workspace is not available.',
  [V2ErrorCodes.ORGANIZATION_NOT_IN_MEMBERSHIPS]:
    'You are not a member of this organization.',
  [V2ErrorCodes.WORKSPACE_NOT_IN_MEMBERSHIPS]:
    'You are not a member of this workspace.',
  [V2ErrorCodes.FEATURE_NOT_ENABLED]:
    'This feature is not enabled for your workspace.',
  [V2ErrorCodes.JOIN_DECISION_ERROR]:
    'We could not determine how to join your organization. Contact support.',
};

/**
 * Look up a curated, user-facing message for a backend error code from the
 * central CODE_MESSAGES map. Returns undefined when the code is unknown, so
 * callers can fall back to the raw detail/message.
 */
export function getCuratedErrorMessage(code: string | null | undefined): string | undefined {
  if (!code) return undefined;
  return CODE_MESSAGES[code];
}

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

  const curated = getCuratedErrorMessage(code);
  if (curated) return curated;
  if (detail) return detail;
  if (msg)    return msg;

  return fallback;
}
