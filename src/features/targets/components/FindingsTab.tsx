'use client';
// src/features/targets/components/FindingsTab.tsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import { getToolDisplayName, TOOLS } from '@/lib/config/tools';
import type { Finding } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';
import {
  Search,
  X,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  FilterX,
  ArrowUpDown,
} from 'lucide-react';
import { extractApiError } from '@/lib/utils/api-error';

// ─── Severity configuration ───────────────────────────────────────────────────

const SEV_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  critical: { label: 'Critical', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.11)' },
  high:     { label: 'High',     color: '#ea580c', bg: 'rgba(234, 88, 12, 0.11)' },
  medium:   { label: 'Medium',   color: '#d97706', bg: 'rgba(217, 119, 6, 0.11)' },
  low:      { label: 'Low',      color: '#2563eb', bg: 'rgba(37, 99, 235, 0.11)' },
  info:     { label: 'Info',     color: '#64748b', bg: 'rgba(100, 116, 139, 0.11)' },
};

const SEV_ORDER: Record<string, number> = {
  critical: 0,
  high:     1,
  medium:   2,
  low:      3,
  info:     4,
};

// ─── Status configuration ─────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  open:           { label: 'Open',     color: '#ea580c', bg: 'rgba(234, 88, 12, 0.12)' },
  fixed:          { label: 'Fixed',    color: '#059669', bg: 'rgba(5, 150, 105, 0.12)' },
  accepted_risk:  { label: 'Accepted', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)' },
  false_positive: { label: 'FP',       color: '#64748b', bg: 'rgba(100, 116, 139, 0.12)' },
};

const STATUS_FILTERS = [
  { id: 'open',           label: 'Open' },
  { id: 'fixed',          label: 'Fixed' },
  { id: 'accepted_risk',  label: 'Accepted' },
  { id: 'false_positive', label: 'FP' },
  { id: '',               label: 'All' },
];

const SEVERITY_FILTERS = [
  { id: '',         label: 'All' },
  { id: 'critical', label: 'Critical' },
  { id: 'high',     label: 'High' },
  { id: 'medium',   label: 'Medium' },
  { id: 'low',      label: 'Low' },
  { id: 'info',     label: 'Info' },
];

const PAGE_SIZE = 25;
const DEFAULT_STATUS = 'open';

export interface FindingsTabProps {
  targetId: string;
  initialSeverity?: string;
}

