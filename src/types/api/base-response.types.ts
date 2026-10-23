/**
 * src/types/api/base-response.types.ts
 *
 * Unified API response types — mirrors app/schemas/base.py exactly.
 * Every endpoint in Pentoolkit returns one of these shapes.
 *
 * Usage:
 *   import type { ApiResponse, PaginatedResponse } from '@/types/api/base-response.types'
 *
 *   const res = await client.get<ApiResponse<ScanDetail>>(`/scans/${id}`)
 *   if (!res.data.success) {
 *     console.error(res.data.error.code)  // "SCAN_NOT_FOUND"
 *     return
 *   }
 *   const scan = res.data.data  // fully typed ScanDetail
 */


// ─────────────────────────────────────────────────────────────────────────────
// PAGINATION
// ─────────────────────────────────────────────────────────────────────────────

export interface PaginationMeta {
  total:    number
  limit:    number
  offset:   number
  has_more: boolean
}


// ─────────────────────────────────────────────────────────────────────────────
// META
// ─────────────────────────────────────────────────────────────────────────────

export interface ResponseMeta {
  timestamp:   string             // ISO-8601 UTC
  request_id:  string | null      // trace ID from middleware
  pagination:  PaginationMeta | null
}


// ─────────────────────────────────────────────────────────────────────────────
// ERROR DETAIL
// ─────────────────────────────────────────────────────────────────────────────

export interface ValidationErrorItem {
  field:   string   // path or parameter name, e.g. "email" or "body.target"
  message: string   // validation error message
}

export interface ErrorDetail {
  code:        string   // machine-readable e.g. "SCAN_NOT_FOUND"
  detail:      string   // developer-facing explanation
  status_code: number   // HTTP status code
  errors?:     ValidationErrorItem[] | null // per-field validation failure breakdown
}


// ─────────────────────────────────────────────────────────────────────────────
// RESPONSE SHAPES
// ─────────────────────────────────────────────────────────────────────────────

export interface SuccessResponse<T = unknown> {
  success: true
  data:    T
  message: string | null
  meta:    ResponseMeta
}

export interface ErrorResponse {
  success: false
  data:    null
  message: string
  error:   ErrorDetail
  meta:    ResponseMeta
}

/** Union — branch on response.success to get typed data */
export type ApiResponse<T = unknown> = SuccessResponse<T> | ErrorResponse


