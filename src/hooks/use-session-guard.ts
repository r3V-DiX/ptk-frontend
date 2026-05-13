'use client';

import { useEffect } from 'react';
import { authClient } from '@/lib/api/client';

const CHECK_INTERVAL = 30_000; // check every 30 seconds

export function useSessionGuard() {
  useEffect(() => {
    const check = async () => {
      try {
        await authClient.get('/api/v1/auth/me');
      } catch (err: any) {
        const status =
          err?.error?.status_code ??
          err?.response?.status ??
          err?.status_code ?? 0;

        // Fire the modal event — SessionExpiredModal handles navigation via
        // window.location.href (hard nav) which resets AuthProvider state.
        // Never call router.push here: it's a soft nav that keeps user in
        // memory, causing the login page to redirect straight back to dashboard.
        if (status === 401) {
          window.dispatchEvent(new CustomEvent('session-expired'));
        }
      }
    };

    const id = setInterval(check, CHECK_INTERVAL);
    return () => clearInterval(id);
  }, []);
}