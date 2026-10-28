'use client';
// src/features/targets/components/FindingsTab.tsx

import React, { useState, useEffect, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ToolPill from '@/components/ui/ToolPill';
import { getToolDisplayName, TOOLS } from '@/lib/config/tools';
import type { Finding } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';
import { Search, X, ShieldAlert, ChevronLeft, ChevronRight, AlertCircle, FilterX } from 'lucide-react';
import { extractApiError } from '@/lib/utils/api-error';

// ─── Severity badge ───────────────────────────────────────────────────────────

const SEV_CFG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)', dot: 'var(--sev-critical)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)',     dot: 'var(--sev-high)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)',   dot: 'var(--sev-medium)'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)',      dot: 'var(--sev-low)'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)',     dot: 'var(--sev-info)'     },
};

function SeverityBadge({ severity }: { severity: string }) {
    const sev = severity?.toLowerCase() || 'info';
    const c = SEV_CFG[sev] ?? { color: 'var(--text-muted)', bg: 'var(--bg-elevated)', border: 'var(--border-default)', dot: 'var(--border-strong)' };
    return (
        <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-black font-mono tracking-widest uppercase rounded-md"
            style={{ color: c.color, backgroundColor: c.bg, border: `1px solid ${c.border}` }}
        >
            <span className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: c.dot }} />
            {sev}
        </span>
    );
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
    open:          { label: 'Open',     color: 'var(--sev-high-text)',   bg: 'var(--sev-high-bg)'   },
    fixed:         { label: 'Fixed',    color: 'var(--status-success)',  bg: 'rgba(34,197,94,0.08)' },
    accepted_risk: { label: 'Accepted', color: 'var(--text-secondary)',  bg: 'var(--bg-elevated)'   },
    false_positive:{ label: 'FP',       color: 'var(--text-muted)',      bg: 'var(--bg-elevated)'   },
};

function StatusBadge({ status }: { status: string }) {
    const c = STATUS_CFG[status] ?? { label: status, color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };
    return (
        <span
            className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black font-mono uppercase tracking-wider"
            style={{ color: c.color, backgroundColor: c.bg }}
        >
            {c.label}
        </span>
    );
}

// ─── Engine pill (full name, wraps instead of truncating) ─────────────────────

function EnginePill({ name }: { name: string }) {
    const label = getToolDisplayName(name, TOOLS);
    // ToolPill is shared and forces nowrap; override on this table only.
    return (
        <span
            title={label}
            className="inline-block max-w-full [&>span]:!whitespace-normal [&>span]:!inline-block [&>span]:!max-w-full [&>span]:break-words [&>span]:leading-snug"
        >
            <ToolPill name={name} />
        </span>
    );
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRows() {
    return (
        <>
            {Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} style={{ opacity: 1 - i * 0.1 }}>
                    <td className="px-4 py-3"><div className="ptk-skeleton h-5 w-14 rounded-md" /></td>
                    <td className="px-4 py-3">
                        <div className="ptk-skeleton h-4 w-3/4 rounded mb-1.5" />
                        <div className="ptk-skeleton h-3 w-1/2 rounded" />
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell"><div className="ptk-skeleton h-5 w-20 rounded-md" /></td>
                    <td className="px-4 py-3 hidden lg:table-cell"><div className="ptk-skeleton h-5 w-14 rounded-md" /></td>
                    <td className="px-4 py-3 hidden lg:table-cell"><div className="ptk-skeleton h-4 w-16 rounded" /></td>
                </tr>
            ))}
        </>
    );
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 25;
const DEFAULT_STATUS = 'open';

const STATUS_FILTERS = [
    { id: 'open',           label: 'Open'     },
    { id: 'fixed',          label: 'Fixed'    },
    { id: 'accepted_risk',  label: 'Accepted' },
    { id: 'false_positive', label: 'FP', title: 'False positive' },
    { id: '',               label: 'All'      },
];

const SEVERITY_FILTERS = [
    { id: '',         label: 'All'      },
    { id: 'critical', label: 'Critical' },
    { id: 'high',     label: 'High'     },
    { id: 'medium',   label: 'Medium'   },
    { id: 'low',      label: 'Low'      },
    { id: 'info',     label: 'Info'     },
];

