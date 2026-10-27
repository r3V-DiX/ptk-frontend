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

import { ErrorCodes, V2ErrorCodes, type ValidationErrorItem } from '@/types/api/base-response.types';

/** Map backend error codes to friendly user-facing messages. */
const CODE_MESSAGES: Partial<Record<string, string>> = {
  // ── Transport & Client Synthetic ──────────────────────────────────────────
  [ErrorCodes.NETWORK_ERROR]:
    'Network error. Check your connection and try again.',
  [ErrorCodes.TIMEOUT_ERROR]:
    'Request timed out. The server took too long to respond. Please try again.',
  [ErrorCodes.UNKNOWN_ERROR]:
    'An unexpected error occurred. Please try again.',

  // ── General & HTTP Codes ──────────────────────────────────────────────────
  [ErrorCodes.UNAUTHORIZED]:
    'You are not authenticated. Please sign in to continue.',
  [ErrorCodes.FORBIDDEN]:
    'You do not have permission to perform this action.',
  [ErrorCodes.SESSION_INVALID]:
    'Your session is invalid or has expired. Please sign in again.',
  [ErrorCodes.ACCOUNT_INACTIVE]:
    'Your account is inactive. Please contact support.',
  [ErrorCodes.NOT_FOUND]:
    'The requested resource was not found.',
  [ErrorCodes.BAD_REQUEST]:
    'Invalid request parameters. Please verify and try again.',
  [ErrorCodes.VALIDATION_ERROR]:
    'Please correct the highlighted errors and try again.',
  [ErrorCodes.INTERNAL_ERROR]:
    'An unexpected server error occurred. Our team has been notified.',
  [ErrorCodes.RATE_LIMITED]:
    'Too many requests. Please wait a moment and try again.',
  [ErrorCodes.CONFLICT]:
    'The request could not be completed due to a conflict with the current resource state.',
  [ErrorCodes.CONCURRENCY_ERROR]:
    'The operation encountered a concurrent modification conflict. Please retry.',

  // ── Scans ─────────────────────────────────────────────────────────────────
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

  // ── Bulk scans ────────────────────────────────────────────────────────────
  [ErrorCodes.BULK_NOT_FOUND]:
    'Bulk scan not found.',
  [ErrorCodes.BULK_LIMIT_EXCEEDED]:
    'The number of targets exceeds the allowed limit for bulk scanning.',
  [ErrorCodes.BULK_CANNOT_CANCEL]:
    'This bulk scan cannot be cancelled in its current state.',
  [ErrorCodes.BULK_NOT_COMPLETE]:
    'The bulk scan is still in progress.',

  // ── Findings & Reports ────────────────────────────────────────────────────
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

  // ── Scheduled scans ───────────────────────────────────────────────────────
  [ErrorCodes.SCHEDULE_NOT_FOUND]:
    'Scheduled scan not found.',
  [ErrorCodes.SCHEDULE_LIMIT]:
    'You have reached the maximum number of active scheduled scans.',
  [ErrorCodes.SCHEDULE_INVALID_CRON]:
    'The specified recurrence cron schedule expression is invalid.',

  // ── Workspace & Organization ──────────────────────────────────────────────
  [ErrorCodes.WORKSPACE_ORG_MISMATCH]:
    'The selected workspace belongs to a different organization.',
  [ErrorCodes.ORGANIZATION_UNAVAILABLE]:
    'This organization is not available.',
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
  [ErrorCodes.REQUEST_CANCELLED]:
    'The request was cancelled.',
  // ── Scans — extended ─────────────────────────────────────────────────────
  [ErrorCodes.SCAN_SSRF_BLOCKED]:
    'This target is not allowed for scanning.',

  // ── Tools ─────────────────────────────────────────────────────────────────
  [ErrorCodes.TOOL_DISABLED]:
    'This feature is currently disabled.',
  [ErrorCodes.TOOL_IN_MAINTENANCE]:
    'This feature is temporarily under maintenance. Please try again later.',

  // ── Entitlements & Permissions ────────────────────────────────────────────
  [ErrorCodes.ENTITLEMENT_REQUIRED]:
    'Your plan does not include this feature. Upgrade to access it.',
  [ErrorCodes.PERMISSION_DENIED]:
    'You do not have permission to perform this action.',
  [ErrorCodes.ORGANIZATION_OWNER_REQUIRED]:
    'This action requires organization owner permissions.',

  // ── Assignments ───────────────────────────────────────────────────────────
  [ErrorCodes.ASSIGNMENT_USER_NOT_FOUND]:
    'The assigned user could not be found.',
  [ErrorCodes.ASSIGNMENT_USER_INACTIVE]:
    "The assigned user's account is inactive.",
  [ErrorCodes.ASSIGNMENT_USER_DELETED]:
    "The assigned user's account has been deleted.",

  // ── Comments ──────────────────────────────────────────────────────────────
  [ErrorCodes.COMMENT_TOO_LONG]:
    'Your comment is too long. Please shorten it and try again.',

  // ── Retests ───────────────────────────────────────────────────────────────
  [ErrorCodes.RETEST_ALREADY_ACTIVE]:
    'A retest is already in progress for this finding.',
  [ErrorCodes.RETEST_FINDING_NOT_OPEN]:
    'Retests can only be requested for open findings.',
  [ErrorCodes.RETEST_NOT_FOUND]:
    'The requested retest could not be found.',
  [ErrorCodes.RETEST_INVALID_TRANSITION]:
    'This retest status change is not allowed.',
  [ErrorCodes.RETEST_FORBIDDEN]:
    'You do not have permission to manage this retest.',

  ['PLAN_LIMIT_EXCEEDED']:
    'You have reached your current plan limit. Please upgrade to continue.',
  ['QUOTA_EXCEEDED']:
    'You have exceeded your account quota limit for this resource.',
  ['CONSENT_REQUIRED']:
    'Updated terms and consent confirmation is required to proceed.',
  ['CONSENT_OUTDATED']:
    'Your consent terms are outdated. Please review and confirm the latest terms.',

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
  [V2ErrorCodes.DISPOSABLE_EMAIL_REJECTED]:
    'Temporary or disposable email addresses are not permitted. Please use a permanent email address.',
  [V2ErrorCodes.ACCOUNT_ALREADY_EXISTS]:
    'An account already exists for this email. Try signing in.',
  [V2ErrorCodes.INVALID_ACCOUNT_TYPE]:
    'This account type is not supported.',
  [V2ErrorCodes.INVALID_OAUTH_PROVIDER]:
    'This sign-in provider is not supported.',
  [V2ErrorCodes.SUBJECT_ALREADY_LINKED]:
    'This account is already linked to another sign-in provider.',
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
 * Normalized to handle lowercase, mixed-case, or trimmed codes.
 */
export function getCuratedErrorMessage(code: string | null | undefined): string | undefined {
  if (!code || typeof code !== 'string') return undefined;
  const trimmed = code.trim();
  if (!trimmed) return undefined;
  const upper = trimmed.toUpperCase();
  return CODE_MESSAGES[upper] || CODE_MESSAGES[trimmed];
}

/**
 * Extract full error details from any error thrown by ptkClient, authClient, or raw AxiosError.
 * Returns an object with code, detail, message, request_id, status_code, and errors list.
 */
export interface ExtractedApiError {
  code: string | null;
  detail: string | null;
  message: string | null;
  request_id: string | null;
  status_code: number | null;
  errors: ValidationErrorItem[] | null;
}

export function extractApiErrorDetails(err: unknown): ExtractedApiError {
  if (!err) {
    return { code: null, detail: null, message: null, request_id: null, status_code: null, errors: null };
  }

  // Primitive string error
  if (typeof err === 'string') {
    const trimmed = err.trim();
    return {
      code: null,
      detail: trimmed || null,
      message: trimmed || null,
      request_id: null,
      status_code: null,
      errors: null,
    };
  }

  if (typeof err !== 'object') {
    return { code: null, detail: null, message: null, request_id: null, status_code: null, errors: null };
  }

  const e = err as Record<string, unknown>;
  const response = e.response as Record<string, unknown> | undefined;
  const responseData = (response?.data && typeof response.data === 'object' ? response.data : undefined) as Record<string, unknown> | undefined;
  const errorObj = (e.error && typeof e.error === 'object' ? e.error : undefined) as Record<string, unknown> | undefined;
  const respErrorObj = (responseData?.error && typeof responseData.error === 'object' ? responseData.error : undefined) as Record<string, unknown> | undefined;

  // Code resolution
  const code =
    (errorObj?.code as string | undefined) ||
    (respErrorObj?.code as string | undefined) ||
    (responseData?.code as string | undefined) ||
    (typeof e.code === 'string' ? e.code : undefined) ||
    null;

  // Detail resolution (strictly strings, guarding against FastAPI array details)
  const detail =
    (typeof errorObj?.detail === 'string' ? errorObj.detail : undefined) ||
    (typeof respErrorObj?.detail === 'string' ? respErrorObj.detail : undefined) ||
    (typeof responseData?.detail === 'string' ? responseData.detail : undefined) ||
    (typeof e.detail === 'string' ? e.detail : undefined) ||
    null;

  // Message resolution (including string errors e.g. { error: "Invalid token" })
  const stringError =
    (typeof e.error === 'string' ? e.error : undefined) ||
    (typeof responseData?.error === 'string' ? responseData.error : undefined);

  const msg =
    (typeof e.message === 'string' ? e.message : undefined) ||
    stringError ||
    (typeof responseData?.message === 'string' ? responseData.message : undefined) ||
    (typeof errorObj?.message === 'string' ? errorObj.message : undefined) ||
    (typeof respErrorObj?.message === 'string' ? respErrorObj.message : undefined) ||
    null;

  // Request ID resolution (case-insensitive header inspection)
  const meta = (e.meta || responseData?.meta) as Record<string, unknown> | undefined;
  const respHeaders = response?.headers as Record<string, unknown> | undefined;
  const headerReqId =
    (respHeaders?.['x-request-id'] as string | undefined) ||
    (respHeaders?.['X-Request-Id'] as string | undefined) ||
    (respHeaders?.['X-Request-ID'] as string | undefined);

  const request_id =
    (typeof e.request_id === 'string' ? e.request_id : undefined) ||
    (typeof e.requestId === 'string' ? e.requestId : undefined) ||
    (typeof e._requestId === 'string' ? e._requestId : undefined) ||
    (typeof meta?.request_id === 'string' ? meta.request_id : undefined) ||
    (typeof meta?.requestId === 'string' ? meta.requestId : undefined) ||
    headerReqId ||
    null;

  // Status code resolution (preserve 0 for network offline)
  const status_code =
    (typeof errorObj?.status_code === 'number' ? errorObj.status_code : undefined) ??
    (typeof respErrorObj?.status_code === 'number' ? respErrorObj.status_code : undefined) ??
    (typeof response?.status === 'number' ? response.status : undefined) ??
    (typeof e.statusCode === 'number' ? e.statusCode : undefined) ??
    (typeof e.status_code === 'number' ? e.status_code : undefined) ??
    (typeof errorObj?.statusCode === 'number' ? errorObj.statusCode : undefined) ??
    null;

  // Validation errors resolution (including FastAPI 422 [{ loc, msg }] arrays in detail)
  const rawErrors =
    errorObj?.errors ||
    respErrorObj?.errors ||
    responseData?.errors ||
    e.errors ||
    (Array.isArray(errorObj?.detail) ? errorObj?.detail : undefined) ||
    (Array.isArray(respErrorObj?.detail) ? respErrorObj?.detail : undefined) ||
    (Array.isArray(responseData?.detail) ? responseData?.detail : undefined) ||
    (Array.isArray(e.detail) ? e.detail : undefined);

  let errors: ValidationErrorItem[] | null = null;
  if (Array.isArray(rawErrors)) {
    errors = rawErrors.map((item) => {
      if (typeof item === 'string') {
        return { field: '', message: item };
      }
      if (item && typeof item === 'object') {
        const itemObj = item as Record<string, unknown>;
        let field = '';
        if (Array.isArray(itemObj.loc)) {
          field = itemObj.loc
            .filter((p) => p !== 'body' && p !== 'query' && p !== 'path' && p !== 'header')
            .map((p) => (typeof p === 'number' ? `[${p}]` : String(p)))
            .join('.')
            .replace(/\.\[/g, '[');
        } else if (typeof itemObj.field === 'string') {
          field = itemObj.field;
        } else if (typeof itemObj.loc === 'string') {
          field = itemObj.loc;
        }

        const message = String(itemObj.message || itemObj.msg || itemObj.detail || '');
        return { field, message };
      }
      return { field: '', message: String(item) };
    });
  } else if (rawErrors && typeof rawErrors === 'object') {
    errors = Object.entries(rawErrors as Record<string, unknown>).map(([field, val]) => {
      const message = Array.isArray(val) ? val.join(', ') : String(val || '');
      return { field, message };
    });
  }

  return {
    code,
    detail: detail?.trim() || null,
    message: msg?.trim() || null,
    request_id,
    status_code: status_code ?? null,
    errors,
  };
}

/** Status code fallback messages for when backend sends no detailed body (e.g. proxy 502/503/504). */
const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: 'Bad request. Please verify the provided details.',
  401: 'You are not authenticated. Please sign in to continue.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  408: 'Request timed out. The server took too long to respond. Please try again.',
  413: 'The uploaded file or payload exceeds the allowed size limit.',
  422: 'Validation error. Please verify the provided data.',
  429: 'Too many requests. Please wait a moment and try again.',
  499: 'Request was cancelled.',
  500: 'An unexpected server error occurred. Our team has been notified.',
  502: 'Bad gateway. The upstream service is temporarily unreachable.',
  503: 'Service is temporarily unavailable. Please try again shortly.',
  504: 'Gateway timeout. Upstream service took too long to respond.',
};

/**
 * Detects whether an error message is technical, a stack trace, database query,
 * or raw internal exception rather than a safe user-facing message.
 */
export function isTechnicalOrUnsafeMessage(msg: string | null | undefined): boolean {
  if (!msg || typeof msg !== 'string') return true;
  const str = msg.trim();
  if (!str) return true;

  // Generic unhelpful placeholders
  if (
    str === 'An error occurred' ||
    str === 'Internal Server Error' ||
    str === 'Error' ||
    str === 'null' ||
    str === 'undefined'
  ) {
    return true;
  }

  // Bare SCREAMING_SNAKE_CASE single codes without punctuation or lowercase letters (e.g. UNKNOWN_ERROR, INTERNAL_SERVER_ERROR)
  if (/^[A-Z0-9_]{3,}$/.test(str)) {
    return true;
  }

  // Python stack traces and file paths
  if (
    str.includes('Traceback (most recent call last)') ||
    str.includes('File "/') ||
    str.includes('site-packages') ||
    (/\.py"?,\s+line\s+\d+/i.test(str))
  ) {
    return true;
  }

  // Raw Python / database / framework exception patterns
  const technicalKeywords = [
    'OperationalError',
    'IntegrityError',
    'ProgrammingError',
    'DatabaseError',
    'DataError',
    'InterfaceError',
    'SQLAlchemyError',
    'psycopg2',
    'asyncpg',
    'PostgresError',
    'KeyError:',
    'TypeError:',
    'ValueError:',
    'AttributeError:',
    'IndexError:',
    'AssertionError:',
    'NameError:',
    'ZeroDivisionError',
    'SyntaxError:',
    'RuntimeError:',
    'UnboundLocalError:',
    'Starlette',
    'FastAPI',
    'pydantic_core',
    'ValidationError:',
    'ConnectionRefusedError',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'ERR_FAILED',
  ];

  if (technicalKeywords.some((keyword) => str.includes(keyword))) {
    return true;
  }

  // Raw SQL queries, statements, or syntax errors (avoid false positives on plain English phrases like "Please select a target from the list")
  const sqlPatterns = [
    /\bSELECT\s+\*\s+FROM\b/i,
    /\bSELECT\s+[a-zA-Z0-9_,\s.`"']+\s+FROM\s+["'`]?[a-zA-Z0-9_.]+(?:\s+(?:WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|GROUP\s+BY|ORDER\s+BY|HAVING|LIMIT|OFFSET|UNION)\b|[;`"']|$)/i,
    /\bINSERT\s+INTO\s+["'`]?\w+["'`]?\s*(?:\(VALUES|\(|\bDEFAULT\s+VALUES\b)/i,
    /\bUPDATE\s+["'`]?\w+["'`]?\s+SET\s+\w+\s*=/i,
    /\bDELETE\s+FROM\s+["'`]?\w+["'`]?\s+(?:WHERE\b|;|$)/i,
    /\b(DROP|ALTER|TRUNCATE)\s+TABLE\s+["'`]?\w+["'`]?/i,
    /\b(syntax error at or near|column "[^"]+" does not exist|relation "[^"]+" does not exist|table "[^"]+" does not exist|could not connect to server|duplicate key value violates unique constraint)\b/i,
  ];

  if (sqlPatterns.some((pattern) => pattern.test(str))) {
    return true;
  }

  // Python dict/object reprs or memory addresses e.g. <User object at 0x7f8...> or {'detail': ...}
  if (/^<.*?at 0x[0-9a-fA-F]+>/.test(str) || /^\{['"].*?['"]\s*:/.test(str)) {
    return true;
  }

  return false;
}

/**
 * Extract a user-facing error string from any error.
 * Priority:
 *   1. Curated message for error code (via CODE_MESSAGES) or numeric HTTP code
 *   2. First validation error message (if code === VALIDATION_ERROR or errors list present)
 *   3. detail string (when safe and non-technical)
 *   4. message string (when safe and non-technical)
 *   5. Curated HTTP status code message
 *   6. fallback default string
 */
export function extractApiError(
  err: unknown,
  fallback = 'An unexpected error occurred.',
): string {
  if (err === null || err === undefined) return fallback;

  if (typeof err === 'string') {
    return isTechnicalOrUnsafeMessage(err) ? fallback : err.trim();
  }

  if (typeof err !== 'object') return fallback;

  const details = extractApiErrorDetails(err);

  // 1. Curated code message (except VALIDATION_ERROR when specific field errors are present,
  //    and except codes where the backend provides a more specific, non-technical detail string)
  if (details.code && (details.code !== ErrorCodes.VALIDATION_ERROR || !details.errors?.length)) {
    // For these codes the backend often provides a more specific message than the generic curated one.
    // Prefer details.detail when it is safe and non-trivial (longer than the generic fallback pattern).
    const detailFirstCodes: string[] = [
      ErrorCodes.FORBIDDEN,
      ErrorCodes.BAD_REQUEST,
      ErrorCodes.NOT_FOUND,
      ErrorCodes.CONFLICT,
      ErrorCodes.RATE_LIMITED,
    ];
    if (
      detailFirstCodes.includes(details.code) &&
      details.detail &&
      !isTechnicalOrUnsafeMessage(details.detail)
    ) {
      return details.detail;
    }
    const curated = getCuratedErrorMessage(details.code);
    if (curated) return curated;
    const numericCode = parseInt(details.code, 10);
    if (!isNaN(numericCode) && HTTP_STATUS_MESSAGES[numericCode]) {
      return HTTP_STATUS_MESSAGES[numericCode];
    }
  }

  // 2. Specific validation error breakdown
  if (details.errors && details.errors.length > 0) {
    const firstErr = details.errors[0];
    if (firstErr.message && !isTechnicalOrUnsafeMessage(firstErr.message)) {
      return firstErr.field ? `${firstErr.field}: ${firstErr.message}` : firstErr.message;
    }
  }

  // 3. Backend detail (skip technical/unsafe strings or generic placeholders)
  if (details.detail && !isTechnicalOrUnsafeMessage(details.detail)) {
    return details.detail;
  }

  // 4. Backend / transport message (skip technical/unsafe strings or generic placeholders)
  if (details.message && !isTechnicalOrUnsafeMessage(details.message)) {
    return details.message;
  }

  // 5. HTTP status code curated message (e.g. 502/503/504/413)
  if (typeof details.status_code === 'number' && HTTP_STATUS_MESSAGES[details.status_code]) {
    return HTTP_STATUS_MESSAGES[details.status_code];
  }

  return fallback;
}

/**
 * Extract a map of { fieldName: errorMessage } from validation errors.
 * Useful for binding to form error states (e.g. React Hook Form, custom form state).
 */
export function extractValidationErrors(err: unknown): Record<string, string> {
  const details = extractApiErrorDetails(err);
  const result: Record<string, string> = {};
  if (Array.isArray(details.errors)) {
    for (const item of details.errors) {
      if (item && item.message) {
        const key = item.field || 'general';
        if (!result[key]) {
          result[key] = item.message;
        }
      }
    }
  }
  return result;
}

/** Backend error codes that mean "this action is blocked by a plan/quota limit". */
const BILLING_RECOVERY_CODES = new Set([
  'PLAN_LIMIT_EXCEEDED',
  'QUOTA_EXCEEDED',
  String(ErrorCodes.SCHEDULE_LIMIT),
  String(ErrorCodes.BULK_LIMIT_EXCEEDED),
]);

export interface RecoveryAction {
  label: string;
  href: string;
}

/**
 * Detects plan/quota-limit errors (by backend error code or HTTP 402) and
 * returns a contextual "Upgrade Plan" recovery action pointing at the
 * existing billing page — or null when the error isn't billing-related.
 * Centralizes a pattern previously duplicated (and string-matched on the
 * rendered message) across several creation forms.
 */
export function getBillingRecoveryAction(err: unknown): RecoveryAction | null {
  const details = extractApiErrorDetails(err);
  const code = details.code?.toUpperCase();
  if ((code && BILLING_RECOVERY_CODES.has(code)) || details.status_code === 402) {
    return { label: 'Upgrade Plan', href: '/dashboard/billing' };
  }
  return null;
}

/**
 * Detects whether a FORBIDDEN error is specifically about target ownership
 * verification being required, as opposed to a generic permission denial.
 * Used to surface a "Verify Ownership" recovery action on the scan review screen.
 */
export function isOwnershipVerificationError(err: unknown): boolean {
  const details = extractApiErrorDetails(err);
  if (details.code !== ErrorCodes.FORBIDDEN) return false;
  const detail = details.detail?.toLowerCase() ?? '';
  return detail.includes('is not verified for organization ownership') || detail.includes('are not verified for organization ownership');
}

/**
 * Detects whether a 403/400 error is because the target is not registered
 * in the organisation at all (as opposed to being unverified).
 * Matches: "is not registered in this organization" / "are not registered".
 * Used to surface an "Add Target" recovery action on the scan review screen.
 */
export function isTargetNotRegisteredError(err: unknown): boolean {
  const details = extractApiErrorDetails(err);
  const detail = details.detail?.toLowerCase() ?? '';
  return detail.includes('not registered in this organization') || detail.includes('not registered in your organization');
}
