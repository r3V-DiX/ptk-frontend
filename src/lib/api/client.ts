// Path: src/lib/api/client.ts
// API Client — Split into authClient (shared-service) and ptkClient (PTK backend)

import axios, { AxiosError, AxiosResponse } from "axios";
import type { ErrorResponse } from "@/types/api/base-response.types";
import { orgStore } from "@/lib/store/orgStore";
import { sessionStore } from "@/lib/store/sessionStore";


// ============================================
// BASE URLS
// ============================================

const PTK_BASE_URL  = process.env.NEXT_PUBLIC_PTK_URL || "http://localhost:8000";
const AUTH_BASE_URL = PTK_BASE_URL;

// ============================================
// CLEAR SESSION EVENT
// When backend returns clearSession: true (stale/hijacked session),
// we fire this event so useAuth can clear local state and redirect to /login.
// The cookie is already cleared server-side at this point.
// ============================================

export const SESSION_CLEARED_EVENT  = "auth:session_cleared";
export const CONSENT_REQUIRED_EVENT = "consent:required";
export const CONSENT_OUTDATED_EVENT = "consent:outdated";

// Once the user accepts consent, silence all further CONSENT_REQUIRED events
// for the rest of this page lifecycle. Resets automatically on page reload.
// This prevents stale in-flight requests that were queued before the accept
// from re-triggering the wall after consent/accept returns 200.
let _consentAccepted = false;
export function markConsentAccepted() { _consentAccepted = true; }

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
    (response: AxiosResponse) => response,
    (error: AxiosError) => {
      if (error.response) {
        const data = error.response.data as Record<string, unknown> | unknown;

        // If backend says to clear the session (stale / fingerprint mismatch /
        // hijacked session), fire global event so useAuth redirects to /login.
        // Cookie is already cleared server-side.
        if (data && typeof data === "object" && (data as Record<string, unknown>).clearSession === true) {
          dispatchSessionCleared();
        }

        // Backend sent a proper ApiErrorResponse — pass it through as-is
        if (data && typeof data === "object" && (data as Record<string, unknown>).success === false && (data as Record<string, unknown>).error) {
          const errorData = data as Record<string, unknown> & { _url?: string; meta?: { request_id?: string } };
          errorData._url = error.config?.url || '';
          return Promise.reject(errorData as unknown as ErrorResponse);
        }

        // Fallback — normalize into ErrorResponse shape
        const responseData = data as Record<string, unknown> | undefined;
        const meta = responseData?.meta as Record<string, unknown> | undefined;
        const requestId = (meta?.request_id as string | undefined) ?? error.response.headers?.['x-request-id'] ?? null;
        const errorResponse: ErrorResponse = {
          success: false,
          data: null,
          message: (responseData?.message as string) || (responseData?.detail as string) || (responseData?.error as string) || "An error occurred",
          error: {
            code: (responseData?.code as string) || "API_ERROR",
            detail: (responseData?.detail as string) || (responseData?.message as string) || (responseData?.error as string) || "An error occurred",
            status_code: error.response.status,
          },
          meta: {
            timestamp: new Date().toISOString(),
            request_id: requestId,
            pagination: null,
          },
        };

        return Promise.reject(Object.assign(errorResponse, { _url: error.config?.url || '' }));
      }

      // Network error
      if (error.request) {
        const networkError: ErrorResponse = {
          success: false,
          data: null,
          message: "Network error. Please check your connection.",
          error: {
            code: "NETWORK_ERROR",
            detail: "No response received from server.",
            status_code: 0,
          },
          meta: {
            timestamp: new Date().toISOString(),
            request_id: null,
            pagination: null,
          },
        };
        console.error("[API Client] Network Error:", error.message);
        return Promise.reject(networkError);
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
      console.error("[API Client] Unknown Error:", error);
      return Promise.reject(unknownError);
    }
  );

  // ── Request Interceptor ───────────────────────────────────────────────────

  client.interceptors.request.use(
    (config) => config,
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

// AI endpoints (briefing, insights) need longer timeout — Bedrock can take 15-25s
const AI_PATH_PATTERNS = ['/briefing', '/insights', '/ai'];
const AI_TIMEOUT = 60000;

// Auth endpoints must NOT carry X-Org-ID — they run before org context exists.
// Both V1 (/api/v1/auth/*) and V2 (/api/v2/auth/* + /api/v2/sessions) are
// identity-scoped: V2 identity is resolved from the bearer session (FI-A3.1),
// so org scoping is the backend's job (context selection) rather than a header.
const AUTH_PATH_PREFIXES = ['/api/v1/auth', '/api/v2'];

// V2 endpoints are bearer-token authenticated. The token comes from
// sessionStore.getBearerToken() — the real access_token delivered by the
// completion routes since FI-A3.1 (never the session_id, see sessionStore docs).
const V2_PATH_PREFIX = '/api/v2';

// FE-ONB-V2-4: these two legacy V1 endpoints sit AHEAD of onboarding —
// OnboardingGate checks consent before the app (and any other V1 read) ever
// mounts, so a fresh V2-only registration (bearer session, no V1 cookie yet)
// must be able to authenticate them too. The backend's get_current_user
// already accepts an Authorization: Bearer header and resolves a V2 session
// to the same user via the identity's legacy-user mirror — verified against
// real Postgres, no backend change needed. Deliberately scoped to just these
// two paths, not all of /api/v1/* — dashboard/targets/notifications are not
// being migrated to V2 this sprint, and OnboardingGate already prevents the
// app (and those reads) from mounting until this resolves.
const V1_CONSENT_PATHS = [
  '/api/v1/privacy/consent/status',
  '/api/v1/privacy/consent/accept',
];

ptkClient.interceptors.request.use((config) => {
  const url = config.url || '';

  // Extend timeout for slow AI calls
  if (AI_PATH_PATTERNS.some(p => url.includes(p))) {
    config.timeout = AI_TIMEOUT;
  }

  // Inject active org header on every non-auth request so the backend
  // can scope all resource queries to the correct org.
  const isAuthPath = AUTH_PATH_PREFIXES.some(prefix => url.startsWith(prefix));
  if (!isAuthPath) {
    const orgId = orgStore.getOrgId();
    if (orgId) {
      config.headers = config.headers ?? {};
      config.headers['X-Org-ID'] = orgId;
    }
  }

  // V2 bearer token injection. Only attach when we actually have a session —
  // begin/register/recovery run unauthenticated. Also attached to the two
  // pre-onboarding V1 consent endpoints (see V1_CONSENT_PATHS above) — a
  // no-op for V1-cookie sessions (no V2 bearer exists to attach) and additive
  // for V2-only sessions (the cookie, if any, is still sent as-is via
  // withCredentials; the backend checks the cookie first regardless).
  if (url.startsWith(V2_PATH_PREFIX) || V1_CONSENT_PATHS.some((p) => url.startsWith(p))) {
    const token = sessionStore.getBearerToken();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }

  return config;
});

ptkClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data;

    if (body && typeof body === "object" && "success" in body && body.success === true) {
      if (body.meta?.pagination) {
        // Paginated response — flatten pagination into the payload so callers
        // don't lose total/limit/offset/has_more when the wrapper is stripped.
        response.data = {
          items: body.data,
          total: body.meta.pagination.total,
          limit: body.meta.pagination.limit,
          offset: body.meta.pagination.offset,
          has_more: body.meta.pagination.has_more,
        };
      } else {
        // Single item / action result
        response.data = body.data;
      }
    }

    // Anything without a "success" key (blobs, streams, auth responses) falls
    // through untouched.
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
      requestUrl.includes('/api/v2/sessions');
    // A 401 only means "session expired" on the auth plane — V2 auth + session
    // management + legacy V1 auth. A 401 on a legacy V1 RESOURCE endpoint
    // (/api/v1/dashboard, /targets, /notifications, /privacy, /organizations)
    // just means that endpoint can't authenticate a bearer-only V2 session; it
    // must NOT invalidate a valid V2 session (FI-AUTH-FE-1 §13, §14).
    const isAuthPlane =
      requestUrl.startsWith('/api/v2/auth') ||
      requestUrl.startsWith('/api/v2/sessions') ||
      requestUrl.startsWith('/api/v1/auth');

    if (statusCode === 401 && isAuthPlane && !isAuthPolling && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("session-expired"));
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

    return Promise.reject(error);
  }
);

/**
 * Default export — ptkClient
 * Keeps backward compatibility with existing `import apiClient` call-sites.
 */
export default ptkClient;