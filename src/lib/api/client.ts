// Path: src/lib/api/client.ts
// API Client — Split into authClient (shared-service) and ptkClient (PTK backend)

import axios, { AxiosError, AxiosResponse } from "axios";
import type { ErrorResponse } from "@/types/api/base-response.types";
import { orgStore } from "@/lib/store/orgStore";
import { sessionStore } from "@/lib/store/sessionStore";
import { logger } from "@/lib/utils/logger";


// ============================================
// BASE URLS
// ============================================

export function getApiBaseUrl(): string {
  // Use the direct backend URL locally; staging/production use the current origin.
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return process.env.NEXT_PUBLIC_PTK_URL || "http://localhost:8000";
    }
    return window.location.origin;
  }
  // SSR fallback
  return process.env.NEXT_PUBLIC_PTK_URL || "http://localhost:8000";
}

const PTK_BASE_URL  = process.env.NEXT_PUBLIC_PTK_URL || "http://localhost:8000";
const AUTH_BASE_URL = PTK_BASE_URL;

// ============================================
// CLEAR SESSION EVENT
// When backend returns clearSession: true (stale/hijacked session),
// we fire this event so useAuth can clear local state and redirect to /login.
// The cookie is already cleared server-side at this point.
// ============================================

export const SESSION_CLEARED_EVENT  = "auth:session_cleared";
export const SESSION_ROTATED_EVENT  = "auth:session_rotated";
export const CONSENT_REQUIRED_EVENT = "consent:required";
export const CONSENT_OUTDATED_EVENT = "consent:outdated";
export const QUOTA_UPDATED_EVENT    = "ptk:quota_updated";

export function dispatchQuotaUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(QUOTA_UPDATED_EVENT));
  }
}

// Once the user accepts consent, silence all further CONSENT_REQUIRED events
// for the rest of this page lifecycle. Resets automatically on page reload.
// This prevents stale in-flight requests that were queued before the accept
// from re-triggering the wall after consent/accept returns 200.
let _consentAccepted = false;
export function markConsentAccepted() { _consentAccepted = true; }
export function resetConsentAccepted() { _consentAccepted = false; }

function dispatchSessionCleared() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_CLEARED_EVENT));
  }
}

function dispatchConsentRequired(code: string) {
  if (_consentAccepted) return;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CONSENT_REQUIRED_EVENT, { detail: { code } }));
  }
}

/**
 * Unwrap an API response envelope. Handles standard { data: ... } and nested envelopes.
 */
export function unwrap<T>(res: unknown): T {
  const outer = (res as { data?: unknown } | null)?.data;
  const inner = (outer as { data?: unknown } | null)?.data;

  if (inner === undefined || inner === null) {
    return outer as T;
  }

  if (typeof inner === 'object' && inner !== null && 'data' in inner && 'success' in inner) {
    return (inner as { data: T }).data;
  }

  return inner as T;
}

// ============================================
// CLIENT FACTORY
// ============================================

