// src/features/assets/lib/query-adapter.ts
// Query Adapter — normalizes paginated API responses to flat array for UI
// Single responsibility: transform API shape → UI shape

import { ptkClient } from '@/lib/api/client';
import type { ApiTarget, RawScan } from '@/app/dashboard/targets/shared';
import type {
  Asset,
  FindingSummary,
  NormalizedAssetsResult,
} from '../types';
import { calcRiskScore, riskMeta, toFindingSummary } from '../shared/utils';

/**
 * Convert API target stats to FindingSummary
 */
function statsToFindings(stats: ApiTarget['stats']): FindingSummary {
  if (!stats) {
    return { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 };
  }
  return toFindingSummary({
    critical: stats.by_severity?.critical ?? stats.open_by_severity?.critical ?? 0,
    high: stats.by_severity?.high ?? stats.open_by_severity?.high ?? 0,
    medium: stats.by_severity?.medium ?? stats.open_by_severity?.medium ?? 0,
    low: stats.by_severity?.low ?? stats.open_by_severity?.low ?? 0,
    info: stats.by_severity?.info ?? stats.open_by_severity?.info ?? 0,
    total: stats.total_findings ?? 0,
  });
}

/**
 * Get tools used from scans for a specific host
 */
function extractToolsFromScans(scans: RawScan[], host: string): string[] {
  const allTools = new Set<string>();
  scans
    .filter(s =>
      s.target.toLowerCase().trim() === host.toLowerCase().trim() &&
      s.status === 'completed'
    )
    .forEach(s => {
      (s.tools ?? s.tools_used ?? []).forEach(t => allTools.add(t));
    });
  return Array.from(allTools).sort();
}

/**
 * Get last scan info from scans for a specific host
 */
function getLastScanInfo(scans: RawScan[], host: string): {
  lastScanId: string | null;
  lastScannedAt: string | null;
  lastScanStatus: string | null;
} {
  const hostScans = scans
    .filter(s =>
      s.target.toLowerCase().trim() === host.toLowerCase().trim() &&
      s.status === 'completed'
    )
    .sort((a, b) =>
      new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
    );

  const lastScan = hostScans[0];
  return {
    lastScanId: lastScan?.scan_id ?? lastScan?.id ?? null,
    lastScannedAt: lastScan?.started_at ?? null,
    lastScanStatus: lastScan?.status ?? null,
  };
}

/**
 * Transform single ApiTarget → Asset (UI model)
 */
export function apiTargetToAsset(
  target: ApiTarget,
  scans: RawScan[] = []
): Asset {
  const findings = statsToFindings(target.stats);
  const score = target.stats?.score ?? calcRiskScore(findings);
  const { label: riskLabel, color: riskColor } = riskMeta(score);
  const tools = extractToolsFromScans(scans, target.host);
  const { lastScanId, lastScannedAt, lastScanStatus } = getLastScanInfo(scans, target.host);

  return {
    id: target.id,
    host: target.host,
    name: target.name,
    type: target.type,
    tags: target.tags ?? [],
    isGroup: target.is_group,
    parentId: target.parent_id,
    riskScore: score,
    riskLabel,
    riskColor,
    findings,
    scanCount: target.stats?.total_scans ?? 0,
    lastScannedAt: target.last_scanned_at ?? lastScannedAt,
    lastScanStatus: target.stats?.last_scan_status ?? lastScanStatus,
    lastScanId,
    tools,
    childCount: target.stats?.child_count,
    childrenAtRisk: target.stats?.children_at_risk?.map(c => ({
      id: c.id,
      host: c.host,
      score: c.score,
      openCritical: c.open_critical,
      openHigh: c.open_high,
    })),
    fromApi: true,
  };
}

/**
 * Transform flat array of ApiTarget → Asset[]
 * Used when API returns flat array (current implementation)
 */
export function apiTargetsToAssets(
  targets: ApiTarget[],
  scans: RawScan[] = []
): Asset[] {
  return targets.map(t => apiTargetToAsset(t, scans));
}

/**
 * Normalize paginated API response to flat array for UI
 * This is the core adapter — UI never cares about pagination shape
 */
