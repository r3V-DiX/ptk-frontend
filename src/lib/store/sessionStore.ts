/**
 * lib/store/sessionStore.ts
 *
 * Module-level store for the Auth V2 session state (FI-A3.0).
 * Lives outside React so the Axios interceptors (which run outside the
 * component tree) can read the bearer token synchronously on every V2 request.
 *
 * The V2 backend is bearer-token only (no HttpOnly cookie, unlike V1). Since
 * FI-A3.1 the completion routes (login/register/complete + OAuth) return a real
 * `access_token`, which the caller threads into applySession() as bearer_token.
 * `getBearerToken()` returns that stored bearer token only — the session_id is
 * an opaque database id, never a credential, so it must not be sent as the
 * Authorization header.
 *
 * The store also tracks the pending OTP verification (`verification_id`) so a
 * begin → complete flow can chain across page-level calls (the V1 flow did not
 * need this — V2 login/register/complete require the verification_id issued by
 * begin).
 *
 * Persisted to localStorage under `ptk_v2_session`; falls back to in-memory
 * when localStorage is unavailable (SSR, private browsing) — same pattern as
 * orgStore.
 *
 * Write:  authService / use-auth establish + switch the session via applySession()
 *         and applyContext().  use-auth stores the pending verification.
 * Read:   ptkClient request interceptor calls getBearerToken() to inject the
 *         Authorization header on /api/v2 requests.
 */

import { orgStore } from './orgStore';

const STORAGE_KEY = 'ptk_v2_session';

/**
 * Presence-marker cookie for the edge route guard (src/middleware.ts).
 *
 * Auth V2 is bearer-token only — it never sets the HttpOnly `r_suite_session`
 * cookie the middleware keys on. After applySession() the middleware would
 * otherwise bounce every navigation to /login even though a real V2 session
 * exists, so the shell could never load for a V2 sign-in.
 *
 * This marker is a NON-CREDENTIAL presence flag: it holds no token (the bearer
 * lives in localStorage under `ptk_v2_session` and is only ever sent as the
 * Authorization header to /api/v2), it grants no API access, and the backend
 * never reads or trusts it. Its only job is to let the app shell load so the
 * client can resolve the real session through the bearer (getCurrentUser,
 * dual-mode V2-first). Set on applySession, cleared on clear() — the marker
 * lifecycle mirrors the V2 session exactly.
 */
const V2_PRESENCE_COOKIE = 'ptk_v2_auth';
const V2_PRESENCE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days — matches localStorage persistence

function setSessionMarker(): void {
  try {
    if (typeof document === 'undefined') return;
    const isSecure = typeof window !== 'undefined' && (window.location.protocol === 'https:' || process.env.NODE_ENV === 'production');
    const secureFlag = isSecure ? '; Secure' : '';
    document.cookie = `${V2_PRESENCE_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${V2_PRESENCE_MAX_AGE}${secureFlag}`;
  } catch {
    // Marker is best-effort shell-presence only — the real session still works.
  }
}

function clearSessionMarker(): void {
  try {
    if (typeof document === 'undefined') return;
    const isSecure = typeof window !== 'undefined' && (window.location.protocol === 'https:' || process.env.NODE_ENV === 'production');
    const secureFlag = isSecure ? '; Secure' : '';
    document.cookie = `${V2_PRESENCE_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=0${secureFlag}`;
  } catch {
    // Ignore — teardown is best-effort.
  }
}

/** The pending OTP challenge issued by a V2 begin endpoint. */
export interface PendingVerification {
  verification_id: string;
  email: string;
  /** Which flow issued the challenge — login/complete vs register/complete. */
  kind: 'login' | 'register';
}

export interface V2SessionState {
  identity_id: string | null;
  session_id: string | null;
  /** Real bearer token delivered by the backend (FI-A3.1). Null before completion. */
  bearer_token: string | null;
  active_org_id: string | null;
  active_workspace_id: string | null;
  remember_me: boolean;
  pending: PendingVerification | null;
}

const DEFAULT_STATE: V2SessionState = {
  identity_id: null,
  session_id: null,
  bearer_token: null,
  active_org_id: null,
  active_workspace_id: null,
  remember_me: false,
  pending: null,
};

