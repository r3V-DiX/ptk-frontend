/**
 * src/lib/telemetry/sentry.ts
 *
 * Enterprise Dual-Mode Telemetry & Error Reporting Pipeline for Pentoolkit.
 * Features:
 *  - Tier 1: Sentry integration when NEXT_PUBLIC_SENTRY_DSN is configured
 *  - Tier 2: First-party beacon reporting (/api/telemetry/errors) for zero-config observability
 *  - In-memory fingerprinting, deduplication cooldown (10s), and client rate limiting
 *  - Browser extension and ResizeObserver noise filtering
 *  - Automatic sensitive data redaction
 *  - Context enrichment (user_id, org_id, url, user_agent, timestamp)
 */

export interface Breadcrumb {
  timestamp: string;
  category: 'navigation' | 'ui' | 'http' | 'auth' | 'custom';
  message: string;
  level?: 'info' | 'warn' | 'error';
  data?: Record<string, unknown>;
}

export interface ErrorContext {
  request_id?: string;
  org_id?: string;
  user_id?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  componentStack?: string;
}

const SENSITIVE_PATTERNS = [
  /bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g,
  /(?:password|token|access_token|refresh_token|secret|api[_-]?key|client[_-]?secret|auth|authorization|credential)\s*[:=]\s*["']?([^"'\s,;]+)["']?/gi,
  /([?&](?:token|code|secret|api[_-]?key|client[_-]?secret|session|state|pin|password|access_token|refresh_token)=)([^&#\s]+)/gi,
  /-----BEGIN[ A-Z0-9_-]*PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]*PRIVATE KEY-----/gi,
  /\bsess_[a-zA-Z0-9_-]{16,}\b/gi,
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
];

function sanitizeString(str: string): string {
  let cleaned = str;
  for (const pattern of SENSITIVE_PATTERNS) {
    cleaned = cleaned.replace(pattern, (match, p1) => {
      if (p1 && match.includes('=')) return `${p1}[REDACTED]`;
      return '[REDACTED]';
    });
  }
  return cleaned;
}

function safeJsonStringify(obj: unknown, maxLen = 32768): string {
  const seen = new WeakSet();
  try {
    const str = JSON.stringify(obj, (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) {
          return '[Circular]';
        }
        seen.add(value);
      }
      if (typeof value === 'string' && value.length > 2000) {
        return value.slice(0, 2000) + '...[truncated]';
      }
      if (typeof value === 'bigint') {
        return value.toString();
      }
      return value;
    });
    return str.length > maxLen ? str.slice(0, maxLen) + '...' : str;
  } catch {
    return JSON.stringify({ message: 'Error serializing telemetry payload' });
  }
}

function isBenignNoise(message: string, stack?: string): boolean {
  const text = `${message} ${stack || ''}`.toLowerCase().trim();
  if (
    text.includes('/api/telemetry/errors') || // Prevent recursive loop
    text.includes('resizeobserver loop') ||
    text.includes('resizeobserver loop limit exceeded') ||
    text.includes('chrome-extension://') ||
    text.includes('moz-extension://') ||
    text.includes('safari-extension://') ||
    (text === 'script error.' && !stack) ||
    (text === 'script error' && !stack)
  ) {
    return true;
  }
  return false;
}

export class TelemetryClient {
  private dsn: string | null = null;
  private initialized = false;
  private userId: string | null = null;
  private orgId: string | null = null;

  // Breadcrumbs ring buffer
  private breadcrumbs: Breadcrumb[] = [];
  private readonly MAX_BREADCRUMBS = 20;

  // Deduplication & rate limiting
  private recentErrors = new Map<string, number>();
  private errorCountInWindow = 0;
  private windowStartTime = Date.now();
  private readonly MAX_ERRORS_PER_MINUTE = 20;
  private readonly DEDUP_COOLDOWN_MS = 10000; // 10 seconds per unique signature

  constructor() {
    this.dsn = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SENTRY_DSN || null : null;
  }

  public setUserContext(userId: string | null, orgId: string | null): void {
    this.userId = userId;
    this.orgId = orgId;
  }

  public addBreadcrumb(breadcrumb: Omit<Breadcrumb, 'timestamp'>): void {
    const item: Breadcrumb = {
      ...breadcrumb,
      message: sanitizeString(breadcrumb.message),
      timestamp: new Date().toISOString(),
    };
    this.breadcrumbs.push(item);
    if (this.breadcrumbs.length > this.MAX_BREADCRUMBS) {
      this.breadcrumbs.shift();
    }
  }

  public getBreadcrumbs(): Breadcrumb[] {
    return [...this.breadcrumbs];
  }

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // 1. Initialize Sentry if configured and present on window
    if (this.dsn && (window as unknown as { Sentry?: { init: (opts: unknown) => void } }).Sentry) {
      try {
        (window as unknown as { Sentry: { init: (opts: unknown) => void } }).Sentry.init({
          dsn: this.dsn,
          environment: process.env.NODE_ENV || 'production',
          tracesSampleRate: 0.1,
        });
      } catch {
        // Safe ignore
      }
    }

