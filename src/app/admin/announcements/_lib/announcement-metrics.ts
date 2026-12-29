import type {
  AnnouncementSeverity,
  PlatformAnnouncement,
} from '@/features/platform-admin/types';

export interface SparklinePoint {
  label: string;
  value: number;
}

export interface AnnouncementSparklines {
  broadcasts: number[];
  emailsSent: number[];
  inAppSent: number[];
  broadcastDaily: number[];
  emailDaily: number[];
  inAppDaily: number[];
  recentBroadcastCount: number;
  windowDays: number;
}

export interface BroadcastStatusStyle {
  label: string;
  bgVar: string;
  borderVar: string;
  textVar: string;
  dotVar: string;
  symbol: string;
}

export interface SeverityVisualStyle {
  label: string;
  priorityName: string;
  bgVar: string;
  textVar: string;
  accentVar: string;
}

/**
 * Builds real daily cumulative sparkline series from loaded announcement records.
 * Never fabricates trend percentages or synthetic points.
 */
export function buildAnnouncementSparklines(
  announcements: Pick<
    PlatformAnnouncement,
    'created_at' | 'emails_sent_count' | 'inapp_sent_count'
  >[],
  windowDays = 7,
  now: Date = new Date()
): AnnouncementSparklines {
  const safeDays = Math.max(2, Math.min(30, Math.floor(windowDays)));
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const startUtc = todayUtc - (safeDays - 1) * 86_400_000;

  const broadcastBuckets = Array<number>(safeDays).fill(0);
  const emailBuckets = Array<number>(safeDays).fill(0);
  const inAppBuckets = Array<number>(safeDays).fill(0);

  let recentBroadcastCount = 0;

  for (const item of announcements) {
    const parsed = Date.parse(item.created_at);
    if (!Number.isFinite(parsed)) continue;

    const itemDayUtc = Date.UTC(
      new Date(parsed).getUTCFullYear(),
      new Date(parsed).getUTCMonth(),
      new Date(parsed).getUTCDate()
    );
    const dayIndex = Math.floor((itemDayUtc - startUtc) / 86_400_000);

    if (dayIndex >= 0 && dayIndex < safeDays) {
      broadcastBuckets[dayIndex] += 1;
      emailBuckets[dayIndex] += Math.max(0, item.emails_sent_count || 0);
      inAppBuckets[dayIndex] += Math.max(0, item.inapp_sent_count || 0);
      recentBroadcastCount += 1;
    }
  }

  return {
    broadcasts: toCumulative(broadcastBuckets),
    emailsSent: toCumulative(emailBuckets),
    inAppSent: toCumulative(inAppBuckets),
    broadcastDaily: broadcastBuckets,
    emailDaily: emailBuckets,
    inAppDaily: inAppBuckets,
    recentBroadcastCount,
    windowDays: safeDays,
  };
}

function toCumulative(values: number[]): number[] {
  let running = 0;
  return values.map((v) => {
    running += v;
    return running;
  });
}

/**
 * Computes normalized smooth SVG cubic-Bezier line & area paths for a sparkline.
 * Returns null if fewer than 2 points exist or all points are zero.
 */
export function buildSparklineSvgPaths(
  series: number[],
  width = 88,
  height = 28,
  padding = 3
): { linePath: string; areaPath: string } | null {
  if (series.length < 2) return null;
  const maxVal = Math.max(...series);
  if (maxVal <= 0) return null;

  const minVal = Math.min(...series);
  const range = Math.max(1, maxVal - minVal);
  const usableW = Math.max(1, width - padding * 2);
  const usableH = Math.max(1, height - padding * 2);

  const coords = series.map((val, idx) => {
    const x = padding + (idx / (series.length - 1)) * usableW;
    const y = padding + (1 - (val - minVal) / range) * usableH;
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  });

  // Build smooth horizontal-tangent cubic Bezier curve between points
  const segments: string[] = [`M ${coords[0].x} ${coords[0].y}`];
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cpX = Number(((prev.x + curr.x) / 2).toFixed(2));
    segments.push(`C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`);
  }
  const linePath = segments.join(' ');

  const baselineY = (height - padding).toFixed(2);
  const firstX = coords[0].x.toFixed(2);
  const lastX = coords[coords.length - 1].x.toFixed(2);
  const areaPath = `${linePath} L ${lastX} ${baselineY} L ${firstX} ${baselineY} Z`;

  return { linePath, areaPath };
}

