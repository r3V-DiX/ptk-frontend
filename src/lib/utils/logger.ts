/**
 * src/lib/utils/logger.ts
 *
 * Centralized frontend logger for Pentoolkit.
 * Automatically redacts sensitive fields (tokens, passwords, secrets, credentials, OTPs),
 * sanitizes log messages, guards against circular references, and attaches enriched
 * context (user_id, org_id, request_id) for telemetry.
 */

const SENSITIVE_KEY_SUBSTRINGS = [
  'token',
  'password',
  'secret',
  'apikey',
  'authorization',
  'cookie',
  'session',
  'csrf',
  'pin',
  'otp',
  'credential',
  'privatekey',
];

function isSensitiveKey(key: string): boolean {
  if (typeof key !== 'string') return false;
  const normalized = key.toLowerCase().replace(/[-_]/g, '');
  for (const sub of SENSITIVE_KEY_SUBSTRINGS) {
    if (normalized.includes(sub)) {
      return true;
    }
  }
  return false;
}

const JWT_REGEX = /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g;
const BEARER_REGEX = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const KEY_VALUE_SECRET_REGEX = /(?:password|token|access_token|refresh_token|secret|api[_-]?key|client[_-]?secret|auth|authorization|credential)\s*[:=]\s*["']?([^"'\s,;]+)["']?/gi;
const URL_QUERY_SECRET_REGEX = /([?&](?:token|code|secret|api[_-]?key|client[_-]?secret|session|state|pin|password|access_token|refresh_token)=)([^&#\s]+)/gi;
const CREDIT_CARD_REGEX = /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g;
const PRIVATE_KEY_REGEX = /-----BEGIN[ A-Z0-9_-]*PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]*PRIVATE KEY-----/gi;
const SESSION_ID_REGEX = /\bsess_[a-zA-Z0-9_-]{16,}\b/gi;

export function redactString(val: string): string {
  if (typeof val !== 'string') return val;
  return val
    .replace(PRIVATE_KEY_REGEX, '[PRIVATE_KEY_REDACTED]')
    .replace(BEARER_REGEX, 'Bearer [REDACTED]')
    .replace(JWT_REGEX, '[TOKEN_REDACTED]')
    .replace(SESSION_ID_REGEX, '[SESSION_REDACTED]')
    .replace(URL_QUERY_SECRET_REGEX, '$1[REDACTED]')
    .replace(KEY_VALUE_SECRET_REGEX, (match) => {
      const parts = match.split(/[:=]/);
      return `${parts[0]}=[REDACTED]`;
    })
    .replace(CREDIT_CARD_REGEX, '[CARD_REDACTED]');
}

export function redactSensitive(obj: unknown, seen = new WeakSet()): unknown {
  if (typeof obj === 'string') return redactString(obj);
  if (typeof obj === 'bigint') return obj.toString();
  if (typeof obj === 'symbol') return obj.toString();
  if (!obj || typeof obj !== 'object') return obj;

  if (seen.has(obj)) {
    return '[Circular]';
  }
  seen.add(obj);

  if (obj instanceof Date) {
    return new Date(obj.getTime());
  }

  if (obj instanceof RegExp) {
    return obj.toString();
  }

  if (obj instanceof Set) {
    return Array.from(obj).map((item) => redactSensitive(item, seen));
  }

  if (obj instanceof Map) {
    const mapObj: Record<string, unknown> = {};
    for (const [key, val] of obj.entries()) {
      const keyStr = String(key);
      if (keyStr === '__proto__' || keyStr === 'constructor' || keyStr === 'prototype') continue;
      mapObj[keyStr] = isSensitiveKey(keyStr) ? '[REDACTED]' : redactSensitive(val, seen);
    }
    return mapObj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => redactSensitive(item, seen));
  }

  if (obj instanceof Error) {
    const errObj: Record<string, unknown> = {
      name: obj.name,
      message: redactString(obj.message),
      stack: obj.stack ? redactString(obj.stack) : obj.stack,
    };

    // Support nested Error.cause chaining
    if ('cause' in obj && (obj as Error & { cause?: unknown }).cause !== undefined) {
      errObj.cause = redactSensitive((obj as Error & { cause?: unknown }).cause, seen);
    }

    try {
      for (const [key, val] of Object.entries(obj)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        try {
          if (isSensitiveKey(key)) {
            errObj[key] = '[REDACTED]';
          } else if (typeof val === 'string') {
            errObj[key] = redactString(val);
          } else if (typeof val === 'object' && val !== null) {
            errObj[key] = redactSensitive(val, seen);
          } else {
            errObj[key] = val;
          }
        } catch {
          errObj[key] = '[Unreadable]';
        }
      }
    } catch {
      // Safe fallback if Object.entries throws
    }
    return errObj;
  }

  const redacted: Record<string, unknown> = {};
  try {
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      try {
        if (isSensitiveKey(key)) {
          redacted[key] = '[REDACTED]';
        } else if (typeof val === 'string') {
          redacted[key] = redactString(val);
        } else if (typeof val === 'object' && val !== null) {
          redacted[key] = redactSensitive(val, seen);
        } else {
          redacted[key] = val;
        }
      } catch {
        redacted[key] = '[Unreadable]';
      }
    }
  } catch {
    // Safe fallback if Object.entries throws
  }
  return redacted;
}