export interface FindingsTabProps {
    targetId: string;
    /** Severity filter to start with (e.g. when opened from an Intelligence severity pill). */
    initialSeverity?: string;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function FindingsTab({ targetId, initialSeverity = '' }: FindingsTabProps) {
    const [result,    setResult]    = useState<{ key: string; items: Finding[]; total: number; error: boolean } | null>(null);
    const [page,      setPage]      = useState(0);
    const [severityF, setSeverityF] = useState(initialSeverity);
    const [statusF,   setStatusF]   = useState(DEFAULT_STATUS);
    const [search,    setSearch]    = useState('');   // input text
    const [query,     setQuery]     = useState('');   // applied on Enter
    const [selected,  setSelected]  = useState<Finding | null>(null);
    const [prevInitial, setPrevInitial] = useState(initialSeverity);
    const reqIdRef = useRef(0);

    // Re-sync when the parent hands us a different severity (e.g. Intelligence pill).
    if (initialSeverity !== prevInitial) {
        setPrevInitial(initialSeverity);
        setSeverityF(initialSeverity);
        setPage(0);
    }

    const fetchKey = JSON.stringify([targetId, severityF, statusF, query, page]);
    const loading  = result?.key !== fetchKey;
    const error    = !loading && !!result?.error;
    const findings = result?.items ?? [];
    const total    = result?.total ?? 0;

    // Single fetch path: any filter/page change triggers exactly one request.
    useEffect(() => {
        const reqId = ++reqIdRef.current;
        const params: Record<string, string | number> = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
        if (severityF) params.severity = severityF;
        if (statusF)   params.status   = statusF;
        if (query)     params.search   = query;
        ptkClient.get(`/api/v2/targets/${targetId}/findings`, { params })
            .then(res => {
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

    const applySeverity = (id: string) => { setSeverityF(id); setPage(0); };
    const applyStatus   = (id: string) => { setStatusF(id);   setPage(0); };
    const applySearch   = (q: string)  => { setSearch(q); setQuery(q.trim()); setPage(0); };

    const filtersActive = !!severityF || statusF !== DEFAULT_STATUS || !!query || !!search;
    const clearFilters = () => {
        setSeverityF(''); setStatusF(DEFAULT_STATUS); setSearch(''); setQuery(''); setPage(0);
    };

    const handleStatusChange = async (id: string, status: Finding['status']) => {
        try {
            await ptkClient.patch(`/api/v2/findings/${id}`, { status });
            setResult(prev => prev ? { ...prev, items: prev.items.map(f => f.id === id ? { ...f, status } : f) } : prev);
            if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : null);
            return { success: true };
        } catch (e: unknown) {
            return { success: false, error: extractApiError(e, 'Failed to update finding status') };
        }
    };

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const rangeStart = total === 0 ? 0 : page * PAGE_SIZE + 1;
    const rangeEnd   = Math.min(total, (page + 1) * PAGE_SIZE);

    return (
        <div className="flex flex-col gap-3">
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    @keyframes rowIn {
                        from { opacity: 0; transform: translateY(4px); }
                        to   { opacity: 1; transform: translateY(0); }
                    }
                    .finding-row { animation: rowIn 0.2s ease-out both; }
                }
                .finding-row { transition: background-color 0.15s ease; }
            `}</style>

            {/* ── Toolbar: search + status + severity + clear ── */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-3 flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[220px]">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === 'Enter')  applySearch(e.currentTarget.value);
                            if (e.key === 'Escape') applySearch('');
                        }}
                        aria-label="Search findings"
                        placeholder="Search name, path or CVE — press Enter"
                        className="w-full h-9 pl-9 pr-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors duration-150"
                    />
                    {search && (
                        <button type="button" aria-label="Clear search" onClick={() => applySearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                            <X size={12} />
                        </button>
                    )}
                </div>

                {/* Status */}
                <div role="group" aria-label="Status" className="flex items-center gap-0.5 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-x-auto max-w-full">
                    {STATUS_FILTERS.map(s => (
                        <button key={s.id} type="button" title={s.title}
                            aria-pressed={statusF === s.id}
                            onClick={() => applyStatus(s.id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                                statusF === s.id
                                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm border border-[var(--border-default)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                            }`}>
                            {s.label}
                        </button>
                    ))}
                </div>

