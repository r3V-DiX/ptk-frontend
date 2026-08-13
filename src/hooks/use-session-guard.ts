'use client';

import { useEffect } from 'react';
import { authService } from '@/features/auth/services/auth.service';
import { getErrorStatus } from '@/features/auth/utils/auth-errors';

const CHECK_INTERVAL = 30_000; // check every 30 seconds

/**
 * Periodic session health check (FI-A3.0). Calls authService.getCurrentUser()
 * — dual-mode: V2 /auth/me when a V2 session exists, V1 /api/v1/auth/me cookie
 * fallback otherwise — so both session architectures are validated on the same
 * timer. A 401 fires the global session-expired event.
 */
export function useSessionGuard() {
  useEffect(() => {
    const check = async () => {
      try {
        await authService.getCurrentUser();
      } catch (err) {
        // Fire the modal event — SessionExpiredModal handles navigation via
        // window.location.href (hard nav) which resets AuthProvider state.
        // Never call router.push here: it's a soft nav that keeps user in
        // memory, causing the login page to redirect straight back to dashboard.
        if (getErrorStatus(err) === 401) {
          window.dispatchEvent(new CustomEvent('session-expired'));
        }
      }
    };

    const id = setInterval(check, CHECK_INTERVAL);
    return () => clearInterval(id);
  }, []);
}