import { telemetry } from '../telemetry/sentry';
import { sessionStore } from '../store/sessionStore';

const isDev = process.env.NODE_ENV !== 'production';
const isBrowser = typeof window !== 'undefined';

// Client console flood limiter for rapid recurring errors (e.g. render loops)
const consoleLogThrottle = new Map<string, { count: number; lastTime: number }>();

function isConsoleThrottled(key: string, maxPerSecond = 10): boolean {
  if (!isBrowser) return false;
  const now = Date.now();
  const entry = consoleLogThrottle.get(key);
  if (!entry || now - entry.lastTime > 1000) {
    consoleLogThrottle.set(key, { count: 1, lastTime: now });
    if (consoleLogThrottle.size > 50) {
      const oldest = consoleLogThrottle.keys().next().value;
      if (oldest) consoleLogThrottle.delete(oldest);
    }
    return false;
  }
  entry.count++;
  return entry.count > maxPerSecond;
}

export const logger = {
  debug(message: string, ...args: unknown[]) {
    const cleanMsg = redactString(message);
    if (isDev) {
      if (isBrowser) {
        console.debug(`%c[DEBUG] ${cleanMsg}`, 'color: #94a3b8;', ...args.map((a) => redactSensitive(a)));
      } else {
        console.debug(`[DEBUG] ${cleanMsg}`, ...args.map((a) => redactSensitive(a)));
      }
    }
  },
  info(message: string, ...args: unknown[]) {
    const cleanMsg = redactString(message);
    if (isDev) {
      if (isBrowser) {
        console.info(`%c[INFO] ${cleanMsg}`, 'color: #38bdf8;', ...args.map((a) => redactSensitive(a)));
      } else {
        console.info(`[INFO] ${cleanMsg}`, ...args.map((a) => redactSensitive(a)));
      }
    }
  },
  warn(message: string, ...args: unknown[]) {
    const cleanMsg = redactString(message);
    if (isConsoleThrottled(`warn:${cleanMsg}`)) return;
    if (isBrowser) {
      console.warn(`%c[WARN] ${cleanMsg}`, 'color: #f59e0b; font-weight: bold;', ...args.map((a) => redactSensitive(a)));
    } else {
      console.warn(`[WARN] ${cleanMsg}`, ...args.map((a) => redactSensitive(a)));
    }
  },
  error(message: string, ...args: unknown[]) {
    const cleanMsg = redactString(message);
    const throttled = isConsoleThrottled(`error:${cleanMsg}`);
    if (!throttled) {
      if (isBrowser) {
        console.error(`%c[ERROR] ${cleanMsg}`, 'color: #ef4444; font-weight: bold;', ...args.map((a) => redactSensitive(a)));
      } else {
        console.error(`[ERROR] ${cleanMsg}`, ...args.map((a) => redactSensitive(a)));
      }
    }
    try {
      const firstErr = args.find((a) => a instanceof Error) as Error | undefined;
      const userId = typeof window !== 'undefined' ? sessionStore.getIdentityId() || undefined : undefined;
      const orgId = typeof window !== 'undefined' ? sessionStore.getActiveOrgId() || undefined : undefined;

      // Extract request_id, componentStack, and digest from args or error if present
      let requestId: string | undefined;
      let componentStack: string | undefined;
      let digest: string | undefined;

      for (const arg of args) {
        if (arg && typeof arg === 'object') {
          const rec = arg as Record<string, unknown>;
          if (typeof rec.request_id === 'string') requestId = rec.request_id;
          else if (typeof rec.requestId === 'string') requestId = rec.requestId;
          else if (typeof rec['x-request-id'] === 'string') requestId = rec['x-request-id'] as string;

          if (typeof rec.componentStack === 'string') componentStack = rec.componentStack;
          if (typeof rec.digest === 'string') digest = rec.digest;
        }
      }
      if (firstErr) {
        const errRec = firstErr as unknown as Record<string, unknown>;
        if (!requestId && typeof errRec.request_id === 'string') requestId = errRec.request_id as string;
        if (!digest && typeof errRec.digest === 'string') digest = errRec.digest as string;
      }

      telemetry.captureError(firstErr || cleanMsg, {
        user_id: userId,
        org_id: orgId,
        request_id: requestId,
        componentStack,
        tags: {
          source: 'logger',
          ...(digest ? { digest } : {}),
        },
        extra: { args: args.map((a) => redactSensitive(a)) },
      });
    } catch {
      // Telemetry capture failure should never break runtime execution
    }
  },
};