                {/* Severity */}
                <div role="group" aria-label="Severity" className="flex items-center gap-0.5 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-x-auto max-w-full">
                    {SEVERITY_FILTERS.map(s => {
                        const active = severityF === s.id;
                        const dot = s.id ? SEV_CFG[s.id].dot : null;
                        return (
                            <button key={s.id} type="button"
                                aria-pressed={active}
                                onClick={() => applySeverity(s.id)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-150 cursor-pointer whitespace-nowrap border ${
                                    active
                                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm border-[var(--border-default)]'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border-transparent'
                                }`}>
                                {dot && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: dot }} />}
                                {s.label}
                            </button>
                        );
                    })}
                </div>

                {filtersActive && (
                    <button type="button" onClick={clearFilters}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-colors cursor-pointer whitespace-nowrap">
                        <FilterX size={13} /> Clear filters
                    </button>
                )}
            </div>

            {/* ── Table card ── */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
                {error ? (
                    <div className="px-5 py-10 flex items-center justify-center gap-2 text-[13px] text-[var(--sev-high-text)]">
                        <AlertCircle size={15} />
                        Failed to load findings — check backend connectivity.
                    </div>
                ) : findings.length === 0 && !loading ? (
                    <div className="px-5 py-14 flex flex-col items-center justify-center gap-2.5">
                        <ShieldAlert size={30} className="text-[var(--text-muted)] opacity-40" />
                        <p className="text-[13px] font-bold text-[var(--text-primary)] m-0">No matching findings</p>
                        <p className="text-[12px] text-[var(--text-muted)] m-0">Try adjusting your search, severity or status filter.</p>
                        {filtersActive && (
                            <button type="button" onClick={clearFilters}
                                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] transition-colors cursor-pointer">
                                <FilterX size={13} /> Clear filters
                            </button>
                        )}
                    </div>
                ) : (
                    <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
                        <colgroup>
                            <col style={{ width: '88px' }} />
                            <col />
                            <col className="hidden lg:table-column" style={{ width: '168px' }} />
                            <col className="hidden lg:table-column" style={{ width: '96px' }} />
                            <col className="hidden lg:table-column" style={{ width: '104px' }} />
                        </colgroup>

                        <thead>
                            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                {[
                                    { h: 'Severity',      cls: '' },
                                    { h: 'Vulnerability', cls: '' },
                                    { h: 'Engine',        cls: 'hidden lg:table-cell' },
                                    { h: 'Status',        cls: 'hidden lg:table-cell' },
                                    { h: 'Discovered',    cls: 'hidden lg:table-cell' },
                                ].map(({ h, cls }) => (
                                    <th key={h} className={`px-4 py-2.5 text-left text-[10px] font-black tracking-widest text-[var(--text-muted)] uppercase ${cls}`}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[var(--border-subtle)]">
                            {loading ? (
                                <SkeletonRows />
                            ) : findings.map((f, i) => (
                                <tr
                                    key={f.id}
                                    onClick={() => setSelected(f)}
                                    className="finding-row group cursor-pointer hover:bg-[var(--bg-elevated)]"
                                    style={{ animationDelay: `${i * 30}ms` }}
                                >
                                    <td className="px-4 py-3 align-top">
                                        <SeverityBadge severity={f.severity} />
                                    </td>

                                    <td className="px-4 py-3 align-top min-w-0">
                                        <div
                                            className="text-[13px] font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors duration-150 line-clamp-2 break-words"
                                            title={f.title}
                                        >
                                            {f.title}
                                        </div>
                                        {f.description && (
                                            <div
                                                className="text-[12px] leading-relaxed text-[var(--text-secondary)] mt-1 line-clamp-2 break-words"
                                                title={f.description}
                                            >
                                                {f.description}
                                            </div>
                                        )}
                                        {/* Secondary columns collapse into a meta line below lg */}
                                        <div className="lg:hidden mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                            <EnginePill name={f.tool} />
                                            <StatusBadge status={f.status} />
                                            <span className="text-[11px] text-[var(--text-muted)] font-mono" title={f.created_at}>
                                                {timeAgo(f.created_at)}
                                            </span>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 align-top hidden lg:table-cell">
                                        <EnginePill name={f.tool} />
                                    </td>

                                    <td className="px-4 py-3 align-top hidden lg:table-cell">
                                        <StatusBadge status={f.status} />
                                    </td>

                                    <td className="px-4 py-3 align-top hidden lg:table-cell">
                                        <span className="text-[11px] text-[var(--text-muted)] font-mono whitespace-nowrap" title={f.created_at}>
                                            {timeAgo(f.created_at)}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {/* Footer: accurate range + pager */}
                {!error && total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                            Showing <b className="text-[var(--text-primary)]">{rangeStart}–{rangeEnd}</b> of <b className="text-[var(--text-primary)]">{total}</b>
                        </span>
                        {totalPages > 1 && (
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
                                    Page <b className="text-[var(--text-primary)]">{page + 1}</b> of {totalPages}
                                </span>
                                <button
                                    type="button"
                                    disabled={page === 0 || loading}
                                    onClick={() => setPage(p => p - 1)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer"
                                >
                                    <ChevronLeft size={13} /> Previous
                                </button>
                                <button
                                    type="button"
                                    disabled={page >= totalPages - 1 || loading}
                                    onClick={() => setPage(p => p + 1)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer"
                                >
                                    Next <ChevronRight size={13} />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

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
