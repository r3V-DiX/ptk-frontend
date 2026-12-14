// Path: src/app/admin/users/_components/activity-format.ts
// Shared date & activity formatters for Admin Users table and User Detail header.

export const RELATIVE_ACTIVITY_CUTOFF_DAYS = 7;

/**
 * Formats an ISO timestamp as a consistent absolute calendar date (e.g., "Dec 14, 2026").
 * Never relative; returns "—" when missing or invalid.
 */
export function formatAbsoluteDate(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export interface ActivitySummary {
  /** Primary display value: exact date + time (e.g., "Dec 14, 2026, 3:42 PM"), or "Never". */
  label: string;
  /** Optional muted relative hint ("Today", "Yesterday", "N days ago" <= 7d), or null. */
  relativeHint: string | null;
  /** Full locale date+time string for hover tooltip, or null when never logged in. */
  full: string | null;
  /** True when the user has no recorded login timestamp. */
  isNever: boolean;
}

/**
 * Formats a user's last recorded login timestamp with exact date + time as the
 * primary visible value, plus an optional relative hint for recent logins (<= 7d).
 * Never falls back to account creation date.
 */
export function formatLastActive(
  isoString?: string | null,
  nowMs: number = Date.now(),
): ActivitySummary {
  if (!isoString) {
    return { label: 'Never', relativeHint: null, full: null, isNever: true };
  }
  const d = new Date(isoString);
  if (isNaN(d.getTime())) {
    return { label: 'Never', relativeHint: null, full: null, isNever: true };
  }

  const label = d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const startOfDay = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const days = Math.round((startOfDay(new Date(nowMs)) - startOfDay(d)) / 86_400_000);

  let relativeHint: string | null = null;
  if (days <= 0) {
    relativeHint = 'Today';
  } else if (days === 1) {
    relativeHint = 'Yesterday';
  } else if (days <= RELATIVE_ACTIVITY_CUTOFF_DAYS) {
    relativeHint = `${days} days ago`;
  }

  return { label, relativeHint, full: d.toLocaleString(), isNever: false };
}
