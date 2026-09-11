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
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // Window global hook for Sentry if loaded via script or next-sentry
    if (this.dsn && (window as unknown as { Sentry?: { init: (opts: unknown) => void } }).Sentry) {
      (window as unknown as { Sentry: { init: (opts: unknown) => void } }).Sentry.init({
        dsn: this.dsn,
        environment: process.env.NODE_ENV,
        tracesSampleRate: 0.1,
      });
    }

    // Global error listeners to capture uncaught runtime exceptions & unhandled rejections
    window.addEventListener('error', (event) => {
      // Ignore cross-origin script error noise with no message
      if (!event.error && !event.message) return;
      this.captureError(event.error || event.message, {
        tags: { type: 'uncaught_exception' },
        extra: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const error = reason instanceof Error ? reason : String(reason || 'Unhandled Promise Rejection');
      this.captureError(error, {
        tags: { type: 'unhandled_rejection' },
        extra: {
          reason: typeof reason === 'object' ? reason : undefined,
        },
      });
    });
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