function createClient(baseURL: string) {
  const client = axios.create({
    baseURL,
    withCredentials: true,
    timeout: 15000,
    headers: {
      "Content-Type": "application/json",
    },
  });

  // ── Response Interceptor ──────────────────────────────────────────────────

  client.interceptors.response.use(
    (response: AxiosResponse) => {
      // Check for session rotation header and dispatch event if rotated
      const rotatedToken =
        (response.headers?.['x-session-rotate'] as string | undefined) ||
        (response.headers?.['X-Session-Rotate'] as string | undefined);
      if (rotatedToken && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(SESSION_ROTATED_EVENT, { detail: { token: rotatedToken } }));
      }

      // Preserve x-request-id from successful responses for traceability
      const reqId = response.headers?.['x-request-id'] as string | undefined;
      if (reqId) {
        response.data = { ...response.data, meta: { ...response.data?.meta, request_id: reqId } };
      }
      return response;
    },
    (error: AxiosError) => {
      // ── Request Cancellation (AbortController / CanceledError) ───────────────
      if (axios.isCancel(error) || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        const canceledError: ErrorResponse = {
          success: false,
          data: null,
          message: "Request was cancelled",
          error: {
            code: "REQUEST_CANCELLED",
            detail: "Request was cancelled by client.",
            status_code: 499,
          },
          meta: {
            timestamp: new Date().toISOString(),
            request_id: null,
            pagination: null,
          },
        };
        return Promise.reject(Object.assign(canceledError, { _url: error.config?.url || '', isCancel: true }));
      }

      if (error.response) {
        const data = error.response.data as Record<string, unknown> | unknown;
        const respHeaders = error.response.headers as Record<string, unknown> | undefined;
        const headerReqId =
          (respHeaders?.['x-request-id'] as string | undefined) ||
          (respHeaders?.['X-Request-Id'] as string | undefined) ||
          (respHeaders?.['X-Request-ID'] as string | undefined) ||
          (respHeaders?.['x-correlation-id'] as string | undefined) ||
          (respHeaders?.['x-amzn-trace-id'] as string | undefined) ||
          (respHeaders?.['cf-ray'] as string | undefined) ||
          (error.config?.headers?.['X-Request-ID'] as string | undefined);

        // If backend says to clear the session (stale / fingerprint mismatch /
        // hijacked session), fire global event so useAuth redirects to /login.
        // Cookie is already cleared server-side.
        if (data && typeof data === "object" && (data as Record<string, unknown>).clearSession === true) {
          dispatchSessionCleared();
        }

        // Backend sent a proper ApiErrorResponse — pass it through as-is,
        // ensuring request_id is preserved from headers if missing in body
        if (data && typeof data === "object" && (data as Record<string, unknown>).success === false && (data as Record<string, unknown>).error) {
          const errorData = data as Record<string, unknown> & { _url?: string; meta?: { request_id?: string } };
          errorData._url = error.config?.url || '';
          if (headerReqId && errorData.meta && !errorData.meta.request_id) {
            errorData.meta.request_id = headerReqId;
          }
          const errorDetail = errorData.error as Record<string, unknown> | undefined;
          const status = error.response.status;
          const url = error.config?.url || '';
          const method = error.config?.method?.toUpperCase() || 'GET';
          const isExpectedAuth = status === 401 && (url.includes('/auth/me') || url.includes('/auth/session'));

          if (!isExpectedAuth) {
            logger.error(`[API Error] ${method} ${url} (${status})`, {
              url,
              method,
              status_code: status,
              code: errorDetail?.code,
              detail: errorDetail?.detail || errorData.message,
              request_id: errorData.meta?.request_id || headerReqId,
            });
          }

          return Promise.reject(errorData as unknown as ErrorResponse);
        }

        // Fallback — normalize into ErrorResponse shape
        const responseData = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
        const meta = responseData.meta as Record<string, unknown> | undefined;
        const requestId = (meta?.request_id as string | undefined) ?? headerReqId ?? null;
        const errorsList = Array.isArray(responseData.errors) ? responseData.errors : null;

        const errorResponse: ErrorResponse = {
          success: false,
          data: null,
          message: (responseData.message as string) || (responseData.detail as string) || (responseData.error as string) || "An error occurred",
          error: {
            code: (responseData.code as string) || "API_ERROR",
            detail: (responseData.detail as string) || (responseData.message as string) || (responseData.error as string) || "An error occurred",
            status_code: error.response.status,
            errors: errorsList as ErrorResponse['error']['errors'],
          },
          meta: {
            timestamp: new Date().toISOString(),
            request_id: requestId,
            pagination: null,
          },
        };

        const status = error.response.status;
        const url = error.config?.url || '';
        const method = error.config?.method?.toUpperCase() || 'GET';
        const isExpectedAuth = status === 401 && (url.includes('/auth/me') || url.includes('/auth/session'));

        if (!isExpectedAuth) {
          logger.error(`[API Error] ${method} ${url} (${status})`, {
            url,
            method,
            status_code: status,
            code: errorResponse.error.code,
            detail: errorResponse.error.detail,
            request_id: requestId,
          });
        }

        return Promise.reject(Object.assign(errorResponse, { _url: error.config?.url || '' }));
      }

      // Network / Timeout error
      if (error.request) {
        const isTimeout =
          error.code === 'ECONNABORTED' ||
          error.code === 'ETIMEDOUT' ||
          (typeof error.message === 'string' && error.message.toLowerCase().includes('timeout'));

        const clientReqId = (error.config?.headers?.['X-Request-ID'] as string | undefined) || null;

        const networkError: ErrorResponse = {
          success: false,
          data: null,
          message: isTimeout
            ? "Request timed out. Please try again."
            : "Network error. Please check your connection.",
          error: {
            code: isTimeout ? "TIMEOUT_ERROR" : "NETWORK_ERROR",
            detail: isTimeout
              ? "The server took too long to respond."
              : "No response received from server.",
            status_code: isTimeout ? 408 : 0,
          },
          meta: {
            timestamp: new Date().toISOString(),
            request_id: clientReqId,
            pagination: null,
          },
        };
        logger.error(`[API Client] ${isTimeout ? 'Timeout' : 'Network'} Error: ${error.message}`, {
          url: error.config?.url,
          method: error.config?.method,
          request_id: clientReqId,
        });
        return Promise.reject(Object.assign(networkError, { _url: error.config?.url || '' }));
      }

      // Unknown error
      const unknownError: ErrorResponse = {
        success: false,
        data: null,
        message: error.message || "An unexpected error occurred",
        error: {
          code: error.code || "UNKNOWN_ERROR",
          detail: error.message || "An unexpected error occurred",
          status_code: 500,
        },
        meta: {
          timestamp: new Date().toISOString(),
          request_id: null,
          pagination: null,
        },
      };
      logger.error(`[API Client] Unknown Error: ${error.message || 'An unexpected error occurred'}`, {
        url: error.config?.url,
        method: error.config?.method,
        error,
      });
      return Promise.reject(Object.assign(unknownError, { _url: error.config?.url || '' }));
    }
  );

  // ── Request Interceptor ───────────────────────────────────────────────────

  client.interceptors.request.use(
    (config) => {
      config.headers = config.headers ?? {};

      // Anti-CSRF defense (VULN-05): custom header prevents cross-site form submission forgery
      if (!config.headers['X-Requested-With']) {
        config.headers['X-Requested-With'] = 'XMLHttpRequest';
      }

      // Ensure outgoing requests carry a client tracing ID if not already provided
      if (!config.headers['X-Request-ID'] && !config.headers['x-request-id']) {
        const generatedId = `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        config.headers['X-Request-ID'] = generatedId;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  return client;
}

// ============================================
// CLIENTS
// ============================================

/**
 * authClient — auth endpoints on the PTK backend (/api/v1/auth/*)
 * Intentionally has NO auto-unwrap interceptor — auth.service.ts calls unwrap()
 * manually because auth responses have a different envelope shape.
 */
export const authClient = createClient(AUTH_BASE_URL);

/**
 * ptkClient — PTK backend (port 8000)
 * Use for: scans, findings, reports, dashboard, scheduled scans, tools, admin logs
 *
 * Auto-unwraps ApiResponse[T]:
 *   - Non-paginated: response.data  →  the payload directly
 *   - Paginated:     response.data  →  { items, total, limit, offset, has_more }
 *
 * Blob/stream responses (exports) pass through untouched — they have no
 * "success" key so the unwrap check naturally skips them.
 *
 * Do NOT apply this interceptor to authClient.
 */
export const ptkClient = createClient(PTK_BASE_URL);

// Endpoints that communicate with external providers (AI models / OAuth upstream providers) need longer timeout
const EXTENDED_TIMEOUT_PATTERNS = ['/briefing', '/insights', '/ai', '/oauth', '/correlation'];
const EXTENDED_TIMEOUT = 60000;

// Auth endpoints must NOT carry X-Org-ID — they run before org context exists.
// V2 (/api/v2/auth/* + /api/v2/sessions) are identity-scoped (FI-A3.1).
const AUTH_PATH_PREFIXES = ['/api/v2/auth', '/api/v2/sessions'];

// VULN-05: Web client authentication is carried exclusively via HttpOnly cookies (ptk_session)
// using withCredentials: true. No Authorization: Bearer tokens are attached by browser requests.

authClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    config.baseURL = getApiBaseUrl();
  }
  const url = config.url || '';
  if (EXTENDED_TIMEOUT_PATTERNS.some((p) => url.includes(p))) {
    config.timeout = EXTENDED_TIMEOUT;
  }
  return config;
});

ptkClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    config.baseURL = getApiBaseUrl();
  }
  const url = config.url || '';

  // Extend timeout for slow AI calls and upstream OAuth code exchange
  if (EXTENDED_TIMEOUT_PATTERNS.some((p) => url.includes(p))) {
    config.timeout = EXTENDED_TIMEOUT;
  }

  // Inject active org header so backend resolves the correct tenant/context.
  const isAuthLoginPath = AUTH_PATH_PREFIXES.some((prefix) => url.startsWith(prefix));

  if (!isAuthLoginPath) {
    config.headers = config.headers ?? {};
    if (!config.headers['X-Org-ID']) {
      const orgId = sessionStore.getActiveOrgId() || orgStore.getOrgId();
      if (orgId && orgId !== 'personal') {
        config.headers['X-Org-ID'] = orgId;
      } else {
        config.headers['X-Org-ID'] = 'personal';
      }
    }
  }

  return config;
});

ptkClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data;
    if (body && typeof body === "object" && "success" in body && body.success === true) {
      const reqId = body.meta?.request_id ?? null;
      if (body.meta?.pagination) {
        response.data = {
          items: body.data,
          total: body.meta.pagination.total,
          limit: body.meta.pagination.limit,
          offset: body.meta.pagination.offset,
          has_more: body.meta.pagination.has_more,
          meta: body.meta,
          _requestId: reqId,
        };
      } else if (Array.isArray(body.data)) {
        response.data = body.data;
      } else if (body.data && typeof body.data === "object") {
        response.data = { ...body.data, _requestId: reqId };
      } else {
        response.data = body.data;
      }
    }

    // Notify global scan tracker when any new scan is initiated
    if (
      typeof window !== 'undefined' &&
      response.config.method?.toLowerCase() === 'post' &&
      response.config.url
    ) {
      const url = response.config.url;
      const isCreateScan =
        url === '/api/v2/scans' ||
        url.startsWith('/api/v2/scans?') ||
        url === '/api/v2/scans/adaptive' ||
        url.startsWith('/api/v2/scans/adaptive?');

      if (isCreateScan) {
        const payload = (response.data?.data ?? response.data) as Record<string, unknown> | undefined;
        if (payload && (payload.id || payload.scan_id)) {
          window.dispatchEvent(
            new CustomEvent('ptk:scan-started', {
              detail: {
                scan: {
                  ...payload,
                  id: (payload.id ?? payload.scan_id) as string,
                  status: ((payload.status as string) || 'running').toLowerCase(),
                },
              },
            })
          );
        }
      }
    }

    return response;
  },
  (error) => {
    // By this point createClient's interceptor has already normalized the error
    // into ErrorResponse shape — status lives at error.error.status_code.
    const err = error as Record<string, unknown>;
    const errorDetail = err.error as Record<string, unknown> | undefined;
    const statusCode = (errorDetail?.status_code as number) ?? 0;
    const errorCode  = (errorDetail?.code as string) ?? '';
    const requestUrl = (err._url as string) ?? '';
    const isAuthPolling =
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/session') ||
      requestUrl.includes('/api/v2/sessions') ||
      requestUrl.includes('/logout');
    // A 401 only means "session expired" on the auth plane — V2 auth + session
    // management + legacy V1 auth. A 401 on a legacy V1 RESOURCE endpoint
    // (/api/v1/dashboard, /targets, /notifications, /privacy, /organizations)
    // just means that endpoint can't authenticate a bearer-only V2 session; it
    // must NOT invalidate a valid V2 session (FI-AUTH-FE-1 §13, §14).
    const isAuthPlane =
      requestUrl.startsWith('/api/v2/auth') ||
      requestUrl.startsWith('/api/v2/sessions');

    if (statusCode === 401 && isAuthPlane && !isAuthPolling && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("session-expired"));
    }

    // Live Quota update notification on plan/quota limit exhaustion
    if (statusCode === 402 || errorCode === "PLAN_LIMIT_EXCEEDED" || errorCode === "QUOTA_EXCEEDED") {
      dispatchQuotaUpdated();
    }

    // Consent enforcement — backend returns 403 CONSENT_REQUIRED or CONSENT_OUTDATED
    // when the user has no active consent or the grace period has expired.
    if (
      statusCode === 403 &&
      (errorCode === "CONSENT_REQUIRED" || errorCode === "CONSENT_OUTDATED") &&
      typeof window !== "undefined"
    ) {
      dispatchConsentRequired(errorCode);
    }

    // If an org-scoped request failed because the user is not a member of the cached org,
    // clear the invalid org so subsequent requests don't loop with the stale X-Org-ID.
    const errorMessage = String((errorDetail?.detail as string) || (errorDetail?.message as string) || '');
    if (statusCode === 403 && (errorMessage.includes("not a member of this organization") || errorCode === "ORGANIZATION_NOT_IN_MEMBERSHIPS")) {
      orgStore.setOrgId(null);
    }

    return Promise.reject(error);
  }
);

/**
 * Default export — ptkClient
 * Keeps backward compatibility with existing `import apiClient` call-sites.
 */
export default ptkClient;