    // 2. Navigation breadcrumb instrumentation
    try {
      this.addBreadcrumb({
        category: 'navigation',
        message: `Initial page load: ${window.location.pathname}`,
      });

      window.addEventListener('popstate', () => {
        this.addBreadcrumb({
          category: 'navigation',
          message: `Navigated (popstate) to: ${window.location.pathname}`,
        });
      });

      const originalPushState = window.history.pushState;
      if (typeof originalPushState === 'function') {
        const self = this;
        window.history.pushState = function (...args) {
          originalPushState.apply(this, args);
          const targetUrl = typeof args[2] === 'string' ? args[2] : (typeof window !== 'undefined' ? window.location.pathname : '');
          self.addBreadcrumb({
            category: 'navigation',
            message: `Navigated to: ${targetUrl}`,
          });
        };
      }

      const originalReplaceState = window.history.replaceState;
      if (typeof originalReplaceState === 'function') {
        const self = this;
        window.history.replaceState = function (...args) {
          originalReplaceState.apply(this, args);
          const targetUrl = typeof args[2] === 'string' ? args[2] : (typeof window !== 'undefined' ? window.location.pathname : '');
          self.addBreadcrumb({
            category: 'navigation',
            message: `Replaced state to: ${targetUrl}`,
          });
        };
      }
    } catch {
      // Safe fallback
    }

    // 3. Global uncaught exception listener
    window.addEventListener('error', (event) => {
      if (!event.error && !event.message) return;
      const errorMsg = event.error?.message || event.message || 'Uncaught runtime error';
      const stack = event.error?.stack;

      if (isBenignNoise(errorMsg, stack)) return;

      this.captureError(event.error || errorMsg, {
        tags: { type: 'uncaught_exception' },
        extra: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
      });
    });

    // 4. Global unhandled promise rejection listener
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const error = reason instanceof Error ? reason : String(reason || 'Unhandled Promise Rejection');
      const errorMsg = reason instanceof Error ? reason.message : String(reason || '');
      const stack = reason instanceof Error ? reason.stack : undefined;

      if (isBenignNoise(errorMsg, stack)) return;

      this.captureError(error, {
        tags: { type: 'unhandled_rejection' },
        extra: {
          reason: typeof reason === 'object' ? reason : undefined,
        },
      });
    });
  }

  public captureError(error: Error | string, context?: ErrorContext): void {
    if (typeof window === 'undefined') return;

    const message = typeof error === 'string' ? error : error.message || 'Unknown error';
    const stack = error instanceof Error ? error.stack : undefined;

    if (isBenignNoise(message, stack)) return;

    // Rate limiting & deduplication
    const now = Date.now();
    if (now - this.windowStartTime > 60000) {
      this.windowStartTime = now;
      this.errorCountInWindow = 0;
    }

    if (this.errorCountInWindow >= this.MAX_ERRORS_PER_MINUTE) {
      return; // Rate limit exceeded
    }

    const fingerprint = `${message}:${(stack || '').slice(0, 100)}`;
    const lastSeen = this.recentErrors.get(fingerprint);
    if (lastSeen && now - lastSeen < this.DEDUP_COOLDOWN_MS) {
      return; // Deduplicated
    }

    this.recentErrors.set(fingerprint, now);
    this.errorCountInWindow++;

    // Prune stale cache entries with bounded size guarantee
    if (this.recentErrors.size > 100) {
      for (const [k, ts] of this.recentErrors.entries()) {
        if (now - ts > this.DEDUP_COOLDOWN_MS * 2) {
          this.recentErrors.delete(k);
        }
      }
      while (this.recentErrors.size > 100) {
        const oldestKey = this.recentErrors.keys().next().value;
        if (oldestKey) this.recentErrors.delete(oldestKey);
        else break;
      }
    }

    // ── Tier 1: Forward to Sentry if available ──────────────────────────────
    const sentry = (window as unknown as {
      Sentry?: {
        captureException: (err: unknown, ctx?: unknown) => void;
        captureMessage: (msg: string, ctx?: unknown) => void;
      };
    }).Sentry;

    if (sentry) {
      try {
        const enrichedCtx = {
          ...context,
          extra: {
            ...context?.extra,
            breadcrumbs: this.getBreadcrumbs(),
          },
        };
        if (typeof error === 'string') {
          sentry.captureMessage(error, { extra: enrichedCtx });
        } else {
          sentry.captureException(error, { extra: enrichedCtx });
        }
      } catch {
        // Safe ignore
      }
    }

    // ── Tier 2: First-Party Telemetry Ingestion Beacon ────────────────────────
    this.dispatchFirstPartyBeacon({
      message: sanitizeString(message),
      stack: stack ? sanitizeString(stack) : undefined,
      componentStack: context?.componentStack ? sanitizeString(context.componentStack) : undefined,
      url: window.location?.href,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      user_id: context?.user_id || this.userId || undefined,
      org_id: context?.org_id || this.orgId || undefined,
      request_id: context?.request_id || undefined,
      tags: context?.tags,
      extra: context?.extra,
      breadcrumbs: this.getBreadcrumbs(),
    });
  }

  private dispatchFirstPartyBeacon(payload: Record<string, unknown>): void {
    try {
      const dataStr = safeJsonStringify(payload);

      // Prefer navigator.sendBeacon for non-blocking reliability on unload
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([dataStr], { type: 'application/json' });
        const sent = navigator.sendBeacon('/api/telemetry/errors', blob);
        if (sent) return;
      }

      // Fallback to fetch with keepalive
      if (typeof fetch === 'function') {
        fetch('/api/telemetry/errors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: dataStr,
          keepalive: true,
        }).catch(() => {
          // Telemetry network drop should never impact application
        });
      }
    } catch {
      // Defensive fallback
    }
  }
}

export const telemetry = new TelemetryClient();

