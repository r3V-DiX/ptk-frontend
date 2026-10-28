// Path: src/components/scheduled-scans/components/cron-utils.ts
// Utility for parsing cron expressions, computing upcoming occurrences, and formatting previews.

export interface CronOccurrence {
  date: Date;
  formatted: string;
  relative: string;
}

// ── Timezone list with friendly names & offsets ─────────────────────────────
export interface TimezoneOption {
  value: string;
  label: string;
  offset: string;
  region: string;
}

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  // UTC
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)', offset: 'UTC+0', region: 'Global' },

  // Asia / Pacific
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST - Asia/Kolkata)', offset: 'UTC+5:30', region: 'Asia & Pacific' },
  { value: 'Asia/Calcutta', label: 'India Standard Time (Asia/Calcutta)', offset: 'UTC+5:30', region: 'Asia & Pacific' },
  { value: 'Asia/Dubai', label: 'Gulf Standard Time (GST - Dubai)', offset: 'UTC+4', region: 'Asia & Pacific' },
  { value: 'Asia/Singapore', label: 'Singapore Standard Time (SGT - Singapore)', offset: 'UTC+8', region: 'Asia & Pacific' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST - Tokyo)', offset: 'UTC+9', region: 'Asia & Pacific' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong Time (HKT - Hong Kong)', offset: 'UTC+8', region: 'Asia & Pacific' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST - Shanghai)', offset: 'UTC+8', region: 'Asia & Pacific' },
  { value: 'Asia/Seoul', label: 'Korea Standard Time (KST - Seoul)', offset: 'UTC+9', region: 'Asia & Pacific' },
  { value: 'Asia/Bangkok', label: 'Indochina Time (ICT - Bangkok)', offset: 'UTC+7', region: 'Asia & Pacific' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AEST/AEDT - Sydney)', offset: 'UTC+10/+11', region: 'Asia & Pacific' },
  { value: 'Australia/Melbourne', label: 'Australian Eastern Time (Melbourne)', offset: 'UTC+10/+11', region: 'Asia & Pacific' },
  { value: 'Pacific/Auckland', label: 'New Zealand Time (NZST/NZDT - Auckland)', offset: 'UTC+12/+13', region: 'Asia & Pacific' },

  // Europe
  { value: 'Europe/London', label: 'UK Time (GMT/BST - London)', offset: 'UTC+0/+1', region: 'Europe' },
  { value: 'Europe/Paris', label: 'Central European Time (CET/CEST - Paris)', offset: 'UTC+1/+2', region: 'Europe' },
  { value: 'Europe/Berlin', label: 'Central European Time (Berlin)', offset: 'UTC+1/+2', region: 'Europe' },
  { value: 'Europe/Amsterdam', label: 'Central European Time (Amsterdam)', offset: 'UTC+1/+2', region: 'Europe' },
  { value: 'Europe/Frankfurt', label: 'Central European Time (Frankfurt)', offset: 'UTC+1/+2', region: 'Europe' },
  { value: 'Europe/Madrid', label: 'Central European Time (Madrid)', offset: 'UTC+1/+2', region: 'Europe' },
  { value: 'Europe/Rome', label: 'Central European Time (Rome)', offset: 'UTC+1/+2', region: 'Europe' },
  { value: 'Europe/Zurich', label: 'Central European Time (Zurich)', offset: 'UTC+1/+2', region: 'Europe' },

  // Americas
  { value: 'America/New_York', label: 'Eastern Time (ET - New York)', offset: 'UTC-5/-4', region: 'Americas' },
  { value: 'America/Chicago', label: 'Central Time (CT - Chicago)', offset: 'UTC-6/-5', region: 'Americas' },
  { value: 'America/Denver', label: 'Mountain Time (MT - Denver)', offset: 'UTC-7/-6', region: 'Americas' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT - Los Angeles)', offset: 'UTC-8/-7', region: 'Americas' },
  { value: 'America/Toronto', label: 'Eastern Time (Toronto)', offset: 'UTC-5/-4', region: 'Americas' },
  { value: 'America/Vancouver', label: 'Pacific Time (Vancouver)', offset: 'UTC-8/-7', region: 'Americas' },
  { value: 'America/Sao_Paulo', label: 'Brasilia Time (BRT - Sao Paulo)', offset: 'UTC-3', region: 'Americas' },
  { value: 'America/Buenos_Aires', label: 'Argentina Time (ART - Buenos Aires)', offset: 'UTC-3', region: 'Americas' },
];

export function getSystemTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

// ── Cron Matchers ────────────────────────────────────────────────────────────

