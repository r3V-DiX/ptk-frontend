/**
 * src/lib/utils/auth-logging.ts
 *
 * Smallest reusable structured logger for the auth/registration path
 * (AUTH HARDENING chunk 4). Scoped strictly to auth/registration failures —
 * this does not replace console logging anywhere else in the app, and is not
 * a general-purpose logging framework.
 *
 * SECURITY: callers must never pass OTP codes, passwords, access/refresh
 * tokens, Authorization headers, cookies, API keys, or other secrets in any
 * field. `endpoint`/`error_code`/`request_id`/`status` are safe (no PII);
 * avoid adding an email/free-text field to this shape without checking the
 * project's email-logging convention first (see auth-errors.ts).
 */

/** Which step of an auth/registration flow the logged event belongs to. */
export type AuthLogStage =
  | 'register_begin'
  | 'register_complete'
  | 'login_begin'
  | 'login_complete'
  | 'session_check';

export interface AuthLogEvent {
  /** Machine-readable event name, e.g. "AUTH_REGISTER_BEGIN_FAILED". */
  event: string;
  endpoint: string;
  /** HTTP status, or 0 for a network/timeout failure with no response. */
  status: number;
  /** Backend error code, or null when none was returned (e.g. network error). */
  error_code: string | null;
  /** Backend request id for correlation, or null when unavailable — never fabricated. */
  request_id: string | null;
  stage: AuthLogStage;
}

import { logger } from '@/lib/utils/logger';

/**
 * Logs one structured auth event to the logger/telemetry pipeline.
 */
export function logAuthEvent(fields: AuthLogEvent): void {
  logger.error(`[auth] ${fields.event}`, {
    endpoint: fields.endpoint,
    status: fields.status,
    error_code: fields.error_code,
    request_id: fields.request_id,
    stage: fields.stage,
  });
}

export interface ContextLogEvent {
  domain: string;
  operation: string;
  error_code?: string | null;
  status?: number | null;
  request_id?: string | null;
  active_org_id?: string | null;
  active_workspace_id?: string | null;
  route?: string | null;
}

/**
 * Logs structured context/auth/API diagnostics.
 * Never logs secrets, raw tokens, cookies, passwords, or OTPs.
 */
export function logContextError(fields: ContextLogEvent): void {
  logger.error(`[context] ${fields.domain}.${fields.operation}`, {
    error_code: fields.error_code,
    status: fields.status,
    request_id: fields.request_id,
    active_org_id: fields.active_org_id,
    active_workspace_id: fields.active_workspace_id,
    route: fields.route,
  });
}
