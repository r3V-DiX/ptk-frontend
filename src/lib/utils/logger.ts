/**
 * src/lib/utils/logger.ts
 *
 * Centralized frontend logger for Pentoolkit.
 * Automatically redacts sensitive fields (tokens, passwords, secrets, OTPs)
 * and formats development logs cleanly.
 */

const SENSITIVE_KEYS = new Set([
  'token',
  'access_token',
  'refresh_token',
  'bearer_token',
  'session_id',
  'api_key',
  'apikey',
  'x-api-key',
  'client_secret',
  'id_token',
  'password',
  'otp',
  'secret',
  'authorization',
  'cookie',
  'csrf_token',
  'csrf',
  'pin',
]);

const JWT_REGEX = /\beyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*\b/g;
const BEARER_REGEX = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;

function redactString(val: string): string {
  return val
    .replace(BEARER_REGEX, 'Bearer [REDACTED]')
    .replace(JWT_REGEX, '[TOKEN_REDACTED]');
}

function redactSensitive(obj: unknown): unknown {
  if (typeof obj === 'string') return redactString(obj);
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redactSensitive);

  if (obj instanceof Error) {
    const errObj: Record<string, unknown> = {
      name: obj.name,
      message: redactString(obj.message),
      stack: obj.stack ? redactString(obj.stack) : obj.stack,
    };
    for (const [key, val] of Object.entries(obj)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        errObj[key] = '[REDACTED]';
      } else if (typeof val === 'string') {
        errObj[key] = redactString(val);
      } else if (typeof val === 'object' && val !== null) {
        errObj[key] = redactSensitive(val);
      } else {
        errObj[key] = val;
      }
    }
    return errObj;
  }

  const redacted: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      redacted[key] = '[REDACTED]';
    } else if (typeof val === 'string') {
      redacted[key] = redactString(val);
    } else if (typeof val === 'object' && val !== null) {
      redacted[key] = redactSensitive(val);
    } else {
      redacted[key] = val;
    }
  }
  return redacted;
}

import { telemetry } from '../telemetry/sentry';
import { sessionStore } from '../store/sessionStore';

const isDev = process.env.NODE_ENV !== 'production';

export const logger = {
  debug(message: string, ...args: unknown[]) {
    if (isDev) {
      console.debug(`%c[DEBUG] ${message}`, 'color: #94a3b8;', ...args.map(redactSensitive));
    }
  },
  info(message: string, ...args: unknown[]) {
    if (isDev) {
      console.info(`%c[INFO] ${message}`, 'color: #38bdf8;', ...args.map(redactSensitive));
    }
  },
  warn(message: string, ...args: unknown[]) {
    console.warn(`%c[WARN] ${message}`, 'color: #f59e0b; font-weight: bold;', ...args.map(redactSensitive));
  },
  error(message: string, ...args: unknown[]) {
    console.error(`%c[ERROR] ${message}`, 'color: #ef4444; font-weight: bold;', ...args.map(redactSensitive));
    try {
      const firstErr = args.find((a) => a instanceof Error) as Error | undefined;
      const userId = typeof window !== 'undefined' ? sessionStore.getIdentityId() || undefined : undefined;
      const orgId = typeof window !== 'undefined' ? sessionStore.getActiveOrgId() || undefined : undefined;

      telemetry.captureError(firstErr || message, {
        user_id: userId,
        org_id: orgId,
        extra: { args: args.map(redactSensitive) },
      });
    } catch {
      // Telemetry capture failure should never break runtime execution
    }
  },
};
