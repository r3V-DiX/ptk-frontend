// src/lib/config/features.ts
// Single source of truth for runtime and environment-based feature flags.

/**
 * Evaluates whether the Autonomous AI PenTest engine & modal are enabled.
 * 
 * Rules:
 * 1. If NEXT_PUBLIC_ENABLE_AI_PENTEST is explicitly set ('true' | 'false'), honor it strictly.
 * 2. In local development ('localhost', '127.0.0.1') or on staging ('*.staging.pentoolkit.com'),
 *    enable automatically so engineering and QA can test and iterate.
 * 3. In production ('pentoolkit.com'), safely default to false (Coming Soon mode).
 */
export function isAiPentestEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_AI_PENTEST !== undefined) {
    return process.env.NEXT_PUBLIC_ENABLE_AI_PENTEST === 'true';
  }

  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host.includes('staging') || host.includes('dev.')) {
      return true;
    }
  }

  return false;
}
