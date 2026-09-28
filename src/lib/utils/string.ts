// Path: src/lib/utils/string.ts

/**
 * Format and sanitize an organization name for display.
 * 
 * Handles URL percent-encoded characters (e.g. "QuantumEdge%20Labs" -> "QuantumEdge Labs",
 * "Acme%26Sons" -> "Acme&Sons") while gracefully handling malformed URI sequences
 * (such as "100% Guaranteed") without crashing.
 */
export function formatOrgName(name: string | null | undefined): string {
  if (!name) return '';
  const trimmed = name.trim();
  if (!trimmed) return '';

  // If there are no percent signs or pluses, return trimmed directly
  if (!trimmed.includes('%') && !trimmed.includes('+')) {
    return trimmed;
  }

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    // Fallback if malformed URI component (e.g. single % or invalid hex sequence)
    decoded = trimmed.replace(/%20/g, ' ');
  }

  // Normalize any leftover '+' or double spaces
  return decoded.replace(/\+/g, ' ').replace(/\s+/g, ' ').trim();
}
