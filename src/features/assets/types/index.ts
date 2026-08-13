// src/features/assets/types/index.ts
// Core types for the Assets module — frontend presentation layer
// Terminology: "Assets" in UI, "Targets" in API/backend (unchanged)

import type { ApiTarget } from '@/app/dashboard/targets/shared';

/**
 * Asset type as presented in the UI — normalized from backend ApiTarget
 * Backend still uses "Target" terminology; we present "Asset" in UI
 */
export interface Asset {
  // Identity (from API)
  id: string;
  host: string;
  name: string | null;
  type: string;              // "domain" | "subdomain" | "ip" | "ipv6" | "url" | "cidr"
  tags: string[];
  isGroup: boolean;          // API: is_group
  parentId: string | null;   // API: parent_id

  // Risk & posture
  riskScore: number;         // 0-100, higher = better
  riskLabel: RiskLabel;
  riskColor: string;

  // Findings summary
  findings: FindingSummary;

  // Scan metadata
  scanCount: number;
  lastScannedAt: string | null;
  lastScanStatus: string | null;
  lastScanId: string | null;

  // Tool coverage
  tools: string[];

  // Hierarchy (for groups)
  childCount?: number;
  childrenAtRisk?: ChildAtRisk[];

  // Source tracking
  fromApi: boolean;
}

export type RiskLabel = 'Critical' | 'High' | 'Medium' | 'Low' | 'Clean';

export interface FindingSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
  total: number;
}

export interface ChildAtRisk {
  id: string;
  host: string;
  score: number;
  openCritical: number;
  openHigh: number;
}

// ── Table-specific types ──────────────────────────────────────────────────────

export type SortKey = 'host' | 'riskScore' | 'findings' | 'lastScannedAt' | 'scanCount' | 'type';
export type SortDir = 'asc' | 'desc';

export interface ColumnDef<T = Asset> {
  key: string;
  header: string;
  width?: string | number;
  minWidth?: string | number;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  render?: (asset: T) => React.ReactNode;
  sticky?: boolean;
  hidden?: boolean; // for responsive hiding
}

export interface TableState {
  sortKey: SortKey;
  sortDir: SortDir;
  page: number;
  pageSize: number;
  selectedIds: Set<string>;
  expandedGroups: Set<string>;
  density: TableDensity;
  columnVisibility: Record<string, boolean>;
}

export type TableDensity = 'comfortable' | 'compact' | 'condensed';

// ── Drawer types ──────────────────────────────────────────────────────────────

export type DrawerPanel =
  | 'overview'
  | 'findings'
  | 'scans'
  | 'attack-surface'
  | 'intelligence'
  | 'activity'
  | 'relationships';

export interface DrawerState {
  isOpen: boolean;
  assetId: string | null;
  activePanel: DrawerPanel;
  isLoading: boolean;
  error: string | null;
}

// ── Filter types ──────────────────────────────────────────────────────────────

export interface AssetFilters {
  search: string;
  type: string;        // empty = all
  risk: string;        // empty = all
  tags: string[];
  isGroup?: boolean;   // undefined = all
  hasScans?: boolean;
}

export type RiskFilterValue = 'all' | 'critical' | 'high' | 'medium' | 'low' | 'clean';
export type TypeFilterValue = 'all' | 'domain' | 'subdomain' | 'ip' | 'ipv6' | 'url' | 'cidr';

// ── API response types (backend unchanged) ────────────────────────────────────

export interface PaginatedApiResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AssetsApiResponse {
  items: ApiTarget[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

// ── Adapter output types ──────────────────────────────────────────────────────

/**
 * Normalized shape for UI consumption — the query adapter produces this
 * regardless of whether API returns paginated or flat array
 */
export interface NormalizedAssetsResult {
  assets: Asset[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isFromCache: boolean;
}