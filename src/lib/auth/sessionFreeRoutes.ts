/**
 * src/lib/auth/sessionFreeRoutes.ts
 *
 * Routes where src/middleware.ts's own redirect logic already guarantees no
 * session cookie can exist when the page actually renders:
 *   - AUTH_ROUTES ('/login', '/register', '/register/business'): middleware
 *     redirects an authenticated visitor away
 *     (`AUTH_ROUTES.includes(pathname) && hasSession` → redirect to '/'), so
 *     if one of these pages renders at all, hasSession was false.
 *   - '/' (root marketing landing): middleware redirects an authenticated
 *     visitor straight to /dashboard; the landing page only ever renders for
 *     a session-free visitor.
 *
 * Used ONLY to skip the mount-time V1 `/api/v1/auth/me` dual-mode-fallback
 * probe in useAuth() (AUTH HARDENING chunk 6) when no V2 session exists
 * either — every other public route (e.g. /tools, /policy, /privacy-center,
 * /join) is intentionally left OUT of this list because middleware allows
 * those through regardless of session state, so a real logged-in visitor can
 * land there and the probe must still run to reflect their session.
 *
 * Keep in sync with AUTH_ROUTES in src/middleware.ts if that list changes.
 */
const SESSION_FREE_ROUTES = new Set([
  '/',
  '/login',
  '/register',
  '/register/business',
  '/auth/callback',
  '/callback',
]);

export function isSessionFreeRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  if (SESSION_FREE_ROUTES.has(pathname)) return true;
  if (pathname.startsWith('/auth/callback')) return true;
  return false;
}
