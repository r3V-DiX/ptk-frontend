'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/api/client';

const CHECK_INTERVAL = 30_000; // check every 30 seconds

export function useSessionGuard() {
  const router = useRouter();

  useEffect(() => {
    const check = async () => {
      try {
        await authClient.get('/api/v1/auth/me');
      } catch (err: any) {
        const status =
          err?.error?.status_code ??
          err?.response?.status ??
          err?.status_code ?? 0;

        if (status === 401) {
          router.push('/login?expired=true');
        }
      }
    };

    const id = setInterval(check, CHECK_INTERVAL);
    return () => clearInterval(id);
  }, [router]);
}