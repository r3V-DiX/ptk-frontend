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
  [ErrorCodes.SCAN_INVALID_TOOL]:
    'One or more selected security tools are invalid or unavailable.',
  [ErrorCodes.SCAN_INVALID_TARGET]:
    'The specified scan target is invalid or unreachable.',
  [ErrorCodes.SCAN_NOT_COMPLETE]:
    'This scan has not completed yet.',
  [ErrorCodes.BULK_NOT_FOUND]:
    'Bulk scan not found.',
  [ErrorCodes.BULK_LIMIT_EXCEEDED]:
    'The number of targets exceeds the allowed limit for bulk scanning.',
  [ErrorCodes.BULK_CANNOT_CANCEL]:
    'This bulk scan cannot be cancelled in its current state.',
  [ErrorCodes.BULK_NOT_COMPLETE]:
    'The bulk scan is still in progress.',
  [ErrorCodes.FINDING_NOT_FOUND]:
    'Finding not found.',
  [ErrorCodes.FINDING_NO_CHANGES]:
    'No updates provided for this finding.',
  [ErrorCodes.REPORT_NOT_READY]:
    'The requested report deliverable is still generating. Please check back shortly.',
  [ErrorCodes.REPORT_NOT_FOUND]:
    'Report deliverable not found.',
  [ErrorCodes.REPORT_FORMAT_INVALID]:
    'The requested report export format is not supported.',
  [ErrorCodes.REPORT_GENERATE_FAILED]:
    'Failed to generate the report deliverable. Please try again.',
  [ErrorCodes.SCHEDULE_NOT_FOUND]:
    'Scheduled scan not found.',
  [ErrorCodes.SCHEDULE_LIMIT]:
    'You have reached the maximum number of active scheduled scans.',
  [ErrorCodes.SCHEDULE_INVALID_CRON]:
    'The specified recurrence cron schedule expression is invalid.',
  [ErrorCodes.INTERNAL_ERROR]:
    'An unexpected server error occurred. Our team has been notified.',
  [ErrorCodes.RATE_LIMITED]:
    'Too many requests. Please wait a moment and try again.',
  [ErrorCodes.WORKSPACE_ORG_MISMATCH]:
    'The selected workspace belongs to a different organization.',
  [ErrorCodes.CONFLICT]:
    'The request could not be completed due to a conflict with the current resource state.',
  [ErrorCodes.CONCURRENCY_ERROR]:
    'The operation encountered a concurrent modification conflict. Please retry.',
  [ErrorCodes.ORGANIZATION_ALREADY_ARCHIVED]:
    'This organization has already been archived.',
  [ErrorCodes.CANNOT_DELETE_PERSONAL_WORKSPACE]:
    'Personal workspaces cannot be deleted.',
  [ErrorCodes.IDEMPOTENCY_KEY_CONFLICT]:
    'This idempotency key was previously used with different parameters.',
  [ErrorCodes.MEMBER_NOT_FOUND]:
    'Organization membership not found.',
  [ErrorCodes.DOMAIN_CLAIMED]:
    'This domain is already claimed by an organization.',
  [ErrorCodes.DOMAIN_INVALID]:
    'The specified domain name is invalid.',
  NETWORK_ERROR:
    'Network error. Check your connection and try again.',
  TIMEOUT_ERROR:
    'Request timed out. The server took too long to respond. Please try again.',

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

/**
 * Extract full error details from a ptkClient rejection.
 * Returns an object with code, detail, message, request_id, and status_code.
 * Use this when you need to preserve the backend error code and request_id
 * for logging or debugging, rather than collapsing to a generic message.
 */
export interface ExtractedApiError {
  code: string | null;
  detail: string | null;
  message: string | null;
  request_id: string | null;
  status_code: number | null;
  errors: Array<{ field: string; message: string }> | null;
}

export function extractApiErrorDetails(err: unknown): ExtractedApiError {
  if (!err || typeof err !== 'object') {
    return { code: null, detail: null, message: null, request_id: null, status_code: null, errors: null };
  }

  const e = err as Record<string, unknown>;

  const code        = (e.error as Record<string, unknown> | undefined)?.code as string | undefined;
  const detail      = (e.error as Record<string, unknown> | undefined)?.detail as string | undefined;
  const msg         = e.message as string | undefined;
  const request_id  = (e.meta as Record<string, unknown> | undefined)?.request_id as string | undefined;
  const status_code = (e.error as Record<string, unknown> | undefined)?.status_code as number | undefined;
  const errors      = (e.error as Record<string, unknown> | undefined)?.errors as Array<{ field: string; message: string }> | undefined;

  return {
    code: code ?? null,
    detail: detail ?? null,
    message: msg ?? null,
    request_id: request_id ?? null,
    status_code: status_code ?? null,
    errors: errors ?? null,
  };
}
