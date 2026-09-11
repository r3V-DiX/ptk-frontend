'use client';

import { useEffect } from 'react';
import { telemetry } from '@/lib/telemetry/sentry';

export function TelemetryInitializer() {
  useEffect(() => {
    telemetry.init();
  }, []);

  return null;
}
