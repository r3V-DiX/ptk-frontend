/**
 * src/features/auth/utils/idempotency.ts
 *
 * Idempotency-Key generation for Auth V2 mutation endpoints.
 *
 * The V2 backend requires an `Idempotency-Key` header on one-shot mutations
 * (login/complete, register/complete, recovery/complete) so a retry — e.g. a
 * dropped response that is re-sent by the client — cannot create a second
 * session or consume a verification twice. The backend stores the key + first
 * response and replays that response for the same key (see
 * app/api/v2/auth/deps.py get_idempotency_key and the v2_idempotency table).
 *
 * Frontend contract: every call site generates one fresh key per user intent
 * and reuses that same key for any retry of that intent. We therefore generate
 * here rather than inside the axios interceptor (which would mint a new key per
 * HTTP attempt and defeat idempotency).
 */

/**
 * Create a fresh idempotency key. Prefers crypto.randomUUID (secure, unique);
 * falls back to a timestamp+random composite in environments where the Web
 * Crypto API is unavailable (older browsers / some SSR runtimes).
 */
export function createIdempotencyKey(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to the composite key
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}
