/**
 * Shared time utilities — single source of truth.
 * Import from here. Never define timeAgo / relativeTime locally.
 */

export function timeAgo(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (isNaN(diff)) return '—';
    const mins = Math.floor(diff / 60_000);
    if (mins < 1)  return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(months / 12)}y ago`;
}

/** Alias kept for callers that used the name relativeTime. */
export const relativeTime = timeAgo;

/** Compact age label for table rows: "today", "1d", "14d", "3mo", "2y". No "ago" suffix. */
export function ageLabelCompact(dateStr: string | null | undefined): string {
    if (!dateStr) return '';
    const ms   = Date.now() - new Date(dateStr).getTime();
    if (isNaN(ms)) return '';
    const days = Math.floor(ms / 86_400_000);
    if (days === 0)  return 'today';
    if (days === 1)  return '1d';
    if (days < 30)   return `${days}d`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo`;
    return `${Math.floor(months / 12)}y`;
}

/** Verbose age label: "Today", "1 day ago", "3 days ago", "2mo ago", "1y ago" */
export function ageLabelVerbose(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
    if (isNaN(days)) return '—';
    if (days === 0) return 'Today';
    if (days === 1) return '1 day ago';
    if (days < 30)  return `${days} days ago`;
    const mo = Math.floor(days / 30);
    return mo < 12 ? `${mo}mo ago` : `${Math.floor(mo / 12)}y ago`;
}

export function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

/** "Oct 28, 2026, 12:40 PM GMT+5:30" in the viewer's locale and timezone. `null` for missing or invalid input. */
export function formatDateTimeZone(dateStr: string | null | undefined): string | null {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat(undefined, {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
    }).format(d);
}
