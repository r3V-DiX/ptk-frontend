// src/features/assets/hooks/useAssets.ts
// Main hook for Assets data fetching and state management
// Uses query adapter to normalize API responses

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Asset, AssetFilters, NormalizedAssetsResult, SortKey, SortDir, TableDensity } from '../types';
import {
  fetchNormalizedAssets,
  filterAssets,
  sortAssets,
  paginateAssets,
  groupAssets,
} from '../lib/query-adapter';
import { logger } from '@/lib/utils/logger';

interface UseAssetsOptions {
  initialPage?: number;
  initialPageSize?: number;
  initialSortKey?: SortKey;
  initialSortDir?: SortDir;
  initialFilters?: Partial<AssetFilters>;
  initialDensity?: TableDensity;
}

interface UseAssetsReturn {
  // Data
  assets: Asset[];
  displayedAssets: Asset[];
  groups: Asset[];
  standalone: Asset[];
  childrenByGroup: Record<string, Asset[]>;

  // Loading states
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;

  // Pagination
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;

  // Sorting
  sortKey: SortKey;
  sortDir: SortDir;

  // Filters
  filters: AssetFilters;

  // Selection & UI state
  selectedIds: Set<string>;
  expandedGroups: Set<string>;
  density: TableDensity;

  // Actions
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setSort: (key: SortKey) => void;
  setFilters: (filters: Partial<AssetFilters>) => void;
  setSearch: (search: string) => void;
  setDensity: (density: TableDensity) => void;
  toggleSelect: (id: string) => void;
  toggleSelectAll: (ids: string[]) => void;
  clearSelection: () => void;
  toggleGroup: (id: string) => void;
  refresh: () => Promise<void>;
}

const DEFAULT_PAGE_SIZE = 25;

export function useAssets(options: UseAssetsOptions = {}): UseAssetsReturn {
  const {
    initialPage = 1,
    initialPageSize = DEFAULT_PAGE_SIZE,
    initialSortKey = 'riskScore',
    initialSortDir = 'asc',
    initialFilters = {},
    initialDensity = 'comfortable',
  } = options;

  // Core data state
  const [allAssets, setAllAssets] = useState<Asset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  // Sorting state
  const [sortKey, setSortKeyState] = useState<SortKey>(initialSortKey);
  const [sortDir, setSortDir] = useState<SortDir>(initialSortDir);

  // Filters state
  const [filters, setFiltersState] = useState<AssetFilters>({
    search: '',
    type: '',
    risk: '',
    tags: [],
    isGroup: undefined,
    hasScans: undefined,
    ...initialFilters,
  });

  // Selection & UI state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [density, setDensity] = useState<TableDensity>(initialDensity);

  // Fetch data
  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);

    try {
      const result: NormalizedAssetsResult = await fetchNormalizedAssets();
      setAllAssets(result.assets);
    } catch (err) {
      setError('Failed to load assets');
      logger.error('[useAssets] Fetch error', { err });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Derived data — filtered, sorted, paginated
  const filteredAssets = useMemo(() =>
    filterAssets(allAssets, filters),
    [allAssets, filters]
  );

  const sortedAssets = useMemo(() =>
    sortAssets(filteredAssets, sortKey, sortDir),
    [filteredAssets, sortKey, sortDir]
  );

  const { items: displayedAssets, total, totalPages } = useMemo(() =>
    paginateAssets(sortedAssets, page, pageSize),
    [sortedAssets, page, pageSize]
  );

  const { groups, standalone, childrenByGroup } = useMemo(() =>
    groupAssets(allAssets),
    [allAssets]
  );

  // Actions
  const setSort = useCallback((key: SortKey) => {
    setSortKeyState(prevKey => {
      if (prevKey === key) {
        setSortDir(d => d === 'asc' ? 'desc' : 'asc');
      } else {
        setSortDir('asc');
      }
      return key;
    });
    setPage(1); // Reset to first page on sort change
  }, []);

  const setFilters = useCallback((newFilters: Partial<AssetFilters>) => {
    setFiltersState(prev => ({ ...prev, ...newFilters }));
    setPage(1); // Reset to first page on filter change
  }, []);

  const setSearch = useCallback((search: string) => {
    setFiltersState(prev => ({ ...prev, search }));
    setPage(1);
  }, []);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((ids: string[]) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      const allSelected = ids.every(id => next.has(id));
      if (allSelected) {
        ids.forEach(id => next.delete(id));
      } else {
        ids.forEach(id => next.add(id));
      }
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const toggleGroup = useCallback((id: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    await fetchData(true);
  }, [fetchData]);

  return {
    // Data
    assets: allAssets,
    displayedAssets,
    groups,
    standalone,
    childrenByGroup,

    // Loading states
    isLoading,
    isRefreshing,
    error,

    // Pagination
    page,
    pageSize,
    total,
    totalPages,

    // Sorting
    sortKey,
    sortDir,

    // Filters
    filters,

    // Selection & UI state
    selectedIds,
    expandedGroups,
    density,

    // Actions
    setPage,
    setPageSize,
    setSort,
    setFilters,
    setSearch,
    setDensity,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    toggleGroup,
    refresh,
  };
}