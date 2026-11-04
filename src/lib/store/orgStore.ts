/**
 * lib/store/orgStore.ts
 *
 * Module-level store for the active org_id (and, since FI-A3.0, the active
 * workspace_id). Lives outside React so Axios interceptors (which run outside
 * the component tree) can read it synchronously on every request.
 *
 * Backed by localStorage so the selection survives page reloads.
 * Falls back to in-memory if localStorage is unavailable (SSR, private browsing).
 *
 * Write: authService.getCurrentUser() calls setOrgId() after /auth/me resolves.
 *        OrgSwitcher calls setOrgId() on user selection.
 *        sessionStore.applySession()/applyContext() sync both ids from Auth V2.
 * Read:  ptkClient request interceptor calls getOrgId() to inject X-Org-ID.
 */

const ORG_STORAGE_KEY = 'ptk_active_org_id';
const WORKSPACE_STORAGE_KEY = 'ptk_active_workspace_id';
function readStorage(key: string): string | null {
  try {
    // Prefer tab-scoped sessionStorage to isolate workspace context across multiple tabs
    if (typeof sessionStorage !== 'undefined') {
      const sessionVal = sessionStorage.getItem(key);
      if (sessionVal !== null) return sessionVal;
    }
    // Fall back to localStorage for initial default in new tabs
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    // Write tab-scoped context first
    if (typeof sessionStorage !== 'undefined') {
      if (value === null) {
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
      }
    }
    // Mirror to localStorage so subsequent new tabs default to this workspace
    if (typeof localStorage !== 'undefined') {
      if (value === null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    }
  } catch {
    // quota exceeded or private browsing — silently degrade to in-memory
  }
}

// In-memory fallback (also acts as a synchronous cache so getOrgId() never
// hits localStorage on every single Axios request).
let _activeOrgId: string | null = readStorage(ORG_STORAGE_KEY);
let _activeWorkspaceId: string | null = readStorage(WORKSPACE_STORAGE_KEY);

export const orgStore = {
  getOrgId(): string | null {
    return _activeOrgId;
  },

  setOrgId(orgId: string | null): void {
    _activeOrgId = orgId;
    writeStorage(ORG_STORAGE_KEY, orgId);
  },

  getWorkspaceId(): string | null {
    return _activeWorkspaceId;
  },

  setWorkspaceId(workspaceId: string | null): void {
    _activeWorkspaceId = workspaceId;
    writeStorage(WORKSPACE_STORAGE_KEY, workspaceId);
  },

  /** Clear both the active org and workspace context. */
  clear(): void {
    _activeOrgId = null;
    _activeWorkspaceId = null;
    writeStorage(ORG_STORAGE_KEY, null);
    writeStorage(WORKSPACE_STORAGE_KEY, null);
  },
};

export default orgStore;