export function FindingsTab({ targetId, initialSeverity = '' }: FindingsTabProps) {
  const [result, setResult] = useState<{ key: string; items: Finding[]; total: number; error: boolean } | null>(null);
  const [summary, setSummary] = useState<{
    risk?: {
      open_by_severity?: Record<string, number>;
      open_findings?: number;
      fixed_findings?: number;
      accepted_findings?: number;
      fp_findings?: number;
      total_findings?: number;
    };
  } | null>(null);

  const [page, setPage] = useState(0);
  const [severityF, setSeverityF] = useState(initialSeverity);
  const [statusF, setStatusF] = useState(DEFAULT_STATUS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Finding | null>(null);
  const [prevInitial, setPrevInitial] = useState(initialSeverity);

  // Sorting
  const [sortKey, setSortKey] = useState<'sev' | 'age'>('sev');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Pill positions for animated sliding segmented buttons
  const statusSegRef = useRef<HTMLDivElement>(null);
  const sevSegRef = useRef<HTMLDivElement>(null);
  const [statusPill, setStatusPill] = useState({ left: 3, width: 0 });
  const [sevPill, setSevPill] = useState({ left: 3, width: 0 });

  const reqIdRef = useRef(0);

  // Sync initialSeverity when changed by parent
  if (initialSeverity !== prevInitial) {
    setPrevInitial(initialSeverity);
    setSeverityF(initialSeverity);
    setPage(0);
  }

  // Fetch summary for accurate open distribution & counts
  useEffect(() => {
    let cancelled = false;
    ptkClient.get(`/api/v2/targets/${targetId}/summary`)
      .then((res) => {
        if (!cancelled && res.data) {
          const d = res.data?.data ?? res.data;
          if (d?.risk) setSummary(d);
        }
      })
      .catch(() => { /* silent fallback to local calculations */ });
    return () => { cancelled = true; };
  }, [targetId]);

  const fetchKey = JSON.stringify([targetId, severityF, statusF, query, page]);
  const loading = result?.key !== fetchKey;
  const error = !loading && !!result?.error;
  const rawFindings = useMemo(() => result?.items ?? [], [result]);
  const total = result?.total ?? 0;

  // Fetch findings
  useEffect(() => {
    const reqId = ++reqIdRef.current;
    const params: Record<string, string | number> = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
    if (severityF) params.severity = severityF;
    if (statusF) params.status = statusF;
    if (query) params.search = query;

    ptkClient.get(`/api/v2/targets/${targetId}/findings`, { params })
      .then((res) => {
        if (reqId !== reqIdRef.current) return;
        setResult({
          key: fetchKey,
          items: res.data?.items ?? res.data?.findings ?? [],
          total: res.data?.total ?? 0,
          error: false,
        });
      })
      .catch(() => {
        if (reqId === reqIdRef.current) setResult({ key: fetchKey, items: [], total: 0, error: true });
      });
  }, [targetId, severityF, statusF, query, page, fetchKey]);

  // Derived counts for status badges
  const statusCounts = useMemo(() => {
    const risk = summary?.risk;
    if (risk) {
      return {
        open: risk.open_findings ?? 0,
        fixed: risk.fixed_findings ?? 0,
        accepted_risk: risk.accepted_findings ?? 0,
        false_positive: risk.fp_findings ?? 0,
        all: risk.total_findings ?? 0,
      };
    }
    // Fallback: derive from current findings
    const counts: Record<string, number> = { open: 0, fixed: 0, accepted_risk: 0, false_positive: 0, all: total };
    rawFindings.forEach((f) => {
      const s = f.status?.toLowerCase();
      if (s && counts[s] !== undefined) counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [summary, rawFindings, total]);

  // Open severity breakdown for the distribution bar
  const openSevCounts = useMemo(() => {
    const risk = summary?.risk;
    if (risk?.open_by_severity) {
      return {
        critical: risk.open_by_severity.critical ?? 0,
        high:     risk.open_by_severity.high ?? 0,
        medium:   risk.open_by_severity.medium ?? 0,
        low:      risk.open_by_severity.low ?? 0,
        info:     risk.open_by_severity.info ?? 0,
      };
    }
    // Fallback
    const counts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    rawFindings.filter((f) => f.status === 'open').forEach((f) => {
      const s = f.severity?.toLowerCase();
      if (s && counts[s] !== undefined) counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [summary, rawFindings]);

  const totalOpen = statusCounts.open ?? Object.values(openSevCounts).reduce((a, b) => a + b, 0);

  // Measure and align sliding pills
  useEffect(() => {
    if (!statusSegRef.current) return;
    const active = statusSegRef.current.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (active) {
      setStatusPill({ left: active.offsetLeft, width: active.offsetWidth });
    }
  }, [statusF, statusCounts]);

  useEffect(() => {
    if (!sevSegRef.current) return;
    const active = sevSegRef.current.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (active) {
      setSevPill({ left: active.offsetLeft, width: active.offsetWidth });
    }
  }, [severityF]);

  // Sorted findings list
  const findings = useMemo(() => {
    const list = [...rawFindings];
    list.sort((a, b) => {
      if (sortKey === 'sev') {
        const ordA = SEV_ORDER[a.severity?.toLowerCase()] ?? 5;
        const ordB = SEV_ORDER[b.severity?.toLowerCase()] ?? 5;
        const diff = ordA - ordB;
        return sortDir === 'asc' ? diff : -diff;
      } else {
        const timeA = new Date(a.created_at || 0).getTime();
        const timeB = new Date(b.created_at || 0).getTime();
        const diff = timeB - timeA;
        return sortDir === 'asc' ? diff : -diff;
      }
    });
    return list;
  }, [rawFindings, sortKey, sortDir]);

  const toggleSort = (key: 'sev' | 'age') => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const applySeverity = (id: string) => { setSeverityF(id); setPage(0); };
  const applyStatus = (id: string) => { setStatusF(id); setPage(0); };
  const applySearch = (q: string) => { setSearch(q); setQuery(q.trim()); setPage(0); };

  const filtersActive = !!severityF || statusF !== DEFAULT_STATUS || !!query || !!search;
  const clearFilters = () => {
    setSeverityF('');
    setStatusF(DEFAULT_STATUS);
    setSearch('');
    setQuery('');
    setPage(0);
  };

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      await ptkClient.patch(`/api/v2/findings/${id}`, { status });
      setResult((prev) => (prev ? {
        ...prev,
        items: prev.items.map((f) => (f.id === id ? { ...f, status } : f)),
      } : prev));
      if (selected?.id === id) {
        setSelected((prev) => (prev ? { ...prev, status } : null));
      }
      return { success: true };
    } catch (e: unknown) {
      return { success: false, error: extractApiError(e, 'Failed to update finding status') };
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const rangeStart = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, (page + 1) * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-3.5 font-sans">
      <style>{`
        @keyframes grow {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes rowIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer {
          to { background-position: -200% 0; }
        }

        .finding-item {
          position: relative;
          border-bottom: 1px solid var(--border-default);
          animation: rowIn 0.45s cubic-bezier(0.22, 0.8, 0.3, 1) both;
        }
        .finding-item:last-child {
          border-bottom: 0;
        }
        .finding-item::before {
          content: "";
          position: absolute;
          left: 0;
          top: 12px;
          bottom: 12px;
          width: 3px;
          border-radius: 0 3px 3px 0;
          background: var(--item-c, transparent);
          transform: scaleY(0);
          transition: transform 0.3s cubic-bezier(0.22, 0.8, 0.3, 1);
          z-index: 1;
        }
        .finding-item:hover::before,
        .finding-item:focus-within::before {
          transform: scaleY(1);
        }

        .table-grid {
          display: grid;
          grid-template-columns: 104px minmax(0, 1fr) 200px 110px 100px 36px;
          align-items: center;
          column-gap: 14px;
          padding: 0 18px;
        }

        @media (max-width: 900px) {
          .thead-grid {
            display: none !important;
          }
          .table-grid {
            grid-template-columns: 1fr 28px;
            row-gap: 8px;
            padding: 14px 16px;
          }
          .c-sev, .c-eng, .c-st, .c-when {
            grid-column: 1;
          }
          .c-vul {
            grid-column: 1 / 3;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .finding-item,
          .animate-grow,
          .animate-shimmer {
            animation-duration: 0.01ms !important;
            animation-delay: 0ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* ── 1. Open Findings Severity Distribution Bar ──────────────────────── */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-[16px_18px] shadow-xs">
        {/* Proportional flex bar */}
        <div className="h-2 rounded-full overflow-hidden bg-[var(--bg-elevated)] flex gap-0.5">
          {Object.keys(SEV_CONFIG).map((sevKey) => {
            const count = openSevCounts[sevKey as keyof typeof openSevCounts] || 0;
            if (count <= 0) return null;
            return (
              <span
                key={sevKey}
                style={{
                  flex: count,
                  backgroundColor: SEV_CONFIG[sevKey].color,
                  animation: 'grow 0.9s cubic-bezier(0.22, 0.8, 0.3, 1) both',
                }}
                className="h-full block origin-left"
                title={`${SEV_CONFIG[sevKey].label}: ${count}`}
              />
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex gap-4 sm:gap-[18px] flex-wrap mt-3 text-[12.5px] text-[var(--text-muted)] items-center">
          <span className="font-medium">
            <b className="text-[var(--text-primary)] font-semibold">{totalOpen}</b> open
          </span>
          {Object.keys(SEV_CONFIG).map((sevKey) => {
            const count = openSevCounts[sevKey as keyof typeof openSevCounts] || 0;
            return (
              <span key={sevKey} className="inline-flex items-center">
                <span
                  className="inline-block w-2 h-2 rounded-full mr-1.5 shrink-0"
                  style={{ backgroundColor: SEV_CONFIG[sevKey].color }}
                />
                {SEV_CONFIG[sevKey].label}{' '}
                <b className="text-[var(--text-primary)] font-semibold ml-1">{count}</b>
              </span>
            );
          })}
        </div>
      </div>

      {/* ── 2. Toolbar: Search + Status Segmented + Severity Segmented ─────── */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-3 shadow-xs flex flex-wrap gap-2.5 items-center">
        {/* Search Input */}
        <label className="flex-1 min-w-[240px] flex items-center gap-2.5 h-10 px-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] focus-within:border-[var(--accent-primary)] focus-within:bg-[var(--bg-card)] focus-within:shadow-[0_0_0_4px_var(--accent-subtle)] transition-all duration-200">
          <Search size={15} className="text-[var(--text-muted)] shrink-0 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applySearch(e.currentTarget.value);
              if (e.key === 'Escape') applySearch('');
            }}
            placeholder="Search name, path or CVE — press Enter"
            aria-label="Search findings"
            className="flex-1 border-0 bg-transparent outline-none text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] min-w-0"
          />
          {search && (
            <button
              type="button"
              onClick={() => applySearch('')}
              aria-label="Clear search"
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </label>

        {/* Status Segmented Control with Sliding Pill */}
        <div
          ref={statusSegRef}
          role="group"
          aria-label="Status filter"
          className="relative flex items-center p-[3px] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl overflow-x-auto max-w-full scrollbar-none"
        >
          {/* Sliding Pill */}
          <span
            aria-hidden="true"
            className="absolute top-[3px] bottom-[3px] bg-[var(--bg-card)] rounded-[9px] shadow-[0_1px_3px_rgba(18,21,43,0.12)] pointer-events-none transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,0.8,0.3,1)]"
            style={{
              left: statusPill.left,
              width: statusPill.width || undefined,
              opacity: statusPill.width ? 1 : 0,
            }}
          />
          {STATUS_FILTERS.map((s) => {
            const isPressed = statusF === s.id;
            const cnt = s.id === ''
              ? statusCounts.all
              : statusCounts[s.id as keyof typeof statusCounts] ?? 0;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={isPressed}
                onClick={() => applyStatus(s.id)}
                className={`relative z-10 h-8 px-3 rounded-[9px] text-[12px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  isPressed ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{s.label}</span>
                <span className={`text-[11px] font-mono font-semibold transition-colors duration-200 ${
                  isPressed ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] opacity-80'
                }`}>
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>

        {/* Severity Segmented Control with Sliding Pill */}
        <div
          ref={sevSegRef}
          role="group"
          aria-label="Severity filter"
          className="relative flex items-center p-[3px] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl overflow-x-auto max-w-full scrollbar-none"
        >
          {/* Sliding Pill */}
          <span
            aria-hidden="true"
            className="absolute top-[3px] bottom-[3px] bg-[var(--bg-card)] rounded-[9px] shadow-[0_1px_3px_rgba(18,21,43,0.12)] pointer-events-none transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,0.8,0.3,1)]"
            style={{
              left: sevPill.left,
              width: sevPill.width || undefined,
              opacity: sevPill.width ? 1 : 0,
            }}
          />
          {SEVERITY_FILTERS.map((s) => {
            const isPressed = severityF === s.id;
            const dot = s.id ? SEV_CONFIG[s.id]?.color : null;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={isPressed}
                onClick={() => applySeverity(s.id)}
                className={`relative z-10 h-8 px-3 rounded-[9px] text-[12px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  isPressed ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {dot && (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: dot }}
                  />
                )}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Clear Filters Button */}
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-colors cursor-pointer whitespace-nowrap ml-auto"
          >
            <FilterX size={13} />
            <span>Clear filters</span>
          </button>
        )}
      </div>

      {/* ── 3. Table Card ─────────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
        {/* Table Header */}
        <div className="thead-grid table-grid h-11 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[12px] font-semibold text-[var(--text-muted)] select-none">
          <div>
            <button
              type="button"
              onClick={() => toggleSort('sev')}
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <span>Severity</span>
              <ArrowUpDown size={12} className={sortKey === 'sev' ? 'text-[var(--accent-primary)]' : 'opacity-60'} />
            </button>
          </div>
          <div>Vulnerability</div>
          <div>Engine</div>
          <div>Status</div>
          <div>
            <button
              type="button"
              onClick={() => toggleSort('age')}
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <span>Found</span>
              <ArrowUpDown size={12} className={sortKey === 'age' ? 'text-[var(--accent-primary)]' : 'opacity-60'} />
            </button>
          </div>
          <div></div>
        </div>

        {/* Error State */}
        {error ? (
          <div className="px-5 py-12 flex items-center justify-center gap-2.5 text-[13px] text-[#dc2626]">
            <AlertCircle size={16} />
            <span>Failed to load findings. Please check connectivity and try again.</span>
          </div>
        ) : loading ? (
          /* Shimmer Skeleton Loader */
          <div className="divide-y divide-[var(--border-default)]">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="table-grid min-h-[84px] py-4">
                <div>
                  <span className="block h-6 w-16 rounded-md bg-gradient-to-r from-[var(--bg-elevated)] via-[var(--border-default)] to-[var(--bg-elevated)] bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div>
                  <span className="block h-4 w-3/4 rounded bg-gradient-to-r from-[var(--bg-elevated)] via-[var(--border-default)] to-[var(--bg-elevated)] bg-[length:200%_100%] animate-shimmer mb-2" />
                  <span className="block h-3.5 w-1/2 rounded bg-gradient-to-r from-[var(--bg-elevated)] via-[var(--border-default)] to-[var(--bg-elevated)] bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div className="hidden lg:block">
                  <span className="block h-6 w-32 rounded bg-gradient-to-r from-[var(--bg-elevated)] via-[var(--border-default)] to-[var(--bg-elevated)] bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div className="hidden lg:block">
                  <span className="block h-6 w-16 rounded-full bg-gradient-to-r from-[var(--bg-elevated)] via-[var(--border-default)] to-[var(--bg-elevated)] bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div className="hidden lg:block">
                  <span className="block h-4 w-12 rounded bg-gradient-to-r from-[var(--bg-elevated)] via-[var(--border-default)] to-[var(--bg-elevated)] bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div></div>
              </div>
            ))}
          </div>
        ) : findings.length === 0 ? (
          /* Empty State */
          <div className="px-5 py-14 flex flex-col items-center justify-center gap-2.5 text-center">
            <ShieldAlert size={34} className="text-[var(--text-muted)] opacity-35" />
            <b className="text-[14.5px] font-bold text-[var(--text-primary)]">No findings match</b>
            <p className="text-[12.5px] text-[var(--text-muted)] m-0 max-w-sm">
              Try adjusting your search, severity, or status filter.
            </p>
            {filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <FilterX size={13} />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        ) : (
          /* Findings Row List */
          <div className="divide-y divide-[var(--border-default)]">
            {findings.map((f, i) => {
              const sevKey = (f.severity || 'info').toLowerCase();
              const sev = SEV_CONFIG[sevKey] || SEV_CONFIG.info;
              const statusKey = (f.status || 'open').toLowerCase();
              const st = STATUS_CONFIG[statusKey] || STATUS_CONFIG.open;
              const toolLabel = getToolDisplayName(f.tool, TOOLS);

              return (
                <div
                  key={f.id}
                  data-id={f.id}
                  tabIndex={0}
                  role="button"
                  aria-haspopup="dialog"
                  onClick={() => setSelected(f)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelected(f);
                    }
                  }}
                  style={{
                    ['--item-c' as string]: sev.color,
                    animationDelay: `${Math.min(i, 12) * 35}ms`,
                  } as React.CSSProperties}
                  className="finding-item group table-grid min-h-[84px] py-3.5 cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors duration-200 outline-none focus-visible:bg-[var(--bg-elevated)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]"
                >
                  {/* Column 1: Severity */}
                  <div className="c-sev">
                    <span
                      style={{
                        color: sev.color,
                        backgroundColor: sev.bg,
                      }}
                      className="inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-lg text-[12px] font-semibold w-max"
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: sev.color }} />
                      <span>{sev.label}</span>
                    </span>
                  </div>

                  {/* Column 2: Vulnerability Title & 2-Line Description */}
                  <div className="c-vul min-w-0 pr-2">
                    <div
                      className="text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors duration-150"
                      title={f.title}
                    >
                      {f.title}
                    </div>
                    {f.description && (
                      <div
                        className="text-[13px] leading-relaxed text-[var(--text-muted)] mt-1 line-clamp-2 break-words"
                        title={f.description}
                      >
                        {f.description}
                      </div>
                    )}
                  </div>

                  {/* Column 3: Engine */}
                  <div className="c-eng min-w-0">
                    <span
                      title={toolLabel}
                      className="font-mono text-[11.5px] font-medium leading-[1.3] px-2.5 py-1 rounded-lg border border-[var(--border-default)] text-[var(--accent-primary)] bg-[var(--accent-subtle)] w-max max-w-full truncate inline-block"
                    >
                      {toolLabel}
                    </span>
                  </div>

                  {/* Column 4: Status */}
                  <div className="c-st">
                    <span
                      style={{
                        color: st.color,
                        backgroundColor: st.bg,
                      }}
                      className="inline-flex items-center gap-1.5 font-semibold text-[12px] h-[26px] px-2.5 rounded-full w-max"
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                      <span>{st.label}</span>
                    </span>
                  </div>

                  {/* Column 5: Found / Age */}
                  <div className="c-when text-[12.5px] text-[var(--text-muted)] font-mono whitespace-nowrap">
                    {timeAgo(f.created_at)}
                  </div>

                  {/* Column 6: Chevron */}
                  <div className="flex items-center justify-end">
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,0.8,0.3,1)] group-hover:translate-x-1 group-hover:text-[var(--accent-primary)] group-hover:bg-[var(--border-default)]">
                      <ChevronRight size={16} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Footer: Pagination Pager ───────────────────────────────────────── */}
        {!error && total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4.5 py-3 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
            <span className="text-[12px] font-mono text-[var(--text-muted)]">
              Showing <b className="text-[var(--text-primary)]">{rangeStart}–{rangeEnd}</b> of{' '}
              <b className="text-[var(--text-primary)]">{total}</b>
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-mono text-[var(--text-muted)] hidden sm:inline">
                  Page <b className="text-[var(--text-primary)]">{page + 1}</b> of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page === 0 || loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer shadow-2xs"
                >
                  <ChevronLeft size={13} />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages - 1 || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer shadow-2xs"
                >
                  <span>Next</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Existing Finding Detail Modal (Unchanged) ────────────────────────── */}
      {selected && (
        <FindingDetailModal
          finding={selected}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
          findingsList={findings}
          onNavigateFinding={setSelected}
        />
      )}
    </div>
  );
}
