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
  'password',
  'otp',
  'secret',
  'authorization',
  'cookie',
]);

function redactSensitive(obj: unknown): unknown {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redactSensitive);

  if (obj instanceof Error) {
    const errObj: Record<string, unknown> = {
      name: obj.name,
      message: obj.message,
      stack: obj.stack,
    };
    for (const [key, val] of Object.entries(obj)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        errObj[key] = '[REDACTED]';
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
    } else if (typeof val === 'object' && val !== null) {
      redacted[key] = redactSensitive(val);
    } else {
      redacted[key] = val;
    }
  }
  return redacted;
}

import { telemetry } from '../telemetry/sentry';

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
      telemetry.captureError(firstErr || message, {
        extra: { args: args.map(redactSensitive) },
      });
    } catch {
      // Telemetry capture failure should never break runtime execution
    }
  },
};