function matchField(val: number, field: string): boolean {
  if (field === '*') return true;
  if (field.startsWith('*/')) {
    const step = parseInt(field.slice(2), 10);
    return !isNaN(step) && step > 0 && val % step === 0;
  }
  const parts = field.split(',');
  for (const p of parts) {
    if (p.includes('-')) {
      const [start, end] = p.split('-').map((n) => parseInt(n, 10));
      if (!isNaN(start) && !isNaN(end) && val >= start && val <= end) return true;
    } else {
      const num = parseInt(p, 10);
      if (!isNaN(num) && num === val) return true;
    }
  }
  return false;
}

function matchDow(dow: number, field: string): boolean {
  if (field === '*') return true;
  const parts = field.split(',');
  for (const p of parts) {
    if (p.includes('-')) {
      const [start, end] = p.split('-').map((n) => parseInt(n, 10) % 7);
      if (!isNaN(start) && !isNaN(end)) {
        if (start <= end) {
          if (dow >= start && dow <= end) return true;
        } else {
          // Wrapped range, e.g. 5-1 (Fri to Mon)
          if (dow >= start || dow <= end) return true;
        }
      }
    } else {
      const num = parseInt(p, 10) % 7;
      if (!isNaN(num) && num === dow) return true;
    }
  }
  return false;
}

// ── Calculate Next Occurrences ───────────────────────────────────────────────

const DOW_LOOKUP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getNextCronOccurrences(
  cronExpr: string,
  timezone: string = 'UTC',
  count: number = 3
): CronOccurrence[] {
  const trimmed = cronExpr.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length !== 5) return [];

  const [minPart, hourPart, domPart, monthPart, dowPart] = parts;

  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      weekday: 'short',
      hour12: false,
    });
  } catch {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      weekday: 'short',
      hour12: false,
    });
  }

  const results: CronOccurrence[] = [];
  const now = new Date();

  // Align to start of next minute
  let t = Math.floor((now.getTime() + 60000) / 60000) * 60000;

  const isSpecificMin = /^\d+$/.test(minPart);
  const specificMin = isSpecificMin ? parseInt(minPart, 10) : 0;

  const MAX_STEPS = 60000;
  let steps = 0;

  while (results.length < count && steps < MAX_STEPS) {
    steps++;
    const d = new Date(t);
    const pList = fmt.formatToParts(d);
    const m: Record<string, string> = {};
    for (const p of pList) m[p.type] = p.value;

    const mo = parseInt(m.month, 10);
    const dom = parseInt(m.day, 10);
    let hr = parseInt(m.hour, 10);
    if (hr === 24) hr = 0;
    const min = parseInt(m.minute, 10);
    const dow = DOW_LOOKUP[m.weekday] ?? 0;

    const matchMo = matchField(mo, monthPart);
    const matchDom = matchField(dom, domPart);
    const matchDw = matchDow(dow, dowPart);

    // Standard cron logic: if both DOM and DOW are specified (not '*'), it matches if EITHER matches.
    const dayMatch =
      domPart !== '*' && dowPart !== '*'
        ? matchDom || matchDw
        : domPart !== '*'
        ? matchDom
        : matchDw;

    const matchHr = matchField(hr, hourPart);
    const matchMn = matchField(min, minPart);

    if (matchMo && dayMatch && matchHr && matchMn) {
      results.push({
        date: d,
        formatted: formatOccurrence(d, timezone),
        relative: formatRelativeTime(d, now),
      });
      t += 60000;
      continue;
    }

    // Smart stepping for fast lookups
    if (!matchMo || !dayMatch || !matchHr) {
      if (isSpecificMin && min !== specificMin) {
        const diff = (specificMin - min + 60) % 60;
        t += (diff === 0 ? 60 : diff) * 60000;
      } else {
        t += 3600000; // 1 hour step
      }
    } else {
      t += 60000; // 1 min step
    }
  }

  return results;
}

// ── Formatting Helpers ───────────────────────────────────────────────────────

export function formatRelativeTime(target: Date, from: Date = new Date()): string {
  const diffMs = target.getTime() - from.getTime();
  if (diffMs <= 0) return 'Just now';

  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 1) return `in ${diffDays} days`;
  if (diffDays === 1) {
    const remHours = diffHours % 24;
    return remHours > 0 ? `Tomorrow (in ${diffHours}h)` : 'Tomorrow';
  }
  if (diffHours >= 1) {
    const remMin = diffMin % 60;
    return remMin > 0 ? `in ${diffHours}h ${remMin}m` : `in ${diffHours} hour${diffHours > 1 ? 's' : ''}`;
  }
  if (diffMin >= 1) return `in ${diffMin} minute${diffMin > 1 ? 's' : ''}`;
  return 'in less than a minute';
}

export function formatOccurrence(date: Date, timezone?: string): string {
  try {
    const tz = timezone || getSystemTimezone();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return formatter.format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function formatTimeInTz(timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return formatter.format(new Date());
  } catch {
    return '';
  }
}
