'use client';
// DEPRECATED: /dashboard/admin redirects to the dedicated /admin/dashboard portal.
// Original implementation lives in /app/admin/. Remove this file once all
// internal links pointing to /dashboard/admin have been updated.

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LegacyAdminRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/admin/dashboard'); }, [router]);
  return null;
}