// ─────────────────────────────────────────────────────────────────────────────
// PAGINATED RESPONSE  — data is always an array
// ─────────────────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T = unknown> extends SuccessResponse<T[]> {
  meta: ResponseMeta & {
    pagination: PaginationMeta  // always present on paginated responses
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// ERROR CODES  — keep in sync with app/schemas/base.py ErrorCodes
// ─────────────────────────────────────────────────────────────────────────────

export const ErrorCodes = {
  // Auth
  UNAUTHORIZED:          'UNAUTHORIZED',
  FORBIDDEN:             'FORBIDDEN',
  SESSION_INVALID:       'SESSION_INVALID',
  ACCOUNT_INACTIVE:      'ACCOUNT_INACTIVE',

  // Scans
  SCAN_NOT_FOUND:        'SCAN_NOT_FOUND',
  SCAN_INVALID_TOOL:     'SCAN_INVALID_TOOL',
  SCAN_INVALID_TARGET:   'SCAN_INVALID_TARGET',
  SCAN_CANNOT_CANCEL:    'SCAN_CANNOT_CANCEL',
  SCAN_NOT_COMPLETE:     'SCAN_NOT_COMPLETE',
  SCAN_ACTIVE:           'SCAN_ACTIVE',

  // Bulk scans
  BULK_NOT_FOUND:        'BULK_NOT_FOUND',
  BULK_LIMIT_EXCEEDED:   'BULK_LIMIT_EXCEEDED',
  BULK_CANNOT_CANCEL:    'BULK_CANNOT_CANCEL',
  BULK_NOT_COMPLETE:     'BULK_NOT_COMPLETE',

  // Findings
  FINDING_NOT_FOUND:     'FINDING_NOT_FOUND',
  FINDING_NO_CHANGES:    'FINDING_NO_CHANGES',

  // Reports
  REPORT_NOT_READY:      'REPORT_NOT_READY',
  REPORT_NOT_FOUND:      'REPORT_NOT_FOUND',
  REPORT_FORMAT_INVALID: 'REPORT_FORMAT_INVALID',
  REPORT_GENERATE_FAILED:'REPORT_GENERATE_FAILED',

  // Scheduled scans
  SCHEDULE_NOT_FOUND:    'SCHEDULE_NOT_FOUND',
  SCHEDULE_LIMIT:        'SCHEDULE_LIMIT_EXCEEDED',
  SCHEDULE_INVALID_CRON: 'SCHEDULE_INVALID_CRON',

  // General
  VALIDATION_ERROR:      'VALIDATION_ERROR',
  RATE_LIMITED:          'RATE_LIMITED',
  INTERNAL_ERROR:        'INTERNAL_ERROR',
  NOT_FOUND:             'NOT_FOUND',
  BAD_REQUEST:           'BAD_REQUEST',
  CONFLICT:              'CONFLICT',
  CONCURRENCY_ERROR:     'CONCURRENCY_ERROR',

  // Transport & Client Synthetic
  NETWORK_ERROR:         'NETWORK_ERROR',
  TIMEOUT_ERROR:         'TIMEOUT_ERROR',
  UNKNOWN_ERROR:         'UNKNOWN_ERROR',
  REQUEST_CANCELLED:     'REQUEST_CANCELLED',

  // Workspace & Org
  WORKSPACE_ORG_MISMATCH:         'WORKSPACE_ORG_MISMATCH',
  ORGANIZATION_UNAVAILABLE:       'ORGANIZATION_UNAVAILABLE',
  ORGANIZATION_ALREADY_ARCHIVED:  'ORGANIZATION_ALREADY_ARCHIVED',
  CANNOT_DELETE_PERSONAL_WORKSPACE:'CANNOT_DELETE_PERSONAL_WORKSPACE',
  IDEMPOTENCY_KEY_CONFLICT:       'IDEMPOTENCY_KEY_CONFLICT',
  MEMBER_NOT_FOUND:               'MEMBER_NOT_FOUND',
  MEMBERSHIP_NOT_FOUND:           'MEMBER_NOT_FOUND',
  DOMAIN_CLAIMED:                 'DOMAIN_CLAIMED',
  DOMAIN_ALREADY_CLAIMED:         'DOMAIN_CLAIMED',
  DOMAIN_INVALID:                 'DOMAIN_INVALID',

  // Scans — extended
  SCAN_SSRF_BLOCKED:              'SCAN_SSRF_BLOCKED',

  // Tools
  TOOL_DISABLED:                  'TOOL_DISABLED',
  TOOL_IN_MAINTENANCE:            'TOOL_IN_MAINTENANCE',

  // Entitlements & Permissions
  ENTITLEMENT_REQUIRED:           'ENTITLEMENT_REQUIRED',
  PERMISSION_DENIED:              'PERMISSION_DENIED',
  ORGANIZATION_OWNER_REQUIRED:    'ORGANIZATION_OWNER_REQUIRED',

  // Assignments
  ASSIGNMENT_USER_NOT_FOUND:      'ASSIGNMENT_USER_NOT_FOUND',
  ASSIGNMENT_USER_INACTIVE:       'ASSIGNMENT_USER_INACTIVE',
  ASSIGNMENT_USER_DELETED:        'ASSIGNMENT_USER_DELETED',

  // Comments
  COMMENT_TOO_LONG:               'COMMENT_TOO_LONG',

  // Retests
  RETEST_ALREADY_ACTIVE:          'RETEST_ALREADY_ACTIVE',
  RETEST_FINDING_NOT_OPEN:        'RETEST_FINDING_NOT_OPEN',
  RETEST_NOT_FOUND:               'RETEST_NOT_FOUND',
  RETEST_INVALID_TRANSITION:      'RETEST_INVALID_TRANSITION',
  RETEST_FORBIDDEN:               'RETEST_FORBIDDEN',
} as const

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes]


