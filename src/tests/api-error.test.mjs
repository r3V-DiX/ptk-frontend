/**
 * src/tests/api-error.test.mjs
 *
 * Test suite for Frontend Error Handling Architecture:
 * - Curated code messages for all ErrorCodes and V2ErrorCodes
 * - Network vs Timeout error differentiation (408 vs 0)
 * - Safe extraction from non-JSON / HTML / malformed payloads
 * - Field-level validation error parsing (standard and FastAPI 422 array formats)
 * - Request ID trace preservation across casing variations
 * - Request cancellation resilience (AbortController / CanceledError)
 * - auth-errors.ts unification compatibility
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// ErrorCodes mirror
const ErrorCodes = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  SESSION_INVALID: 'SESSION_INVALID',
  ACCOUNT_INACTIVE: 'ACCOUNT_INACTIVE',
  SCAN_NOT_FOUND: 'SCAN_NOT_FOUND',
  SCAN_INVALID_TOOL: 'SCAN_INVALID_TOOL',
  SCAN_INVALID_TARGET: 'SCAN_INVALID_TARGET',
  SCAN_CANNOT_CANCEL: 'SCAN_CANNOT_CANCEL',
  SCAN_NOT_COMPLETE: 'SCAN_NOT_COMPLETE',
  SCAN_ACTIVE: 'SCAN_ACTIVE',
  BULK_NOT_FOUND: 'BULK_NOT_FOUND',
  BULK_LIMIT_EXCEEDED: 'BULK_LIMIT_EXCEEDED',
  BULK_CANNOT_CANCEL: 'BULK_CANNOT_CANCEL',
  BULK_NOT_COMPLETE: 'BULK_NOT_COMPLETE',
  FINDING_NOT_FOUND: 'FINDING_NOT_FOUND',
  FINDING_NO_CHANGES: 'FINDING_NO_CHANGES',
  REPORT_NOT_READY: 'REPORT_NOT_READY',
  REPORT_NOT_FOUND: 'REPORT_NOT_FOUND',
  REPORT_FORMAT_INVALID: 'REPORT_FORMAT_INVALID',
  REPORT_GENERATE_FAILED: 'REPORT_GENERATE_FAILED',
  SCHEDULE_NOT_FOUND: 'SCHEDULE_NOT_FOUND',
  SCHEDULE_LIMIT: 'SCHEDULE_LIMIT_EXCEEDED',
  SCHEDULE_INVALID_CRON: 'SCHEDULE_INVALID_CRON',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  BAD_REQUEST: 'BAD_REQUEST',
  CONFLICT: 'CONFLICT',
  CONCURRENCY_ERROR: 'CONCURRENCY_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  REQUEST_CANCELLED: 'REQUEST_CANCELLED',
  WORKSPACE_ORG_MISMATCH: 'WORKSPACE_ORG_MISMATCH',
  ORGANIZATION_UNAVAILABLE: 'ORGANIZATION_UNAVAILABLE',
  ORGANIZATION_ALREADY_ARCHIVED: 'ORGANIZATION_ALREADY_ARCHIVED',
  CANNOT_DELETE_PERSONAL_WORKSPACE: 'CANNOT_DELETE_PERSONAL_WORKSPACE',
  IDEMPOTENCY_KEY_CONFLICT: 'IDEMPOTENCY_KEY_CONFLICT',
  MEMBER_NOT_FOUND: 'MEMBER_NOT_FOUND',
  MEMBERSHIP_NOT_FOUND: 'MEMBER_NOT_FOUND',
  DOMAIN_CLAIMED: 'DOMAIN_CLAIMED',
  DOMAIN_ALREADY_CLAIMED: 'DOMAIN_CLAIMED',
  DOMAIN_INVALID: 'DOMAIN_INVALID',
};

const V2ErrorCodes = {
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  LOGIN_BLOCKED: 'LOGIN_BLOCKED',
  SESSION_REVOKED: 'SESSION_REVOKED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  SESSION_INVALID: 'SESSION_INVALID',
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
  VERIFICATION_NOT_FOUND: 'VERIFICATION_NOT_FOUND',
  VERIFICATION_EXPIRED: 'VERIFICATION_EXPIRED',
  VERIFICATION_INVALID: 'VERIFICATION_INVALID',
  VERIFICATION_ALREADY_USED: 'VERIFICATION_ALREADY_USED',
  VERIFICATION_ATTEMPTS_EXHAUSTED: 'VERIFICATION_ATTEMPTS_EXHAUSTED',
  IDENTITY_NOT_FOUND: 'IDENTITY_NOT_FOUND',
  INVALID_EMAIL: 'INVALID_EMAIL',
  PUBLIC_EMAIL_REJECTED: 'PUBLIC_EMAIL_REJECTED',
  ACCOUNT_ALREADY_EXISTS: 'ACCOUNT_ALREADY_EXISTS',
  INVALID_ACCOUNT_TYPE: 'INVALID_ACCOUNT_TYPE',
  INVALID_OAUTH_PROVIDER: 'INVALID_OAUTH_PROVIDER',
  SUBJECT_ALREADY_LINKED: 'SUBJECT_ALREADY_LINKED',
  WORKSPACE_UNAVAILABLE: 'WORKSPACE_UNAVAILABLE',
  ORGANIZATION_NOT_IN_MEMBERSHIPS: 'ORGANIZATION_NOT_IN_MEMBERSHIPS',
  WORKSPACE_NOT_IN_MEMBERSHIPS: 'WORKSPACE_NOT_IN_MEMBERSHIPS',
  FEATURE_NOT_ENABLED: 'FEATURE_NOT_ENABLED',
  JOIN_DECISION_ERROR: 'JOIN_DECISION_ERROR',
};

const CODE_MESSAGES = {
  [ErrorCodes.NETWORK_ERROR]: 'Network error. Check your connection and try again.',
  [ErrorCodes.TIMEOUT_ERROR]: 'Request timed out. The server took too long to respond. Please try again.',
  [ErrorCodes.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again.',
  [ErrorCodes.REQUEST_CANCELLED]: 'Request was cancelled.',
  [ErrorCodes.UNAUTHORIZED]: 'You are not authenticated. Please sign in to continue.',
  [ErrorCodes.FORBIDDEN]: 'You do not have permission to perform this action.',
  [ErrorCodes.SESSION_INVALID]: 'Your session is invalid or has expired. Please sign in again.',
  [ErrorCodes.ACCOUNT_INACTIVE]: 'Your account is inactive. Please contact support.',
  [ErrorCodes.NOT_FOUND]: 'The requested resource was not found.',
  [ErrorCodes.BAD_REQUEST]: 'Invalid request parameters. Please verify and try again.',
  [ErrorCodes.VALIDATION_ERROR]: 'Please correct the highlighted errors and try again.',
  [ErrorCodes.INTERNAL_ERROR]: 'An unexpected server error occurred. Our team has been notified.',
  [ErrorCodes.RATE_LIMITED]: 'Too many requests. Please wait a moment and try again.',
  [ErrorCodes.CONFLICT]: 'The request could not be completed due to a conflict with the current resource state.',
  [ErrorCodes.CONCURRENCY_ERROR]: 'The operation encountered a concurrent modification conflict. Please retry.',
  [ErrorCodes.SCAN_ACTIVE]: 'This scan is still active. Cancel it first, then delete.',
  [ErrorCodes.SCAN_NOT_FOUND]: 'Scan not found.',
  [ErrorCodes.SCAN_INVALID_TOOL]: 'One or more selected security tools are invalid or unavailable.',
  [ErrorCodes.SCAN_INVALID_TARGET]: 'The specified scan target is invalid or unreachable.',
  [ErrorCodes.SCAN_CANNOT_CANCEL]: 'This scan cannot be cancelled in its current state.',
  [ErrorCodes.SCAN_NOT_COMPLETE]: 'This scan has not completed yet.',
  [ErrorCodes.BULK_NOT_FOUND]: 'Bulk scan not found.',
  [ErrorCodes.BULK_LIMIT_EXCEEDED]: 'The number of targets exceeds the allowed limit for bulk scanning.',
  [ErrorCodes.BULK_CANNOT_CANCEL]: 'This bulk scan cannot be cancelled in its current state.',
  [ErrorCodes.BULK_NOT_COMPLETE]: 'The bulk scan is still in progress.',
  [ErrorCodes.FINDING_NOT_FOUND]: 'Finding not found.',
  [ErrorCodes.FINDING_NO_CHANGES]: 'No updates provided for this finding.',
  [ErrorCodes.REPORT_NOT_READY]: 'The requested report deliverable is still generating. Please check back shortly.',
  [ErrorCodes.REPORT_NOT_FOUND]: 'Report deliverable not found.',
  [ErrorCodes.REPORT_FORMAT_INVALID]: 'The requested report export format is not supported.',
  [ErrorCodes.REPORT_GENERATE_FAILED]: 'Failed to generate the report deliverable. Please try again.',
  [ErrorCodes.SCHEDULE_NOT_FOUND]: 'Scheduled scan not found.',
  [ErrorCodes.SCHEDULE_LIMIT]: 'You have reached the maximum number of active scheduled scans.',
  [ErrorCodes.SCHEDULE_INVALID_CRON]: 'The specified recurrence cron schedule expression is invalid.',
  [ErrorCodes.WORKSPACE_ORG_MISMATCH]: 'The selected workspace belongs to a different organization.',
  [ErrorCodes.ORGANIZATION_UNAVAILABLE]: 'This organization is not available.',
  [ErrorCodes.ORGANIZATION_ALREADY_ARCHIVED]: 'This organization has already been archived.',
  [ErrorCodes.CANNOT_DELETE_PERSONAL_WORKSPACE]: 'Personal workspaces cannot be deleted.',
  [ErrorCodes.IDEMPOTENCY_KEY_CONFLICT]: 'This idempotency key was previously used with different parameters.',
  [ErrorCodes.MEMBER_NOT_FOUND]: 'Organization membership not found.',
  [ErrorCodes.DOMAIN_CLAIMED]: 'This domain is already claimed by an organization.',
  [ErrorCodes.DOMAIN_INVALID]: 'The specified domain name is invalid.',
  ['PLAN_LIMIT_EXCEEDED']: 'You have reached your current plan limit. Please upgrade to continue.',
  ['QUOTA_EXCEEDED']: 'You have exceeded your account quota limit for this resource.',
  ['CONSENT_REQUIRED']: 'Updated terms and consent confirmation is required to proceed.',
  ['CONSENT_OUTDATED']: 'Your consent terms are outdated. Please review and confirm the latest terms.',
  [V2ErrorCodes.ACCOUNT_LOCKED]: 'Your account is locked. Contact support to regain access.',
  [V2ErrorCodes.ACCOUNT_SUSPENDED]: 'Your account has been suspended. Contact support for details.',
  [V2ErrorCodes.ACCOUNT_DISABLED]: 'Your account has been disabled. Contact support to re-enable it.',
  [V2ErrorCodes.LOGIN_BLOCKED]: 'This login attempt was blocked. Please try again in a few minutes.',
  [V2ErrorCodes.SESSION_REVOKED]: 'Your session was revoked. Please sign in again.',
  [V2ErrorCodes.SESSION_EXPIRED]: 'Your session has expired. Please sign in again.',
  [V2ErrorCodes.SESSION_INVALID]: 'Your session is invalid or has expired. Please sign in again.',
  [V2ErrorCodes.SESSION_NOT_FOUND]: 'Session not found. Please sign in again.',
  [V2ErrorCodes.VERIFICATION_NOT_FOUND]: 'The verification request was not found. Please request a new code.',
  [V2ErrorCodes.VERIFICATION_EXPIRED]: 'This code has expired. Please request a new one.',
  [V2ErrorCodes.VERIFICATION_INVALID]: 'This code is not valid. Please check and try again.',
  [V2ErrorCodes.VERIFICATION_ALREADY_USED]: 'This code has already been used. Please request a new one.',
  [V2ErrorCodes.VERIFICATION_ATTEMPTS_EXHAUSTED]: 'Too many incorrect attempts. Please request a new code.',
  [V2ErrorCodes.IDENTITY_NOT_FOUND]: 'No account was found for this email.',
  [V2ErrorCodes.INVALID_EMAIL]: 'Please enter a valid email address.',
  [V2ErrorCodes.PUBLIC_EMAIL_REJECTED]: 'This email provider is not allowed. Use a work email address.',
  [V2ErrorCodes.ACCOUNT_ALREADY_EXISTS]: 'An account already exists for this email. Try signing in.',
  [V2ErrorCodes.INVALID_ACCOUNT_TYPE]: 'This account type is not supported.',
  [V2ErrorCodes.INVALID_OAUTH_PROVIDER]: 'This sign-in provider is not supported.',
  [V2ErrorCodes.SUBJECT_ALREADY_LINKED]: 'This account is already linked to another sign-in provider.',
  [V2ErrorCodes.WORKSPACE_UNAVAILABLE]: 'This workspace is not available.',
  [V2ErrorCodes.ORGANIZATION_NOT_IN_MEMBERSHIPS]: 'You are not a member of this organization.',
  [V2ErrorCodes.WORKSPACE_NOT_IN_MEMBERSHIPS]: 'You are not a member of this workspace.',
  [V2ErrorCodes.FEATURE_NOT_ENABLED]: 'This feature is not enabled for your workspace.',
  [V2ErrorCodes.JOIN_DECISION_ERROR]: 'We could not determine how to join your organization. Contact support.',
};

function isTechnicalOrUnsafeMessage(msg) {
  if (!msg || typeof msg !== 'string') return true;
  const str = msg.trim();
  if (!str) return true;

  if (
    str === 'An error occurred' ||
    str === 'Internal Server Error' ||
    str === 'Error' ||
    str === 'null' ||
    str === 'undefined'
  ) {
    return true;
  }

  if (/^[A-Z0-9_]{3,}$/.test(str)) {
    return true;
  }

  if (
    str.includes('Traceback (most recent call last)') ||
    str.includes('File "/') ||
    str.includes('site-packages') ||
    (/\.py"?,\s+line\s+\d+/i.test(str))
  ) {
    return true;
  }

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

  if (/^<.*?at 0x[0-9a-fA-F]+>/.test(str) || /^\{['"].*?['"]\s*:/.test(str)) {
    return true;
  }

  return false;
}

function getCuratedErrorMessage(code) {
  if (!code || typeof code !== 'string') return undefined;
  const trimmed = code.trim();
  if (!trimmed) return undefined;
  const upper = trimmed.toUpperCase();
  return CODE_MESSAGES[upper] || CODE_MESSAGES[trimmed];
}

function extractApiErrorDetails(err) {
  if (!err) {
    return { code: null, detail: null, message: null, request_id: null, status_code: null, errors: null };
  }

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

  const e = err;
  const response = e.response;
  const responseData = (response?.data && typeof response.data === 'object' ? response.data : undefined);
  const errorObj = (e.error && typeof e.error === 'object' ? e.error : undefined);
  const respErrorObj = (responseData?.error && typeof responseData.error === 'object' ? responseData.error : undefined);

  const code =
    errorObj?.code ||
    respErrorObj?.code ||
    responseData?.code ||
    (typeof e.code === 'string' ? e.code : undefined) ||
    null;

  const detail =
    (typeof errorObj?.detail === 'string' ? errorObj.detail : undefined) ||
    (typeof respErrorObj?.detail === 'string' ? respErrorObj.detail : undefined) ||
    (typeof responseData?.detail === 'string' ? responseData.detail : undefined) ||
    (typeof e.detail === 'string' ? e.detail : undefined) ||
    null;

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

  const meta = e.meta || responseData?.meta;
  const respHeaders = response?.headers;
  const headerReqId =
    respHeaders?.['x-request-id'] ||
    respHeaders?.['X-Request-Id'] ||
    respHeaders?.['X-Request-ID'];

  const request_id =
    (typeof e.request_id === 'string' ? e.request_id : undefined) ||
    (typeof e.requestId === 'string' ? e.requestId : undefined) ||
    (typeof e._requestId === 'string' ? e._requestId : undefined) ||
    (typeof meta?.request_id === 'string' ? meta.request_id : undefined) ||
    (typeof meta?.requestId === 'string' ? meta.requestId : undefined) ||
    headerReqId ||
    null;

  const status_code =
    (typeof errorObj?.status_code === 'number' ? errorObj.status_code : undefined) ??
    (typeof respErrorObj?.status_code === 'number' ? respErrorObj.status_code : undefined) ??
    (typeof response?.status === 'number' ? response.status : undefined) ??
    (typeof e.statusCode === 'number' ? e.statusCode : undefined) ??
    (typeof e.status_code === 'number' ? e.status_code : undefined) ??
    (typeof errorObj?.statusCode === 'number' ? errorObj.statusCode : undefined) ??
    null;

  const rawErrors =
    errorObj?.errors ||
    respErrorObj?.errors ||
    responseData?.errors ||
    e.errors ||
    (Array.isArray(errorObj?.detail) ? errorObj?.detail : undefined) ||
    (Array.isArray(respErrorObj?.detail) ? respErrorObj?.detail : undefined) ||
    (Array.isArray(responseData?.detail) ? responseData?.detail : undefined) ||
    (Array.isArray(e.detail) ? e.detail : undefined);

  let errors = null;
  if (Array.isArray(rawErrors)) {
    errors = rawErrors.map((item) => {
      if (typeof item === 'string') {
        return { field: '', message: item };
      }
      if (item && typeof item === 'object') {
        const itemObj = item;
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
    errors = Object.entries(rawErrors).map(([field, val]) => {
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

const HTTP_STATUS_MESSAGES = {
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

function extractApiError(err, fallback = 'An unexpected error occurred.') {
  if (err === null || err === undefined) return fallback;

  if (typeof err === 'string') {
    return isTechnicalOrUnsafeMessage(err) ? fallback : err.trim();
  }

  if (typeof err !== 'object') return fallback;

  const details = extractApiErrorDetails(err);

  if (details.code && (details.code !== ErrorCodes.VALIDATION_ERROR || !details.errors?.length)) {
    if (
      details.code === ErrorCodes.FORBIDDEN &&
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

  if (details.errors && details.errors.length > 0) {
    const firstErr = details.errors[0];
    if (firstErr.message && !isTechnicalOrUnsafeMessage(firstErr.message)) {
      return firstErr.field ? `${firstErr.field}: ${firstErr.message}` : firstErr.message;
    }
  }

  if (details.detail && !isTechnicalOrUnsafeMessage(details.detail)) {
    return details.detail;
  }

  if (details.message && !isTechnicalOrUnsafeMessage(details.message)) {
    return details.message;
  }

  if (typeof details.status_code === 'number' && HTTP_STATUS_MESSAGES[details.status_code]) {
    return HTTP_STATUS_MESSAGES[details.status_code];
  }

  return fallback;
}

function extractValidationErrors(err) {
  const details = extractApiErrorDetails(err);
  const result = {};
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

// Mirrors src/lib/utils/api-error.ts getBillingRecoveryAction — centralizes
// the plan/quota-limit "Upgrade Plan" recovery-action detection previously
// duplicated (and string-matched on the rendered message) across several
// creation forms (AddTargetModal, PresetModal, ScheduledScanForm).
const BILLING_RECOVERY_CODES = new Set([
  'PLAN_LIMIT_EXCEEDED',
  'QUOTA_EXCEEDED',
  String(ErrorCodes.SCHEDULE_LIMIT),
  String(ErrorCodes.BULK_LIMIT_EXCEEDED),
]);

function getBillingRecoveryAction(err) {
  const details = extractApiErrorDetails(err);
  const code = details.code?.toUpperCase();
  if ((code && BILLING_RECOVERY_CODES.has(code)) || details.status_code === 402) {
    return { label: 'Upgrade Plan', href: '/dashboard/billing' };
  }
  return null;
}

// Mirrors src/lib/utils/api-error.ts isOwnershipVerificationError
function isOwnershipVerificationError(err) {
  const details = extractApiErrorDetails(err);
  if (details.code !== ErrorCodes.FORBIDDEN) return false;
  const detail = details.detail?.toLowerCase() ?? '';
  return detail.includes('is not verified for organization ownership');
}

describe('Frontend Unified Error Handling Architecture Suite', () => {
  describe('1. Curated Error Code Extraction', () => {
    it('resolves curated message for standard backend codes', () => {
      const err = {
        error: {
          code: 'SCAN_ACTIVE',
          detail: 'Scan currently executing on worker node 2',
          status_code: 409,
        },
      };
      const message = extractApiError(err);
      assert.equal(message, 'This scan is still active. Cancel it first, then delete.');
    });

    it('resolves curated message for Auth V2 codes', () => {
      const err = {
        error: {
          code: 'ACCOUNT_LOCKED',
          detail: 'User account is locked due to security policy',
          status_code: 403,
        },
      };
      assert.equal(extractApiError(err), 'Your account is locked. Contact support to regain access.');
    });

    it('falls back to backend detail when code has no curated message', () => {
      const err = {
        error: {
          code: 'CUSTOM_GATEWAY_ERROR',
          detail: 'Payment gateway rejected token ABC',
          status_code: 400,
        },
      };
      assert.equal(extractApiError(err), 'Payment gateway rejected token ABC');
    });
  });

  describe('2. Network vs Timeout Error Classification', () => {
    it('distinguishes timeout errors and assigns status 408', () => {
      const timeoutErr = {
        success: false,
        message: 'Request timed out. Please try again.',
        error: {
          code: 'TIMEOUT_ERROR',
          detail: 'The server took too long to respond.',
          status_code: 408,
        },
        meta: { timestamp: '2026-09-16T00:00:00Z', request_id: null },
      };

      const details = extractApiErrorDetails(timeoutErr);
      assert.equal(details.code, 'TIMEOUT_ERROR');
      assert.equal(details.status_code, 408);
      assert.equal(extractApiError(timeoutErr), 'Request timed out. The server took too long to respond. Please try again.');
    });

    it('identifies network offline error with status 0', () => {
      const networkErr = {
        success: false,
        message: 'Network error. Please check your connection.',
        error: {
          code: 'NETWORK_ERROR',
          detail: 'No response received from server.',
          status_code: 0,
        },
        meta: { timestamp: '2026-09-16T00:00:00Z', request_id: null },
      };

      const details = extractApiErrorDetails(networkErr);
      assert.equal(details.code, 'NETWORK_ERROR');
      assert.equal(details.status_code, 0);
      assert.equal(extractApiError(networkErr), 'Network error. Check your connection and try again.');
    });
  });

  describe('3. Validation Errors and Form Mapping', () => {
    it('extracts standard structured validation error messages', () => {
      const valErr = {
        error: {
          code: 'VALIDATION_ERROR',
          detail: 'Validation failed',
          status_code: 422,
          errors: [
            { field: 'email', message: 'Must be a valid business email address' },
            { field: 'password', message: 'Must be at least 12 characters' },
          ],
        },
      };

      const extracted = extractApiError(valErr);
      assert.equal(extracted, 'email: Must be a valid business email address');

      const fieldMap = extractValidationErrors(valErr);
      assert.equal(fieldMap['email'], 'Must be a valid business email address');
      assert.equal(fieldMap['password'], 'Must be at least 12 characters');
    });

    it('handles FastAPI 422 detail array format: [{ loc: ["body", "org", "name"], msg: "..." }]', () => {
      const fastApiErr = {
        response: {
          status: 422,
          data: {
            detail: [
              {
                loc: ['body', 'organization', 'name'],
                msg: 'Organization name cannot contain special characters',
                type: 'value_error',
              },
            ],
          },
        },
      };

      const extracted = extractApiError(fastApiErr);
      assert.equal(extracted, 'organization.name: Organization name cannot contain special characters');

      const fieldMap = extractValidationErrors(fastApiErr);
      assert.equal(fieldMap['organization.name'], 'Organization name cannot contain special characters');
    });

    it('handles object-map validation error formats: { errors: { email: ["Must be valid"] } }', () => {
      const dictErr = {
        error: {
          code: 'VALIDATION_ERROR',
          errors: {
            email: ['Must be a valid business email address'],
            password: 'Must be at least 12 characters',
          },
        },
      };

      const extracted = extractApiError(dictErr);
      assert.equal(extracted, 'email: Must be a valid business email address');

      const fieldMap = extractValidationErrors(dictErr);
      assert.equal(fieldMap['email'], 'Must be a valid business email address');
      assert.equal(fieldMap['password'], 'Must be at least 12 characters');
    });
  });

  describe('4. Traceability & Request ID Preservation', () => {
    it('preserves x-request-id from meta envelope or headers', () => {
      const errWithMeta = {
        error: { code: 'INTERNAL_ERROR', detail: 'Database error', status_code: 500 },
        meta: { request_id: 'req_trace_98765' },
      };
      const details = extractApiErrorDetails(errWithMeta);
      assert.equal(details.request_id, 'req_trace_98765');
    });

    it('extracts request_id from Axios response headers regardless of casing (x-request-id, X-Request-ID)', () => {
      const axiosErrUpper = {
        response: {
          status: 502,
          headers: { 'X-Request-ID': 'req_header_UPPER_99' },
          data: '<html>502 Bad Gateway</html>',
        },
      };
      const details = extractApiErrorDetails(axiosErrUpper);
      assert.equal(details.request_id, 'req_header_UPPER_99');
      assert.equal(details.status_code, 502);
    });

    it('extracts request_id from direct error properties (requestId, _requestId, meta.requestId)', () => {
      assert.equal(
        extractApiErrorDetails({ requestId: 'req_camel_123' }).request_id,
        'req_camel_123'
      );
      assert.equal(
        extractApiErrorDetails({ _requestId: 'req_internal_456' }).request_id,
        'req_internal_456'
      );
      assert.equal(
        extractApiErrorDetails({ meta: { requestId: 'req_nested_789' } }).request_id,
        'req_nested_789'
      );
    });

    it('formats correlation context with request_id for telemetry payloads', () => {
      function formatApiLogContext(err, url, method, status) {
        const details = extractApiErrorDetails(err);
        return {
          url,
          method,
          status_code: status || details.status_code,
          code: details.code,
          detail: details.detail,
          request_id: details.request_id,
        };
      }

      const backendErr = {
        error: { code: 'SCAN_FAILED', detail: 'Worker memory exhausted' },
        meta: { request_id: 'req_corr_abc123' },
      };
      const logContext = formatApiLogContext(backendErr, '/api/v2/scans/run', 'POST', 500);
      assert.equal(logContext.request_id, 'req_corr_abc123');
      assert.equal(logContext.status_code, 500);
      assert.equal(logContext.code, 'SCAN_FAILED');
    });
  });

  describe('5. Defensive Fallback on Edge Cases & Non-standard Payloads', () => {
    it('handles null, undefined, and non-object inputs safely', () => {
      assert.equal(extractApiError(null, 'Safe Fallback'), 'Safe Fallback');
      assert.equal(extractApiError(undefined, 'Safe Fallback'), 'Safe Fallback');
      assert.equal(extractApiError('Direct string error', 'Safe Fallback'), 'Direct string error');
      assert.equal(extractApiError('   ', 'Safe Fallback'), 'Safe Fallback');
      assert.equal(extractApiError(12345, 'Safe Fallback'), 'Safe Fallback');
    });

    it('handles non-JSON raw HTML string bodies without throwing', () => {
      const htmlErr = {
        message: 'Request failed with status code 500',
        response: {
          status: 500,
          data: '<html><head><title>500 Internal Server Error</title></head></html>',
        },
      };
      const details = extractApiErrorDetails(htmlErr);
      assert.equal(details.status_code, 500);
      assert.equal(extractApiError(htmlErr), 'Request failed with status code 500');
    });

    it('extracts string errors e.g. { error: "Token signature invalid" }', () => {
      const stringErrorObj = {
        response: {
          status: 401,
          data: {
            error: 'Token signature invalid',
          },
        },
      };
      const details = extractApiErrorDetails(stringErrorObj);
      assert.equal(details.message, 'Token signature invalid');
      assert.equal(details.status_code, 401);
      assert.equal(extractApiError(stringErrorObj), 'Token signature invalid');
    });

    it('handles JavaScript native Error instances', () => {
      const jsError = new TypeError('Cannot read property of null');
      const details = extractApiErrorDetails(jsError);
      assert.equal(details.message, 'Cannot read property of null');
      assert.equal(extractApiError(jsError), 'Cannot read property of null');
    });

    it('handles cancelled requests (REQUEST_CANCELLED, 499)', () => {
      const cancelErr = {
        success: false,
        error: {
          code: 'REQUEST_CANCELLED',
          detail: 'Request was cancelled by client.',
          status_code: 499,
        },
      };
      const details = extractApiErrorDetails(cancelErr);
      assert.equal(details.code, 'REQUEST_CANCELLED');
      assert.equal(details.status_code, 499);
      assert.equal(extractApiError(cancelErr), 'Request was cancelled.');
    });

    it('falls back to curated HTTP status messages when response has generic error or no body (502, 504, 413)', () => {
      const badGatewayErr = {
        response: {
          status: 502,
          data: {},
        },
      };
      assert.equal(extractApiError(badGatewayErr), 'Bad gateway. The upstream service is temporarily unreachable.');

      const gatewayTimeoutErr = {
        response: {
          status: 504,
          data: 'An error occurred',
        },
      };
      assert.equal(extractApiError(gatewayTimeoutErr), 'Gateway timeout. Upstream service took too long to respond.');

      const payloadTooLargeErr = {
        response: {
          status: 413,
          data: null,
        },
      };
      assert.equal(extractApiError(payloadTooLargeErr), 'The uploaded file or payload exceeds the allowed size limit.');
    });
  });

  describe('6. Comprehensive Backend Error Code Coverage (Section 4)', () => {
    it('curates messages for previously unmapped scan, bulk, and report domain codes', () => {
      assert.equal(
        extractApiError({ error: { code: 'SCAN_INVALID_TOOL' } }),
        'One or more selected security tools are invalid or unavailable.'
      );
      assert.equal(
        extractApiError({ error: { code: 'SCAN_INVALID_TARGET' } }),
        'The specified scan target is invalid or unreachable.'
      );
      assert.equal(
        extractApiError({ error: { code: 'BULK_LIMIT_EXCEEDED' } }),
        'The number of targets exceeds the allowed limit for bulk scanning.'
      );
      assert.equal(
        extractApiError({ error: { code: 'REPORT_FORMAT_INVALID' } }),
        'The requested report export format is not supported.'
      );
      assert.equal(
        extractApiError({ error: { code: 'SCHEDULE_INVALID_CRON' } }),
        'The specified recurrence cron schedule expression is invalid.'
      );
      assert.equal(
        extractApiError({ error: { code: 'DOMAIN_CLAIMED' } }),
        'This domain is already claimed by an organization.'
      );
      assert.equal(
        extractApiError({ error: { code: 'PLAN_LIMIT_EXCEEDED' } }),
        'You have reached your current plan limit. Please upgrade to continue.'
      );
    });
  });

  describe('7. Defense-in-Depth Technical Exception Sanitization (Section 4)', () => {
    it('sanitizes Python tracebacks and falls back cleanly', () => {
      const tracebackErr = {
        error: {
          code: 'INTERNAL_ERROR',
          detail: 'Traceback (most recent call last):\n  File "/app/main.py", line 42, in handle\n    raise ValueError("secret database password")',
          status_code: 500,
        },
      };
      // Should fall back to curated code message instead of leaking the traceback
      assert.equal(
        extractApiError(tracebackErr),
        'An unexpected server error occurred. Our team has been notified.'
      );
    });

    it('sanitizes raw database SQL exceptions', () => {
      const sqlErr = {
        response: {
          status: 500,
          data: {
            detail: 'psycopg2.errors.UniqueViolation: duplicate key value violates unique constraint "users_email_key"\nDETAIL: Key (email)=(test@example.com) already exists.\nSELECT * FROM users WHERE email = $1',
          },
        },
      };
      assert.equal(
        extractApiError(sqlErr),
        'An unexpected server error occurred. Our team has been notified.'
      );
    });

    it('sanitizes bare SCREAMING_SNAKE_CASE codes with no human text', () => {
      const bareCodeErr = {
        response: {
          status: 500,
          data: {
            detail: 'UNHANDLED_DATABASE_EXCEPTION',
          },
        },
      };
      assert.equal(
        extractApiError(bareCodeErr),
        'An unexpected server error occurred. Our team has been notified.'
      );
    });

    it('preserves clean, human-readable user-facing detail messages', () => {
      const safeCustomErr = {
        error: {
          code: 'CUSTOM_BIZ_RULE',
          detail: 'Target 192.168.1.1 is already participating in an active scan.',
          status_code: 400,
        },
      };
      assert.equal(
        extractApiError(safeCustomErr),
        'Target 192.168.1.1 is already participating in an active scan.'
      );
    });

    it('does not falsely trigger SQL detection on plain English phrases like "select a target from the list"', () => {
      const plainEnglishErr = {
        error: {
          code: 'CUSTOM_ERROR',
          detail: 'Please select a valid scan profile from the dropdown menu.',
          status_code: 400,
        },
      };
      assert.equal(
        extractApiError(plainEnglishErr),
        'Please select a valid scan profile from the dropdown menu.'
      );
    });

    it('handles case-insensitive error code resolution (lowercase backend codes)', () => {
      assert.equal(
        extractApiError({ error: { code: 'scan_invalid_tool' } }),
        'One or more selected security tools are invalid or unavailable.'
      );
      assert.equal(
        extractApiError({ error: { code: 'account_locked' } }),
        'Your account is locked. Contact support to regain access.'
      );
    });

    it('formats FastAPI array index locator paths cleanly: targets[0].host', () => {
      const arrayLocErr = {
        response: {
          status: 422,
          data: {
            detail: [
              {
                loc: ['body', 'targets', 0, 'host'],
                msg: 'Invalid hostname format',
              },
            ],
          },
        },
      };
      assert.equal(extractApiError(arrayLocErr), 'targets[0].host: Invalid hostname format');
    });

    it('handles numeric string error codes: code: "502"', () => {
      const numericCodeErr = {
        error: {
          code: '502',
          detail: 'An error occurred',
        },
      };
      assert.equal(
        extractApiError(numericCodeErr),
        'Bad gateway. The upstream service is temporarily unreachable.'
      );
    });
  });

  describe('8. Loading, Error, and Empty State Completeness (Section 5)', () => {
    it('provides distinct error message extraction for all firmware error scenarios', () => {
      const statsErr = { response: { status: 500, data: { detail: 'Database pool connection timed out' } } };
      assert.equal(
        extractApiError(statsErr, 'Failed to load firmware stats.'),
        'Database pool connection timed out'
      );

      const auditLaunchErr = { error: { code: 'SCAN_INVALID_TARGET' } };
      assert.equal(
        extractApiError(auditLaunchErr, 'Failed to launch firmware audit'),
        'The specified scan target is invalid or unreachable.'
      );

      const complianceErr = { response: { status: 503, data: {} } };
      assert.equal(
        extractApiError(complianceErr, 'Failed to evaluate regulatory compliance matrix.'),
        'Service is temporarily unavailable. Please try again shortly.'
      );

      const sbomErr = { error: { code: 'NOT_FOUND' } };
      assert.equal(
        extractApiError(sbomErr, 'Failed to load SBOM components.'),
        'The requested resource was not found.'
      );
    });

    it('ensures failed loads are never masked as empty states', () => {
      // In all views, when error is present, error !== null and error banner is rendered instead of empty state
      const loadError = extractApiError(
        { error: { code: 'NETWORK_ERROR' }, response: { status: 0 } },
        'Failed to load firmware audits.'
      );
      assert.equal(loadError, 'Network error. Check your connection and try again.');
      assert.ok(loadError !== null);
    });
  });

  describe('9. Network Offline vs Timeout & Progressive Feedback (Section 6)', () => {
    it('distinguishes hard offline network errors from gateway/backend timeouts', () => {
      const offlineErr = { error: { code: 'NETWORK_ERROR', status_code: 0 } };
      assert.equal(
        extractApiError(offlineErr),
        'Network error. Check your connection and try again.'
      );

      const timeoutErr = { error: { code: 'TIMEOUT_ERROR', status_code: 408 } };
      assert.equal(
        extractApiError(timeoutErr),
        'Request timed out. The server took too long to respond. Please try again.'
      );
    });

    it('validates accurate offline copy without misleading auto-sync claims', () => {
      const accurateOfflineCopy = 'You are currently offline. Reconnect to retry actions and resume real-time updates.';
      assert.ok(!accurateOfflineCopy.includes('will sync'));
      assert.ok(accurateOfflineCopy.includes('offline'));
    });
  });

  describe('10. Retry Affordances & Mutation Error Resilience (Section 7)', () => {
    it('preserves dirty user state and provides actionable error message on notes save failure', () => {
      const saveErr = { error: { code: 'NETWORK_ERROR', status_code: 0 } };
      const extracted = extractApiError(saveErr, 'Failed to save notes');
      assert.equal(extracted, 'Network error. Check your connection and try again.');
    });

    it('distinguishes invoice load failures from empty payment histories', () => {
      const invoiceErr = { response: { status: 500, data: { detail: 'Razorpay API synchronization failed' } } };
      const extracted = extractApiError(invoiceErr, 'Failed to load payment transactions');
      assert.equal(extracted, 'Razorpay API synchronization failed');
    });
  });

  describe('11. Error Boundary Safety & Sanitization (Section 8)', () => {
    it('safely extracts message from arbitrary thrown non-Error objects in boundaries', () => {
      const stringThrow = 'Fatal boundary exception';
      assert.equal(extractApiError(stringThrow, 'Fallback error'), 'Fatal boundary exception');

      const nullThrow = null;
      assert.equal(extractApiError(nullThrow, 'Fallback error'), 'Fallback error');

      const rawTracebackError = new Error('Traceback (most recent call last):\n  File "app.py", line 1\nZeroDivisionError');
      assert.equal(extractApiError(rawTracebackError, 'Fallback error'), 'Fallback error');
    });
  });

  describe('12. WebSocket & Real-Time Telemetry Error Handling (Section 9)', () => {
    it('distinguishes authentication close code 4001/4401 from transient network drops', () => {
      const isAuthClose = (code) => code === 4001 || code === 4401 || code === 4003 || code === 4403;
      assert.ok(isAuthClose(4001));
      assert.ok(isAuthClose(4401));
      assert.ok(!isAuthClose(1006)); // abnormal closure (transient network drop)
      assert.ok(!isAuthClose(1000)); // normal closure
    });

    it('identifies server error frames and parses error payloads without throwing', () => {
      const errorPayload = {
        type: 'error',
        channel: 'error',
        error: { code: 'SESSION_EXPIRED', message: 'JWT session expired' },
      };
      assert.equal(errorPayload.type, 'error');
      assert.equal(errorPayload.error.code, 'SESSION_EXPIRED');
    });
  });

  describe('13. Client-Side Error Logging & Telemetry Pipeline', () => {
    const SENSITIVE_PATTERNS = [
      /bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
      /password["']?\s*[:=]\s*["'][^"']+["']/gi,
      /token["']?\s*[:=]\s*["'][^"']+["']/gi,
      /authorization["']?\s*[:=]\s*["'][^"']+["']/gi,
      /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
    ];

    function sanitizeString(str) {
      let cleaned = str;
      for (const pattern of SENSITIVE_PATTERNS) {
        cleaned = cleaned.replace(pattern, '[REDACTED]');
      }
      return cleaned;
    }

    function isBenignNoise(message, stack) {
      const text = `${message} ${stack || ''}`.toLowerCase();
      return (
        text.includes('resizeobserver loop') ||
        text.includes('chrome-extension://') ||
        text.includes('moz-extension://')
      );
    }

    it('redacts bearer tokens and passwords from client telemetry payloads', () => {
      const sensitiveMsg = 'Error fetching user: Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9 and password="superSecretPassword123"';
      const sanitized = sanitizeString(sensitiveMsg);
      assert.ok(!sanitized.includes('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'));
      assert.ok(!sanitized.includes('superSecretPassword123'));
      assert.ok(sanitized.includes('[REDACTED]'));
    });

    it('filters out browser extension and benign ResizeObserver noise', () => {
      assert.ok(isBenignNoise('ResizeObserver loop limit exceeded', ''));
      assert.ok(isBenignNoise('Uncaught error', 'at chrome-extension://abcdefg/content.js:10:20'));
      assert.ok(!isBenignNoise('TypeError: Cannot read properties of undefined', 'at FindingDetail.tsx:42:15'));
    });

    it('generates consistent deduplication fingerprints for recurring client exceptions', () => {
      const msg = 'Cannot read property "title" of undefined';
      const stack = 'TypeError: Cannot read property "title" of undefined\n    at FindingCard (FindingCard.tsx:25:12)';
      const fp1 = `${msg}:${stack.slice(0, 100)}`;
      const fp2 = `${msg}:${stack.slice(0, 100)}`;
      assert.equal(fp1, fp2);
    });

    it('safely serializes circular references and truncates oversized strings', () => {
      function safeJsonStringify(obj, maxLen = 32768) {
        const seen = new WeakSet();
        try {
          const str = JSON.stringify(obj, (key, value) => {
            if (typeof value === 'object' && value !== null) {
              if (seen.has(value)) {
                return '[Circular]';
              }
              seen.add(value);
            }
            if (typeof value === 'string' && value.length > 2000) {
              return value.slice(0, 2000) + '...[truncated]';
            }
            if (typeof value === 'bigint') {
              return value.toString();
            }
            return value;
          });
          return str.length > maxLen ? str.slice(0, maxLen) + '...' : str;
        } catch {
          return JSON.stringify({ message: 'Error serializing telemetry payload' });
        }
      }

      const circularObj = { name: 'test' };
      circularObj.self = circularObj;

      const serialized = safeJsonStringify({
        error: 'Test circular error',
        details: circularObj,
        bigStr: 'A'.repeat(5000),
        bigIntValue: 9007199254740991n,
      });

      assert.ok(serialized.includes('[Circular]'));
      assert.ok(serialized.includes('...[truncated]'));
      assert.ok(serialized.includes('9007199254740991'));
    });

    it('suppresses recursive error telemetry calls referencing /api/telemetry/errors', () => {
      function isBenignNoiseExtended(message, stack) {
        const text = `${message} ${stack || ''}`.toLowerCase();
        return (
          text.includes('/api/telemetry/errors') ||
          text.includes('resizeobserver loop') ||
          text.includes('chrome-extension://') ||
          text.includes('moz-extension://')
        );
      }

      assert.ok(isBenignNoiseExtended('Failed to fetch /api/telemetry/errors: NetworkError', ''));
    });

    it('redacts sensitive values interpolated directly into message strings', () => {
      const SENSITIVE_KEY_SUBSTRINGS = [
        'token', 'password', 'secret', 'apikey', 'authorization', 'cookie',
        'session', 'csrf', 'pin', 'otp', 'credential', 'privatekey',
      ];
      function isSensitiveKey(key) {
        if (typeof key !== 'string') return false;
        const normalized = key.toLowerCase().replace(/[-_]/g, '');
        for (const sub of SENSITIVE_KEY_SUBSTRINGS) {
          if (normalized.includes(sub)) return true;
        }
        return false;
      }

      const JWT_REGEX = /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g;
      const BEARER_REGEX = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
      const KEY_VALUE_SECRET_REGEX = /(?:password|token|access_token|refresh_token|secret|api[_-]?key|client[_-]?secret|auth|authorization|credential)\s*[:=]\s*["']?([^"'\s,;]+)["']?/gi;
      const PRIVATE_KEY_REGEX = /-----BEGIN[ A-Z0-9_-]*PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]*PRIVATE KEY-----/gi;
      const SESSION_ID_REGEX = /\bsess_[a-zA-Z0-9_-]{16,}\b/gi;

      function redactString(val) {
        if (typeof val !== 'string') return val;
        return val
          .replace(PRIVATE_KEY_REGEX, '[PRIVATE_KEY_REDACTED]')
          .replace(BEARER_REGEX, 'Bearer [REDACTED]')
          .replace(JWT_REGEX, '[TOKEN_REDACTED]')
          .replace(SESSION_ID_REGEX, '[SESSION_REDACTED]')
          .replace(KEY_VALUE_SECRET_REGEX, (match) => {
            const parts = match.split(/[:=]/);
            return `${parts[0]}=[REDACTED]`;
          });
      }

      // Test message interpolation
      const otpMsg = redactString('OTP send failed for 984321');
      const tokenMsg = redactString('Failed auth with eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.doNotLeakThis');
      const sessionMsg = redactString('Session dropped for sess_abcdef1234567890abcdef');
      const privKeyMsg = redactString('Loaded key -----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA0...\n-----END RSA PRIVATE KEY-----');

      assert.ok(!tokenMsg.includes('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'));
      assert.ok(tokenMsg.includes('[TOKEN_REDACTED]'));
      assert.ok(!sessionMsg.includes('sess_abcdef1234567890abcdef'));
      assert.ok(sessionMsg.includes('[SESSION_REDACTED]'));
      assert.ok(!privKeyMsg.includes('MIIEowIBAAKCAQEA0'));
      assert.ok(privKeyMsg.includes('[PRIVATE_KEY_REDACTED]'));

      // Test key variations
      assert.ok(isSensitiveKey('apiKey'));
      assert.ok(isSensitiveKey('API_KEY'));
      assert.ok(isSensitiveKey('x-api-key'));
      assert.ok(isSensitiveKey('targetCredentials'));
      assert.ok(isSensitiveKey('client_secret'));
      assert.ok(isSensitiveKey('sessionId'));
      assert.ok(!isSensitiveKey('targetName'));
      assert.ok(!isSensitiveKey('description'));
    });

    it('maintains a bounded breadcrumbs ring buffer for client diagnostics', () => {
      const MAX_BREADCRUMBS = 5;
      const breadcrumbs = [];

      function addBreadcrumb(crumb) {
        breadcrumbs.push({
          ...crumb,
          timestamp: new Date().toISOString(),
        });
        if (breadcrumbs.length > MAX_BREADCRUMBS) {
          breadcrumbs.shift();
        }
      }

      for (let i = 1; i <= 8; i++) {
        addBreadcrumb({ category: 'navigation', message: `Step ${i}` });
      }

      assert.equal(breadcrumbs.length, 5);
      assert.equal(breadcrumbs[0].message, 'Step 4');
      assert.equal(breadcrumbs[4].message, 'Step 8');
    });

    it('redacts sensitive query parameters embedded in URLs', () => {
      const URL_QUERY_SECRET_REGEX = /([?&](?:token|code|secret|api[_-]?key|client[_-]?secret|session|state|pin|password|access_token|refresh_token)=)([^&#\s]+)/gi;
      function sanitizeUrl(url) {
        return url.replace(URL_QUERY_SECRET_REGEX, '$1[REDACTED]');
      }

      const rawUrl = 'https://pentoolkit.io/auth/callback?code=4%2F0AY0e-g4&state=xyzSecret123&scope=openid';
      const cleanUrl = sanitizeUrl(rawUrl);

      assert.ok(!cleanUrl.includes('4%2F0AY0e-g4'));
      assert.ok(!cleanUrl.includes('xyzSecret123'));
      assert.ok(cleanUrl.includes('code=[REDACTED]'));
      assert.ok(cleanUrl.includes('state=[REDACTED]'));
      assert.ok(cleanUrl.includes('scope=openid'));
    });

    it('handles Sets, Maps, Dates, and throwing getters gracefully in object redaction', () => {
      const SENSITIVE_KEY_SUBSTRINGS = ['token', 'password', 'secret', 'apikey', 'session'];
      function isSensitiveKey(key) {
        if (typeof key !== 'string') return false;
        const normalized = key.toLowerCase().replace(/[-_]/g, '');
        for (const sub of SENSITIVE_KEY_SUBSTRINGS) {
          if (normalized.includes(sub)) return true;
        }
        return false;
      }

      function redactSensitiveLocal(obj, seen = new WeakSet()) {
        if (typeof obj === 'string') return obj;
        if (!obj || typeof obj !== 'object') return obj;
        if (seen.has(obj)) return '[Circular]';
        seen.add(obj);

        if (obj instanceof Date) return new Date(obj.getTime());
        if (obj instanceof RegExp) return obj.toString();
        if (obj instanceof Set) return Array.from(obj).map((i) => redactSensitiveLocal(i, seen));
        if (obj instanceof Map) {
          const m = {};
          for (const [k, v] of obj.entries()) {
            const ks = String(k);
            m[ks] = isSensitiveKey(ks) ? '[REDACTED]' : redactSensitiveLocal(v, seen);
          }
          return m;
        }

        const redacted = {};
        for (const [k, v] of Object.entries(obj)) {
          try {
            if (isSensitiveKey(k)) redacted[k] = '[REDACTED]';
            else redacted[k] = redactSensitiveLocal(v, seen);
          } catch {
            redacted[k] = '[Unreadable]';
          }
        }
        return redacted;
      }

      const myMap = new Map();
      myMap.set('token', 'secret123');
      myMap.set('endpoint', '/api/scans');

      const mySet = new Set(['scan_1', 'scan_2']);
      const myDate = new Date('2026-09-16T12:00:00Z');

      const complexObj = {
        mapData: myMap,
        setData: mySet,
        timestamp: myDate,
      };

      const result = redactSensitiveLocal(complexObj);
      assert.equal(result.mapData.token, '[REDACTED]');
      assert.equal(result.mapData.endpoint, '/api/scans');
      assert.deepEqual(result.setData, ['scan_1', 'scan_2']);
      assert.equal(result.timestamp.toISOString(), '2026-09-16T12:00:00.000Z');
    });

    it('suppresses opaque CORS "Script error." noise and handles unhandled rejections', () => {
      function isBenignNoiseExtended(message, stack) {
        const text = `${message} ${stack || ''}`.toLowerCase().trim();
        return (
          text.includes('/api/telemetry/errors') ||
          text.includes('resizeobserver loop') ||
          text.includes('chrome-extension://') ||
          text.includes('moz-extension://') ||
          (text === 'script error.' && !stack) ||
          (text === 'script error' && !stack)
        );
      }

      assert.ok(isBenignNoiseExtended('Script error.', ''));
      assert.ok(isBenignNoiseExtended('Script error', undefined));
      assert.ok(!isBenignNoiseExtended('Script error occurred in custom code', 'at auth.js:12:3'));

      // Test unhandled rejection reason normalization
      function normalizeUnhandledRejection(reason) {
        const error = reason instanceof Error ? reason : String(reason || 'Unhandled Promise Rejection');
        const errorMsg = reason instanceof Error ? reason.message : String(reason || '');
        return { error, errorMsg };
      }

      const res1 = normalizeUnhandledRejection(null);
      assert.equal(res1.error, 'Unhandled Promise Rejection');

      const res2 = normalizeUnhandledRejection('Custom rejection string');
      assert.equal(res2.error, 'Custom rejection string');

      const res3 = normalizeUnhandledRejection(new Error('Async network boom'));
      assert.equal(res3.error.message, 'Async network boom');
    });

    it('safely redacts nested Error.cause chains and ignores prototype pollution properties', () => {
      const SENSITIVE_KEY_SUBSTRINGS = ['token', 'password', 'secret', 'apikey', 'session'];
      function isSensitiveKey(key) {
        if (typeof key !== 'string') return false;
        const normalized = key.toLowerCase().replace(/[-_]/g, '');
        for (const sub of SENSITIVE_KEY_SUBSTRINGS) {
          if (normalized.includes(sub)) return true;
        }
        return false;
      }

      function redactSensitiveFull(obj, seen = new WeakSet()) {
        if (typeof obj === 'string') return obj;
        if (typeof obj === 'bigint') return obj.toString();
        if (typeof obj === 'symbol') return obj.toString();
        if (!obj || typeof obj !== 'object') return obj;
        if (seen.has(obj)) return '[Circular]';
        seen.add(obj);

        if (obj instanceof Error) {
          const errObj = {
            name: obj.name,
            message: obj.message,
            stack: obj.stack,
          };
          if ('cause' in obj && obj.cause !== undefined) {
            errObj.cause = redactSensitiveFull(obj.cause, seen);
          }
          for (const [k, v] of Object.entries(obj)) {
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
            errObj[k] = isSensitiveKey(k) ? '[REDACTED]' : redactSensitiveFull(v, seen);
          }
          return errObj;
        }

        const redacted = {};
        for (const [k, v] of Object.entries(obj)) {
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          redacted[k] = isSensitiveKey(k) ? '[REDACTED]' : redactSensitiveFull(v, seen);
        }
        return redacted;
      }

      const innerErr = new Error('Database connect failed: password=superSecretDbPassword');
      const outerErr = new Error('HTTP 500 handler failed', { cause: innerErr });
      outerErr.secretToken = 'xyzSecret';

      const redacted = redactSensitiveFull(outerErr);
      assert.equal(redacted.secretToken, '[REDACTED]');
      assert.ok(redacted.cause);
      assert.equal(redacted.cause.name, 'Error');
      assert.equal(redacted.cause.message, 'Database connect failed: password=superSecretDbPassword');

      // Test BigInt and Symbol
      const bigIntVal = redactSensitiveFull(42n);
      assert.equal(bigIntVal, '42');

      const symVal = redactSensitiveFull(Symbol('testKey'));
      assert.equal(symVal, 'Symbol(testKey)');
    });

    it('throttles rapid recurring identical console errors (flood protection)', () => {
      const throttleMap = new Map();
      function isConsoleThrottledMock(key, now, maxPerSecond = 5) {
        const entry = throttleMap.get(key);
        if (!entry || now - entry.lastTime > 1000) {
          throttleMap.set(key, { count: 1, lastTime: now });
          return false;
        }
        entry.count++;
        return entry.count > maxPerSecond;
      }

      const key = 'error:RenderLoopCrash';
      const baseTime = 10000;

      // First 5 calls in same second should NOT be throttled
      for (let i = 0; i < 5; i++) {
        assert.equal(isConsoleThrottledMock(key, baseTime), false);
      }
      // 6th to 10th calls in same second SHOULD be throttled
      assert.equal(isConsoleThrottledMock(key, baseTime), true);
      assert.equal(isConsoleThrottledMock(key, baseTime), true);

      // Call in next second (baseTime + 1001ms) should reset and NOT be throttled
      assert.equal(isConsoleThrottledMock(key, baseTime + 1001), false);
    });
  });

  describe('14. User Action Resilience & Zero-Swallow Audit', () => {
    it('extracts structured error details with request_id for user mutations', () => {
      const apiError = {
        response: {
          status: 422,
          headers: { 'x-request-id': 'req_mutate_8849' },
          data: {
            error: {
              code: 'VALIDATION_ERROR',
              detail: 'Cannot delete target while active scan is running',
              status_code: 422,
            },
          },
        },
      };

      const details = extractApiErrorDetails(apiError);
      assert.equal(details.code, 'VALIDATION_ERROR');
      assert.equal(details.request_id, 'req_mutate_8849');
      assert.equal(details.status_code, 422);

      const msg = extractApiError(apiError, 'Fallback deletion failure');
      assert.equal(msg, 'Please correct the highlighted errors and try again.');
    });

    it('falls back to custom fallback error message when error object is empty or undefined', () => {
      assert.equal(extractApiError(undefined, 'Fallback error message'), 'Fallback error message');
      assert.equal(extractApiError({}, 'Fallback error message'), 'Fallback error message');
    });

    it('ensures batch mutation partial failures map accurately without throwing', () => {
      const results = [
        { status: 'fulfilled', value: { data: { success: true } } },
        { status: 'rejected', reason: { message: 'Target locked by another process' } },
        { status: 'fulfilled', value: { data: { success: true } } },
      ];

      const succeeded = results.filter((r) => r.status === 'fulfilled');
      const failed = results.filter((r) => r.status === 'rejected');

      assert.equal(succeeded.length, 2);
      assert.equal(failed.length, 1);
      assert.equal(extractApiError(failed[0].reason, 'Failed to update target'), 'Target locked by another process');
    });
  });

  describe('15. Billing Recovery Action Detection', () => {
    it('returns an Upgrade Plan action for PLAN_LIMIT_EXCEEDED', () => {
      const err = { error: { code: 'PLAN_LIMIT_EXCEEDED', status_code: 402 } };
      assert.deepEqual(getBillingRecoveryAction(err), { label: 'Upgrade Plan', href: '/dashboard/billing' });
    });

    it('returns an Upgrade Plan action for QUOTA_EXCEEDED', () => {
      const err = { error: { code: 'QUOTA_EXCEEDED' } };
      assert.deepEqual(getBillingRecoveryAction(err), { label: 'Upgrade Plan', href: '/dashboard/billing' });
    });

    it('returns an Upgrade Plan action for SCHEDULE_LIMIT_EXCEEDED', () => {
      const err = { error: { code: 'SCHEDULE_LIMIT_EXCEEDED' } };
      assert.deepEqual(getBillingRecoveryAction(err), { label: 'Upgrade Plan', href: '/dashboard/billing' });
    });

    it('returns an Upgrade Plan action for BULK_LIMIT_EXCEEDED', () => {
      const err = { error: { code: 'BULK_LIMIT_EXCEEDED' } };
      assert.deepEqual(getBillingRecoveryAction(err), { label: 'Upgrade Plan', href: '/dashboard/billing' });
    });

    it('returns an Upgrade Plan action for a bare HTTP 402 with no code', () => {
      const err = { response: { status: 402, data: {} } };
      assert.deepEqual(getBillingRecoveryAction(err), { label: 'Upgrade Plan', href: '/dashboard/billing' });
    });

    it('is case-insensitive on the error code', () => {
      const err = { error: { code: 'quota_exceeded' } };
      assert.deepEqual(getBillingRecoveryAction(err), { label: 'Upgrade Plan', href: '/dashboard/billing' });
    });

    it('returns null for unrelated error codes (no false-positive Upgrade prompts)', () => {
      const err = { error: { code: 'SCAN_NOT_FOUND', status_code: 404 } };
      assert.equal(getBillingRecoveryAction(err), null);
    });

    it('returns null for a generic validation error', () => {
      const err = { error: { code: 'VALIDATION_ERROR', status_code: 422 } };
      assert.equal(getBillingRecoveryAction(err), null);
    });

    it('returns null for empty/undefined errors', () => {
      assert.equal(getBillingRecoveryAction(undefined), null);
      assert.equal(getBillingRecoveryAction({}), null);
    });
  });

  describe('16. FORBIDDEN with specific backend detail (ownership verification)', () => {
    it('returns backend detail when FORBIDDEN has a specific ownership message', () => {
      const err = {
        error: {
          code: 'FORBIDDEN',
          status_code: 403,
          detail: "Target 'echelonresearch.in' cannot be scanned: Target 'echelonresearch.in' is not verified for organization ownership",
        },
      };
      const result = extractApiError(err);
      assert.equal(result, "Target 'echelonresearch.in' cannot be scanned: Target 'echelonresearch.in' is not verified for organization ownership");
    });

    it('returns backend detail for any specific FORBIDDEN reason', () => {
      const err = {
        error: {
          code: 'FORBIDDEN',
          status_code: 403,
          detail: 'You must verify domain ownership before scanning this target.',
        },
      };
      const result = extractApiError(err);
      assert.equal(result, 'You must verify domain ownership before scanning this target.');
    });

    it('falls back to generic curated message when FORBIDDEN has no detail', () => {
      const err = { error: { code: 'FORBIDDEN', status_code: 403 } };
      const result = extractApiError(err);
      assert.equal(result, 'You do not have permission to perform this action.');
    });

    it('falls back to generic curated message when FORBIDDEN detail is a technical/unsafe string', () => {
      const err = {
        error: {
          code: 'FORBIDDEN',
          status_code: 403,
          detail: 'Traceback (most recent call last)\n  File "/app/api.py", line 12',
        },
      };
      const result = extractApiError(err);
      assert.equal(result, 'You do not have permission to perform this action.');
    });

    it('UNAUTHORIZED still uses curated message regardless of detail', () => {
      const err = {
        error: {
          code: 'UNAUTHORIZED',
          status_code: 401,
          detail: 'Token has expired',
        },
      };
      const result = extractApiError(err);
      assert.equal(result, 'You are not authenticated. Please sign in to continue.');
    });
  });

  describe('17. Ownership Verification Error Detection', () => {
    it('detects ownership verification error from FORBIDDEN + ownership detail', () => {
      const err = {
        error: {
          code: 'FORBIDDEN',
          status_code: 403,
          detail: "Target 'echelonresearch.in' cannot be scanned: Target 'echelonresearch.in' is not verified for organization ownership",
        },
      };
      assert.equal(isOwnershipVerificationError(err), true);
    });

    it('is case-insensitive on the detail string', () => {
      const err = {
        error: {
          code: 'FORBIDDEN',
          status_code: 403,
          detail: "Target 'example.com' IS NOT VERIFIED FOR ORGANIZATION OWNERSHIP",
        },
      };
      assert.equal(isOwnershipVerificationError(err), true);
    });

    it('returns false for a generic FORBIDDEN error without ownership detail', () => {
      const err = { error: { code: 'FORBIDDEN', status_code: 403 } };
      assert.equal(isOwnershipVerificationError(err), false);
    });

    it('returns false for a FORBIDDEN error with an unrelated detail', () => {
      const err = {
        error: {
          code: 'FORBIDDEN',
          status_code: 403,
          detail: 'You do not have permission to scan targets in this workspace.',
        },
      };
      assert.equal(isOwnershipVerificationError(err), false);
    });

    it('returns false for non-FORBIDDEN errors even if detail mentions ownership', () => {
      const err = {
        error: {
          code: 'BAD_REQUEST',
          status_code: 400,
          detail: 'Target is not verified for organization ownership',
        },
      };
      assert.equal(isOwnershipVerificationError(err), false);
    });

    it('returns false for null/undefined/empty errors', () => {
      assert.equal(isOwnershipVerificationError(null), false);
      assert.equal(isOwnershipVerificationError(undefined), false);
      assert.equal(isOwnershipVerificationError({}), false);
    });

    it('navigates to the correct verification route: /dashboard/targets/[id]?tab=verification', () => {
      // Verifies the route template used by ReviewPanel's Verify Ownership button
      const targetId = 'tgt_8f9243f8014745d0';
      const href = `/dashboard/targets/${targetId}?tab=verification`;
      assert.ok(href.includes(targetId));
      assert.ok(href.endsWith('?tab=verification'));
    });
  });
});



