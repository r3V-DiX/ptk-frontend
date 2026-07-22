/**
 * lib/store/orgStore.ts
 *
 * Module-level store for the active org_id.
 * Lives outside React so Axios interceptors (which run outside the component
 * tree) can read it synchronously on every request.
 *
 * Backed by localStorage so the selection survives page reloads.
 * Falls back to in-memory if localStorage is unavailable (SSR, private browsing).
 *
 * Write: authService.getCurrentUser() calls setOrgId() after /auth/me resolves.
 *        OrgSwitcher calls setOrgId() on user selection.
 * Read:  ptkClient request interceptor calls getOrgId() to inject X-Org-ID.
 */

const STORAGE_KEY = 'ptk_active_org_id';

function readStorage(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

function writeStorage(value: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (value === null) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, value);
    }
  } catch {
    // quota exceeded or private browsing — silently degrade to in-memory
  }
}

// In-memory fallback (also acts as a synchronous cache so getOrgId() never
// hits localStorage on every single Axios request).
let _activeOrgId: string | null = readStorage();

export const orgStore = {
  getOrgId(): string | null {
    return _activeOrgId;
  },

  setOrgId(orgId: string | null): void {
    _activeOrgId = orgId;
    writeStorage(orgId);
  },

  clear(): void {
    _activeOrgId = null;
    writeStorage(null);
  },
};

export default orgStore;