function readStorage(): V2SessionState {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_STATE };
    // Check localStorage first (shared across all tabs), fallback to sessionStorage
    const localRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (localRaw) {
      const parsed = JSON.parse(localRaw) as Partial<V2SessionState>;
      // PTK-005: Never restore bearer_token from localStorage
      return { ...DEFAULT_STATE, ...parsed, bearer_token: null };
    }
    const sessionRaw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(STORAGE_KEY) : null;
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw) as Partial<V2SessionState>;
      return { ...DEFAULT_STATE, ...parsed, bearer_token: null };
    }
    return { ...DEFAULT_STATE };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeStorage(state: V2SessionState): void {
  try {
    if (typeof window === 'undefined') return;
    // PTK-005: Strip bearer_token before persisting to storage.
    // Session authentication is carried by HttpOnly session cookie,
    // and in-memory bearer_token is kept in _state only.
    const { bearer_token: _omitted, ...safeState } = state;
    const serialized = JSON.stringify(safeState);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, serialized);
    }
    // Clean up any stale sessionStorage copy
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // quota exceeded or private browsing — silently degrade to in-memory
  }
}

function clearAllStorage(): void {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(STORAGE_KEY);
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore teardown errors
  }
}

function scrubLegacyTokens(): void {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && raw.includes('"bearer_token"')) {
      const parsed = JSON.parse(raw);
      if (parsed.bearer_token) {
        delete parsed.bearer_token;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
    }
  } catch {
    // Ignore scrub errors
  }
}

scrubLegacyTokens();

let _state: V2SessionState = readStorage();

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      if (event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          _state = { ...DEFAULT_STATE, ...parsed, bearer_token: _state.bearer_token };
        } catch {
          _state = { ...DEFAULT_STATE };
        }
      } else {
        _state = { ...DEFAULT_STATE };
      }
    }
  });
}

/** Persist to storage and keep the in-memory cache in sync. */
function commit(next: V2SessionState): void {
  _state = next;
  writeStorage(next);
}

export const sessionStore = {
  // ── Session identity ─────────────────────────────────────────────────────

  hasSession(): boolean {
    return Boolean(_state.identity_id && _state.session_id);
  },

  getIdentityId(): string | null {
    return _state.identity_id;
  },

  getSessionId(): string | null {
    return _state.session_id;
  },

  /**
   * The bearer token for V2 requests. FI-A3.1: the backend delivers a real
   * access_token from every completion route, so this returns the stored
   * bearer_token only — never the session_id (an opaque DB id, not a
   * credential).
   */
  getBearerToken(): string | null {
    return _state.bearer_token;
  },

  getRememberMe(): boolean {
    return _state.remember_me;
  },

  /**
   * Establish (or replace) the V2 session after a successful
   * login/register/complete or OAuth login. Syncs the active org into orgStore
   * so the V1 resource calls keep scoping via X-Org-ID.
   */
  applySession(input: {
    identity_id: string;
    session_id: string;
    bearer_token?: string | null;
    active_org_id?: string | null;
    active_workspace_id?: string | null;
    remember_me?: boolean;
  }): void {
    commit({
      ..._state,
      identity_id: input.identity_id,
      session_id: input.session_id,
      bearer_token: input.bearer_token ?? _state.bearer_token,
      active_org_id: input.active_org_id ?? null,
      active_workspace_id: input.active_workspace_id ?? null,
      remember_me: input.remember_me ?? false,
      pending: null, // a completed session consumes the OTP challenge
    });
    setSessionMarker();
    orgStore.setOrgId(input.active_org_id ?? null);
    orgStore.setWorkspaceId(input.active_workspace_id ?? null);
  },

  // ── Context (active org / workspace) ─────────────────────────────────────

  getActiveOrgId(): string | null {
    return _state.active_org_id;
  },

  getActiveWorkspaceId(): string | null {
    return _state.active_workspace_id;
  },

  /** Apply a resolved context (from /auth/context/* or /auth/me). */
  applyContext(input: {
    active_org_id?: string | null;
    active_workspace_id?: string | null;
  }): void {
    const nextOrgId = input.active_org_id !== undefined ? input.active_org_id : _state.active_org_id;
    const nextWsId = input.active_workspace_id !== undefined ? input.active_workspace_id : _state.active_workspace_id;
    commit({
      ..._state,
      active_org_id: nextOrgId,
      active_workspace_id: nextWsId,
    });
    if (input.active_org_id !== undefined) orgStore.setOrgId(input.active_org_id);
    if (input.active_workspace_id !== undefined) orgStore.setWorkspaceId(input.active_workspace_id);
  },

  // ── Pending OTP verification ─────────────────────────────────────────────

  getPending(): PendingVerification | null {
    return _state.pending;
  },

  setPending(pending: PendingVerification): void {
    commit({ ..._state, pending });
  },

  clearPending(): void {
    commit({ ..._state, pending: null });
  },

  // ── Teardown ─────────────────────────────────────────────────────────────

  clear(): void {
    _state = { ...DEFAULT_STATE };
    clearAllStorage();
    clearSessionMarker();
  },
};

export default sessionStore;
