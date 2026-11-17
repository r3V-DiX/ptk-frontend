'use client';

import { useEffect } from 'react';
import { authService } from '@/features/auth/services/auth.service';
import { getErrorCode, getErrorStatus } from '@/features/auth/utils/auth-errors';

const CHECK_INTERVAL = 30_000; // check every 30 seconds

// AU-3: a single 401 is not proof of expiry — transient network blips, and
// authService.getCurrentUser()'s own V2→V1 fallback (a bearer-only V2 session
// legitimately 401s against the V1 cookie endpoint), can each produce one.
// Only these codes represent a confirmed auth failure on the endpoint that
// was actually checked (see app/api/v2/auth/deps.py _ERROR_MAP and
// app/middleware/exception_handler.py's HTTP-401→UNAUTHORIZED mapping).
const CONFIRMED_AUTH_FAILURE_CODES = new Set([
  'SESSION_EXPIRED',
  'SESSION_REVOKED',
  'SESSION_INVALID',
  'UNAUTHORIZED',
]);

const REQUIRED_CONSECUTIVE_FAILURES = 2;

/**
 * Periodic session health check (FI-A3.0, hardened AU-3). Calls
 * authService.getCurrentUser() — dual-mode: V2 /auth/me when a V2 session
 * exists, V1 /api/v1/auth/me cookie fallback otherwise — so both session
 * architectures are validated on the same timer.
 *
 * Only 2 *consecutive* confirmed-auth-failure checks fire the global
 * session-expired event. Any successful check, or any failure that isn't a
 * confirmed auth failure (network error, 5xx, unrelated 401/403), resets the
 * streak — it does not count and does not carry over. Once fired, further
 * failures don't re-dispatch until a success resets the guard.
 */
export function useSessionGuard() {
  useEffect(() => {
    let consecutiveFailures = 0;
    let expiredDispatched = false;

    const check = async () => {
      // Pause polling if browser tab is hidden in the background
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }

      try {
        await authService.getCurrentUser();
        consecutiveFailures = 0;
        expiredDispatched = false;
      } catch (err) {
        const status = getErrorStatus(err);
        const code = getErrorCode(err);
        const isConfirmedAuthFailure =
          status === 401 && !!code && CONFIRMED_AUTH_FAILURE_CODES.has(code);

        if (!isConfirmedAuthFailure) {
          consecutiveFailures = 0;
          return;
        }

        consecutiveFailures += 1;
        if (consecutiveFailures >= REQUIRED_CONSECUTIVE_FAILURES && !expiredDispatched) {
          expiredDispatched = true;
          // Fire the modal event — SessionExpiredModal handles navigation via
          // window.location.href (hard nav) which resets AuthProvider state.
          // Never call router.push here: it's a soft nav that keeps user in
          // memory, causing the login page to redirect straight back to dashboard.
          window.dispatchEvent(new CustomEvent('session-expired'));
        }
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        // Tab brought back into focus: trigger immediate validation
        check();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    const id = setInterval(check, CHECK_INTERVAL);
    return () => {
      clearInterval(id);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, []);
}
