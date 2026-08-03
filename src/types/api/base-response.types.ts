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

export interface ErrorDetail {
  code:        string   // machine-readable e.g. "SCAN_NOT_FOUND"
  detail:      string   // developer-facing explanation
  status_code: number   // HTTP status code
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
} as const

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes]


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