/**
 * Formats large metric counts compactly for tight KPI tiles (e.g. 12842 -> 12.8K).
 */
export function formatCompactMetric(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  if (safe >= 1_000_000) {
    const m = safe / 1_000_000;
    return `${m >= 10 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (safe >= 10_000) {
    const k = safe / 1_000;
    return `${k >= 100 ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  return safe.toLocaleString();
}

/**
 * Returns WCAG-AA CSS-variable styling and non-color symbol for a broadcast status.
 */
export function getBroadcastStatusStyle(status: string): BroadcastStatusStyle {
  const normalized = (status || '').toUpperCase();
  switch (normalized) {
    case 'SENT':
    case 'COMPLETED':
      return {
        label: normalized === 'COMPLETED' ? 'SENT' : normalized,
        bgVar: 'var(--ann-status-sent-bg)',
        borderVar: 'var(--ann-status-sent-border)',
        textVar: 'var(--ann-status-sent-text)',
        dotVar: 'var(--status-success)',
        symbol: '✓',
      };
    case 'SENDING':
    case 'QUEUED':
    case 'IN_PROGRESS':
      return {
        label: normalized === 'IN_PROGRESS' ? 'SENDING' : normalized,
        bgVar: 'var(--ann-status-sending-bg)',
        borderVar: 'var(--ann-status-sending-border)',
        textVar: 'var(--ann-status-sending-text)',
        dotVar: 'var(--status-info)',
        symbol: '●',
      };
    case 'PARTIALLY_SENT':
    case 'PARTIAL':
      return {
        label: 'PARTIALLY_SENT',
        bgVar: 'var(--ann-status-partial-bg)',
        borderVar: 'var(--ann-status-partial-border)',
        textVar: 'var(--ann-status-partial-text)',
        dotVar: 'var(--status-warning)',
        symbol: '!',
      };
    case 'FAILED':
    case 'ERROR':
      return {
        label: 'FAILED',
        bgVar: 'var(--ann-status-failed-bg)',
        borderVar: 'var(--ann-status-failed-border)',
        textVar: 'var(--ann-status-failed-text)',
        dotVar: 'var(--status-error)',
        symbol: '×',
      };
    default:
      return {
        label: normalized || 'UNKNOWN',
        bgVar: 'var(--ann-status-neutral-bg)',
        borderVar: 'var(--ann-status-neutral-border)',
        textVar: 'var(--ann-status-neutral-text)',
        dotVar: 'var(--status-neutral)',
        symbol: '○',
      };
  }
}

/**
 * Returns CSS-variable styling for announcement severity levels without raw hex.
 */
export function getAnnouncementSeverityStyle(
  severity: AnnouncementSeverity | string
): SeverityVisualStyle {
  switch (severity) {
    case 'maintenance':
      return {
        label: 'MAINTENANCE NOTICE',
        priorityName: 'Maintenance Priority',
        bgVar: 'var(--ann-sev-maint-bg)',
        textVar: 'var(--ann-sev-maint-text)',
        accentVar: 'var(--sev-medium)',
      };
    case 'security':
      return {
        label: 'SECURITY ADVISORY',
        priorityName: 'Security Priority',
        bgVar: 'var(--ann-sev-sec-bg)',
        textVar: 'var(--ann-sev-sec-text)',
        accentVar: 'var(--sev-critical)',
      };
    case 'update':
      return {
        label: 'PLATFORM UPDATE',
        priorityName: 'Update Priority',
        bgVar: 'var(--ann-sev-update-bg)',
        textVar: 'var(--ann-sev-update-text)',
        accentVar: 'var(--ann-icon-inapp-text)',
      };
    case 'info':
    default:
      return {
        label: 'PLATFORM ANNOUNCEMENT',
        priorityName: 'Info Priority',
        bgVar: 'var(--ann-sev-info-bg)',
        textVar: 'var(--ann-sev-info-text)',
        accentVar: 'var(--accent-primary)',
      };
  }
}