export async function fetchNormalizedAssets(
  params: Record<string, string | number | boolean> = {}
): Promise<NormalizedAssetsResult> {
  const response = await ptkClient.get('/api/v1/targets', {
    params: {
      limit: 200, // Fetch all for now; pagination handled client-side
      ...params,
    },
  });

  const data = response.data as Record<string, unknown>;

  // Handle both paginated and flat array responses
  let items: ApiTarget[] = [];
  let total = 0;
  let page = 1;
  let pageSize = 200;
  let totalPages = 1;

  // Helper to get nested property safely
  const getPagination = (obj: Record<string, unknown> | undefined): Record<string, unknown> | undefined => {
    return obj?.pagination as Record<string, unknown> | undefined;
  };

  const getNum = (obj: Record<string, unknown> | undefined, key: string, fallback: number) =>
    obj && typeof obj[key] === 'number' ? obj[key] : fallback;

  const rootPagination = getPagination(data as Record<string, unknown>);
  const nestedData = (data as Record<string, unknown>).data as Record<string, unknown> | undefined;
  const nestedPagination = getPagination(nestedData);

  if (Array.isArray(data)) {
    // Flat array response
    items = data;
    total = data.length;
    pageSize = data.length;
  } else if (data.items && Array.isArray(data.items)) {
    // Paginated response
    items = data.items;
    total = getNum(rootPagination, 'total', data.items.length);
    page = getNum(rootPagination, 'page', 1);
    pageSize = getNum(rootPagination, 'pageSize', data.items.length);
    totalPages = getNum(rootPagination, 'totalPages', 1);
  } else if (nestedData && nestedData.items && Array.isArray(nestedData.items)) {
    // Nested paginated response
    items = nestedData.items as ApiTarget[];
    total = getNum(nestedPagination, 'total', items.length);
    page = getNum(nestedPagination, 'page', 1);
    pageSize = getNum(nestedPagination, 'pageSize', items.length);
    totalPages = getNum(nestedPagination, 'totalPages', 1);
  } else if (nestedData && Array.isArray(nestedData)) {
    // Nested flat array
    items = nestedData as ApiTarget[];
    total = items.length;
    pageSize = items.length;
  }

  // Also fetch scans for tool enrichment
  const scansRes = await ptkClient.get('/api/v2/scans', {
    params: { limit: 500, status: 'completed' },
  }).catch(() => ({ data: [] }));

  const rawScans = scansRes.data?.data ?? scansRes.data?.items ?? (Array.isArray(scansRes.data) ? scansRes.data : []);
  const scans: RawScan[] = Array.isArray(rawScans) ? rawScans : [];

  const assets = apiTargetsToAssets(items, scans);

  return {
    assets,
    total,
    page,
    pageSize,
    totalPages,
    isFromCache: false,
  };
}

/**
 * Client-side pagination helper — UI handles pagination
 * Adapter always returns full dataset; table slices for display
 */
export function paginateAssets<T>(
  assets: T[],
  page: number,
  pageSize: number
): { items: T[]; total: number; totalPages: number } {
  const total = assets.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    items: assets.slice(start, end),
    total,
    totalPages,
  };
}

/**
 * Sort assets by key
 */
export function sortAssets<T extends Asset>(
  assets: T[],
  key: keyof Pick<Asset, 'host' | 'riskScore' | 'scanCount' | 'lastScannedAt' | 'findings' | 'type'>,
  dir: 'asc' | 'desc'
): T[] {
  return [...assets].sort((a, b) => {
    let cmp = 0;
    const aVal = a[key];
    const bVal = b[key];

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      cmp = aVal - bVal;
    } else if (typeof aVal === 'string' && typeof bVal === 'string') {
      cmp = aVal.localeCompare(bVal);
    } else if (aVal instanceof Date && bVal instanceof Date) {
      cmp = aVal.getTime() - bVal.getTime();
    }

    return dir === 'desc' ? -cmp : cmp;
  });
}

/**
 * Filter assets by search, type, risk
 */
export function filterAssets(
  assets: Asset[],
  filters: {
    search?: string;
    type?: string;
    risk?: string;
    tags?: string[];
    isGroup?: boolean;
    hasScans?: boolean;
  }
): Asset[] {
  let result = assets;

  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    result = result.filter(a =>
      a.host.toLowerCase().includes(q) ||
      a.name?.toLowerCase().includes(q) ||
      a.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  if (filters.type) {
    result = result.filter(a => a.type === filters.type || a.isGroup);
  }

  if (filters.risk) {
    result = result.filter(a => a.riskLabel.toLowerCase() === filters.risk);
  }

  if (filters.tags?.length) {
    result = result.filter(a => filters.tags!.some(t => a.tags.includes(t)));
  }

  if (filters.isGroup !== undefined) {
    result = result.filter(a => a.isGroup === filters.isGroup);
  }

  if (filters.hasScans !== undefined) {
    result = result.filter(a => (a.scanCount > 0) === filters.hasScans);
  }

  return result;
}

/**
 * Group assets into parent groups and standalone assets
 * Returns { groups: Asset[], standalone: Asset[], childrenByGroup: Record<string, Asset[]> }
 */
export function groupAssets(assets: Asset[]): {
  groups: Asset[];
  standalone: Asset[];
  childrenByGroup: Record<string, Asset[]>;
} {
  const groups = assets.filter(a => a.isGroup);
  const childrenByGroup: Record<string, Asset[]> = {};

  assets.forEach(a => {
    if (!a.isGroup && a.parentId) {
      if (!childrenByGroup[a.parentId]) childrenByGroup[a.parentId] = [];
      childrenByGroup[a.parentId].push(a);
    }
  });

  const standalone = assets.filter(a => !a.isGroup && !a.parentId);

  return { groups, standalone, childrenByGroup };
}