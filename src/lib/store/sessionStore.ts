/**
 * lib/store/sessionStore.ts
 *
 * Module-level store for the Auth V2 session state (FI-A3.0 / VULN-05).
 *
 * Web client session authentication is carried strictly by browser-managed
 * HttpOnly, Secure, SameSite=Lax cookies (`ptk_session`) issued by the backend.
 * Raw bearer tokens are NEVER stored in localStorage, sessionStorage, or in-memory
 * state.
 *
 * This store persists non-sensitive routing context (identity_id, session_id,
 * active_org_id, active_workspace_id) to localStorage under `ptk_v2_session` so
 * multi-tab navigation and tenant context persist across page reloads.
 *
 * Write:  authService / use-auth establish + switch the session via applySession()
 *         and applyContext(). use-auth stores the pending verification.
 * Read:   Components and route guards inspect hasSession(), getActiveOrgId(),
 *         and getIdentityId().
 */

import { orgStore } from './orgStore';

const STORAGE_KEY = 'ptk_v2_session';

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
  active_org_id: string | null;
  active_workspace_id: string | null;
  remember_me: boolean;
  pending: PendingVerification | null;
}

const DEFAULT_STATE: V2SessionState = {
  identity_id: null,
  session_id: null,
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
      return { ...DEFAULT_STATE, ...parsed };
    }
    const sessionRaw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(STORAGE_KEY) : null;
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw) as Partial<V2SessionState>;
      return { ...DEFAULT_STATE, ...parsed };
    }
    return { ...DEFAULT_STATE };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeStorage(state: V2SessionState): void {
  try {
    if (typeof window === 'undefined') return;
    // Persist safe session context only (no credential tokens)
    const serialized = JSON.stringify(state);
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
          _state = { ...DEFAULT_STATE, ...parsed };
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
   * @deprecated VULN-05: Web client authenticates via HttpOnly cookies (ptk_session).
   * Raw bearer tokens are no longer retained in frontend state. Returns null.
   */
  getBearerToken(): string | null {
    return null;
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
      active_org_id: input.active_org_id ?? null,
      active_workspace_id: input.active_workspace_id ?? null,
      remember_me: input.remember_me ?? false,
      pending: null, // a completed session consumes the OTP challenge
    });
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
  },
};

export default sessionStore;
