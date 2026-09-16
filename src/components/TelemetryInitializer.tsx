'use client';

import { useEffect } from 'react';
import { telemetry } from '@/lib/telemetry/sentry';
import { useAuth } from '@/contexts/auth-context';

export function TelemetryInitializer() {
  const { user, activeOrgId } = useAuth();

  useEffect(() => {
    telemetry.init();
  }, []);

  useEffect(() => {
    telemetry.setUserContext(user?.id ? String(user.id) : null, activeOrgId ? String(activeOrgId) : null);
  }, [user?.id, activeOrgId]);

  return null;
}
