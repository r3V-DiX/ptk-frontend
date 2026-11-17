'use client';
// src/app/dashboard/scans/use-scans-data.ts
// Authoritative Pentoolkit V2 Scans Data Fetching & Polling Hook

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { logger } from '@/lib/utils/logger';
import { extractApiError } from '@/lib/utils/api-error';
import { useEntitlement, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import {
  isActiveStatus,
  getScanCategory,
  type SingleScan,
  type BulkScan,
  type UnifiedScan,
  type ScanCategory,
} from '@/features/scans/components/scans-shared';

const PAGE_SIZE = 50;
const POLL_LIMIT = 25;

function normaliseSingle(s: SingleScan): SingleScan {
  return { ...s, status: (s.status as string)?.toLowerCase() ?? s.status };
}
function normaliseBulk(b: BulkScan): BulkScan {
  return { ...b, status: (b.status as string)?.toLowerCase() ?? b.status };
}

function mergeInto<T extends { id: string }>(existing: T[], fresh: T[]): T[] {
  const map = new Map(existing.map((x) => [x.id, x]));
  for (const item of fresh) map.set(item.id, item);
  const existingIds = new Set(existing.map((x) => x.id));
  const prepend = fresh.filter((x) => !existingIds.has(x.id));
  return [...prepend, ...existing.map((x) => map.get(x.id)!)];
}

export function useScansData() {
  const { isPlatformAdmin } = useAuth();
  const [singles, setSingles] = useState<SingleScan[]>([]);
  const [bulks, setBulks] = useState<BulkScan[]>([]);
  const [singlesTotal, setSinglesTotal] = useState(0);
  const [bulksTotal, setBulksTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | ScanCategory>('all');
  const [refreshing, setRefreshing] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevStatuses = useRef<Record<string, string>>({});
  const consecutivePollFailures = useRef<number>(0);
  const { success, error: toastError } = useToast();
  const { isEntitled: canBulk } = useEntitlement('bulk_scans');
  const { data: policy } = useOrganizationPolicy();

  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const isDailyExceeded =
    !isPlatformAdmin && Boolean(dailyQuota && dailyQuota.limit !== null && dailyQuota.used >= dailyQuota.limit);
  const isMonthlyExceeded =
    !isPlatformAdmin &&
    Boolean(monthlyQuota && monthlyQuota.limit !== null && monthlyQuota.used >= monthlyQuota.limit);
  const isScanExceeded = isDailyExceeded || isMonthlyExceeded;
  const planName = policy?.plan?.name ?? (policy?.plan?.tier ? policy.plan.tier.toUpperCase() : 'Starter');

  const fetchInitial = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const bulkReq = canBulk
        ? bulkScansAPI.list({ limit: PAGE_SIZE, offset: 0 }).catch(() => null)
        : Promise.resolve(null);
      const [sRes, bRes] = await Promise.all([
        ptkClient.get('/api/v2/scans', { params: { limit: PAGE_SIZE, offset: 0 } }),
        bulkReq,
      ]);
      const sRaw = sRes.data?.data ?? sRes.data;
      const sItems: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);
      setSingles(sItems.filter((s: SingleScan) => !s.bulk_scan_id));
      setSinglesTotal(sRes.data?.meta?.pagination?.total ?? sRaw?.total ?? sItems.length);

      let bItems: BulkScan[] = [];
      if (bRes) {
        bItems = (bRes.items as unknown as BulkScan[]).map(normaliseBulk);
        setBulks(bItems);
        setBulksTotal(bRes.total);
      } else {
        setBulks([]);
        setBulksTotal(0);
      }

      const snapshot: Record<string, string> = {};
      for (const s of sItems) snapshot[s.id] = s.status;
      for (const b of bItems) snapshot[b.id] = b.status;
      prevStatuses.current = snapshot;
    } catch (err: unknown) {
      const errMsg = extractApiError(err, 'Failed to load scans. Check your connection and try again.');
      setLoadError(errMsg);
      logger.error('[ScansData] Failed to fetch initial scans', { err });
    } finally {
      setLoading(false);
    }
  }, [canBulk]);

  useEffect(() => {
    fetchInitial();
  }, [fetchInitial]);

  const handleLoadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const bulkReq = canBulk
        ? bulkScansAPI.list({ limit: PAGE_SIZE, offset: bulks.length }).catch(() => null)
        : Promise.resolve(null);
      const [sRes, bRes] = await Promise.all([
        ptkClient.get('/api/v2/scans', { params: { limit: PAGE_SIZE, offset: singles.length } }),
        bulkReq,
      ]);
      const sRaw = sRes.data?.data ?? sRes.data;
      const sMore: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);
      setSingles((prev) => [
        ...prev,
        ...sMore.filter((s: SingleScan) => !s.bulk_scan_id && !prev.find((p) => p.id === s.id)),
      ]);
      setSinglesTotal(sRes.data?.meta?.pagination?.total ?? sRaw?.total ?? singlesTotal);

      if (bRes) {
        const bMore: BulkScan[] = (bRes.items as unknown as BulkScan[]).map(normaliseBulk);
        setBulks((prev) => [...prev, ...bMore.filter((b: BulkScan) => !prev.find((p) => p.id === b.id))]);
        setBulksTotal(bRes.total);
      }
    } catch (err) {
      logger.warn('[ScansData] Failed to load more scans', { err });
    } finally {
      setLoadingMore(false);
    }
  }, [singles.length, bulks.length, singlesTotal, bulksTotal, canBulk]);

  const pollLatest = useCallback(async () => {
    try {
      const bulkReq = canBulk
        ? bulkScansAPI.list({ limit: POLL_LIMIT, offset: 0 }).catch(() => null)
        : Promise.resolve(null);
      const [sRes, bRes] = await Promise.all([
        ptkClient.get('/api/v2/scans', { params: { limit: POLL_LIMIT, offset: 0 } }),
        bulkReq,
      ]);
      const sRaw = sRes.data?.data ?? sRes.data;
      const fresh: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);

      for (const s of fresh) {
        const prev = prevStatuses.current[s.id];
        if (prev && isActiveStatus(prev) && !isActiveStatus(s.status)) {
          if (s.status === 'completed')
            success('Scan completed', `${s.target} — ${s.findings_count ?? 0} finding${s.findings_count === 1 ? '' : 's'}`);
          else if (s.status === 'failed') toastError('Scan failed', s.target);
        }
      }

      let freshBulks: BulkScan[] = [];
      if (bRes) {
        freshBulks = (bRes.items as unknown as BulkScan[]).map(normaliseBulk);
        for (const b of freshBulks) {
          const prev = prevStatuses.current[b.id];
          if (prev && isActiveStatus(prev) && !isActiveStatus(b.status)) {
            if (b.status === 'completed')
              success('Bulk scan completed', `${b.parent_target ?? b.id} — ${b.total_findings ?? 0} findings`);
            else if (b.status === 'failed') toastError('Bulk scan failed', b.parent_target ?? b.id);
          }
        }
      }

      const snapshot: Record<string, string> = { ...prevStatuses.current };
      for (const s of fresh) snapshot[s.id] = s.status;
      for (const b of freshBulks) snapshot[b.id] = b.status;
      prevStatuses.current = snapshot;

      setSingles((prev) => mergeInto(prev, fresh.filter((s: SingleScan) => !s.bulk_scan_id)));
      if (freshBulks.length > 0) {
        setBulks((prev) => mergeInto(prev, freshBulks));
      }
      consecutivePollFailures.current = 0;
    } catch (err) {
      consecutivePollFailures.current += 1;
      logger.warn('[ScansData] Polling update failed', {
        consecutiveFailures: consecutivePollFailures.current,
        err,
      });
    }
  }, [success, toastError, canBulk]);

  useEffect(() => {
    const hasActive = singles.some((s) => isActiveStatus(s.status)) || bulks.some((b) => isActiveStatus(b.status));
    const isBackingOff = consecutivePollFailures.current >= 3;
    const intervalMs = hasActive ? (isBackingOff ? 12000 : 4000) : 20000;

    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(pollLatest, intervalMs);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [singles, bulks, pollLatest]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await fetchInitial();
    setRefreshing(false);
  };

  const hasMoreSingles = singles.length < singlesTotal;
  const hasMoreBulks = bulks.length < bulksTotal;
  const hasMore = hasMoreSingles || hasMoreBulks;

  const unified = useMemo((): UnifiedScan[] => {
    const list: UnifiedScan[] = [];
    for (const s of singles) {
      if (isActiveStatus(s.status)) continue;
      list.push({
        key: s.id,
        category: getScanCategory(s),
        sortDate: s.completed_at ?? s.started_at ?? s.created_at,
        single: s,
      });
    }
    for (const b of bulks) {
      if (isActiveStatus(b.status)) continue;
      list.push({
        key: b.id,
        category: (b.schedule_id || (b as any).target_source === 'schedule_bulk') ? 'scheduled' : 'bulk',
        sortDate: b.completed_at ?? b.started_at ?? b.created_at,
        bulk: b,
      });
    }
    return list.sort((a, b) => {
      if (!a.sortDate) return 1;
      if (!b.sortDate) return -1;
      return new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime();
    });
  }, [singles, bulks]);

  const activeSingles = singles.filter((s) => isActiveStatus(s.status));
  const activeBulks = bulks.filter((b) => isActiveStatus(b.status));
  const totalActive = activeSingles.length + activeBulks.length;

  const scanStats = useMemo(() => {
    const completed = unified.filter(
      (r) => r.single?.status === 'completed' || r.bulk?.status === 'completed'
    ).length;
    const failed = unified.filter((r) => {
      const s = r.single?.status ?? r.bulk?.status;
      return s === 'failed' || s === 'timeout' || s === 'error';
    }).length;
    const cancelled = unified.filter((r) => {
      const s = ((r.single?.status ?? r.bulk?.status) || '').toLowerCase();
      return s === 'cancelled' || s === 'canceled';
    }).length;
    const running =
      activeSingles.filter((s) => s.status !== 'queued').length +
      activeBulks.filter((b) => b.status !== 'queued').length;
    const queued =
      activeSingles.filter((s) => s.status === 'queued').length +
      activeBulks.filter((b) => b.status === 'queued').length;
    const total = unified.length + totalActive;

    return {
      total,
      completed,
      failed,
      cancelled,
      queued,
      running,
    };
  }, [unified, activeSingles, activeBulks, totalActive]);

  const completedCount = scanStats.completed;
  const runningCount = totalActive;

  const counts = useMemo(
    () => ({
      single: unified.filter((r) => r.category === 'single').length,
      scheduled: unified.filter((r) => r.category === 'scheduled').length,
      bulk: unified.filter((r) => r.category === 'bulk').length,
    }),
    [unified]
  );

  const filtered = useMemo(() => {
    let result = unified;
    if (filter !== 'all') result = result.filter((r) => r.category === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((r) => {
        const target = r.single?.target ?? r.bulk?.parent_target ?? '';
        return target.toLowerCase().includes(q) || r.key.toLowerCase().includes(q);
      });
    }
    return result;
  }, [unified, filter, search]);

  const handleDelete = useCallback((key: string, isBulk: boolean) => {
    if (isBulk) setBulks((p) => p.filter((b) => b.id !== key));
    else setSingles((p) => p.filter((s) => s.id !== key));
  }, []);

  return {
    singles,
    bulks,
    singlesTotal,
    bulksTotal,
    loadingMore,
    loading,
    loadError,
    search,
    setSearch,
    filter,
    setFilter,
    refreshing,
    scanStats,
    isDailyExceeded,
    isMonthlyExceeded,
    isScanExceeded,
    dailyQuota,
    monthlyQuota,
    planName,
    hasMore,
    unified,
    activeSingles,
    activeBulks,
    totalActive,
    completedCount,
    runningCount,
    counts,
    filtered,
    fetchInitial,
    handleLoadMore,
    handleManualRefresh,
    handleDelete,
    pollLatest,
    setSingles,
  };
}
