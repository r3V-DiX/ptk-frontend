/**
 * src/lib/telemetry/sentry.ts
 *
 * Lightweight error monitoring & Sentry bridge for Pentoolkit.
 * Initializes external error capture if NEXT_PUBLIC_SENTRY_DSN is configured.
 */

type SeverityLevel = 'debug' | 'info' | 'warning' | 'error' | 'fatal';

interface ErrorContext {
  request_id?: string;
  org_id?: string;
  user_id?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

class TelemetryClient {
  private dsn: string | null = null;
  private initialized = false;

  constructor() {
    this.dsn = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SENTRY_DSN || null : null;
  }

  init(): void {
    if (this.initialized || !this.dsn || typeof window === 'undefined') return;
    this.initialized = true;
    // Window global hook for Sentry if loaded via script or next-sentry
    if ((window as unknown as { Sentry?: { init: (opts: unknown) => void } }).Sentry) {
      (window as unknown as { Sentry: { init: (opts: unknown) => void } }).Sentry.init({
        dsn: this.dsn,
        environment: process.env.NODE_ENV,
        tracesSampleRate: 0.1,
      });
    }
  }

  captureError(error: Error | string, context?: ErrorContext): void {
    if (typeof window === 'undefined') return;
    const sentry = (window as unknown as { Sentry?: { captureException: (err: unknown, ctx?: unknown) => void; captureMessage: (msg: string, ctx?: unknown) => void } }).Sentry;
    if (sentry) {
      if (typeof error === 'string') {
        sentry.captureMessage(error, { extra: context });
      } else {
        sentry.captureException(error, { extra: context });
      }
    }
  }
}

export const telemetry = new TelemetryClient();