// ─────────────────────────────────────────────────────────────────────────────
// AUTH V2 ERROR CODES  — keep in sync with app/api/v2/auth/deps.py _ERROR_MAP
// ─────────────────────────────────────────────────────────────────────────────

export const V2ErrorCodes = {
  // Account state
  ACCOUNT_LOCKED:              'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED:           'ACCOUNT_SUSPENDED',
  ACCOUNT_DISABLED:            'ACCOUNT_DISABLED',
  LOGIN_BLOCKED:               'LOGIN_BLOCKED',

  // Sessions
  SESSION_REVOKED:             'SESSION_REVOKED',
  SESSION_EXPIRED:             'SESSION_EXPIRED',
  SESSION_INVALID:             'SESSION_INVALID',
  SESSION_NOT_FOUND:           'SESSION_NOT_FOUND',

  // Verification (OTP)
  VERIFICATION_NOT_FOUND:      'VERIFICATION_NOT_FOUND',
  VERIFICATION_EXPIRED:        'VERIFICATION_EXPIRED',
  VERIFICATION_INVALID:        'VERIFICATION_INVALID',
  VERIFICATION_ALREADY_USED:   'VERIFICATION_ALREADY_USED',
  VERIFICATION_ATTEMPTS_EXHAUSTED: 'VERIFICATION_ATTEMPTS_EXHAUSTED',

  // Identity / registration
  IDENTITY_NOT_FOUND:          'IDENTITY_NOT_FOUND',
  INVALID_EMAIL:               'INVALID_EMAIL',
  PUBLIC_EMAIL_REJECTED:       'PUBLIC_EMAIL_REJECTED',
  DISPOSABLE_EMAIL_REJECTED:   'DISPOSABLE_EMAIL_REJECTED',
  ACCOUNT_ALREADY_EXISTS:      'ACCOUNT_ALREADY_EXISTS',
  INVALID_ACCOUNT_TYPE:        'INVALID_ACCOUNT_TYPE',

  // Credentials / OAuth
  INVALID_OAUTH_PROVIDER:      'INVALID_OAUTH_PROVIDER',
  SUBJECT_ALREADY_LINKED:      'SUBJECT_ALREADY_LINKED',

  // Org / workspace context
  ORGANIZATION_UNAVAILABLE:    'ORGANIZATION_UNAVAILABLE',
  WORKSPACE_UNAVAILABLE:       'WORKSPACE_UNAVAILABLE',
  ORGANIZATION_NOT_IN_MEMBERSHIPS: 'ORGANIZATION_NOT_IN_MEMBERSHIPS',
  WORKSPACE_NOT_IN_MEMBERSHIPS:    'WORKSPACE_NOT_IN_MEMBERSHIPS',

  // Flow-level
  FEATURE_NOT_ENABLED:         'FEATURE_NOT_ENABLED',
  JOIN_DECISION_ERROR:         'JOIN_DECISION_ERROR',
} as const

export type V2ErrorCode = typeof V2ErrorCodes[keyof typeof V2ErrorCodes]


// ─────────────────────────────────────────────────────────────────────────────
// TYPE GUARDS  — use these instead of checking .success manually
// ─────────────────────────────────────────────────────────────────────────────

export function isSuccess<T>(res: ApiResponse<T>): res is SuccessResponse<T> {
  return res.success === true
}

export function isError<T>(res: ApiResponse<T>): res is ErrorResponse {
  return res.success === false
}

export function isPaginated<T>(res: ApiResponse<T[]>): res is PaginatedResponse<T> {
  return res.success === true && res.meta.pagination !== null
}