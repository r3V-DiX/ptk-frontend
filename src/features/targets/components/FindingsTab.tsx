'use client';
// src/features/targets/components/FindingsTab.tsx

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ToolPill from '@/components/ui/ToolPill';
import type { Finding } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';
import { Search, X, ShieldAlert, ChevronLeft, ChevronRight, Filter, AlertCircle, Clock } from 'lucide-react';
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
                    <td className="px-4 py-3"><div className="ptk-skeleton h-5 w-24 rounded-md" /></td>
                    <td className="px-4 py-3"><div className="ptk-skeleton h-5 w-14 rounded-md" /></td>
                    <td className="px-4 py-3"><div className="ptk-skeleton h-4 w-16 rounded" /></td>
                </tr>
            ))}
        </>
    );
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 25;

export interface FindingsTabProps { targetId: string }

// ─── Main component ───────────────────────────────────────────────────────────

export function FindingsTab({ targetId }: FindingsTabProps) {
    const [findings,  setFindings]  = useState<Finding[]>([]);
    const [loading,   setLoading]   = useState(true);
    const [error,     setError]     = useState(false);
    const [total,     setTotal]     = useState(0);
    const [page,      setPage]      = useState(0);
    const [severityF, setSeverityF] = useState('');
    const [statusF,   setStatusF]   = useState('open');
    const [search,    setSearch]    = useState('');
    const [selected,  setSelected]  = useState<Finding | null>(null);
    const reqIdRef = useRef(0);

    const fetchFindings = useCallback(async (pg = 0, sev = severityF, stat = statusF, q = search) => {
        const reqId = ++reqIdRef.current;
        setLoading(true); setError(false);
        try {
            const params: Record<string, string | number> = { limit: PAGE_SIZE, offset: pg * PAGE_SIZE };
            if (sev)  params.severity = sev;
            if (stat) params.status   = stat;
            if (q)    params.search   = q;
            const res = await ptkClient.get(`/api/v2/targets/${targetId}/findings`, { params });
            if (reqId !== reqIdRef.current) return;
            setFindings(res.data?.items ?? res.data?.findings ?? []);
            setTotal(res.data?.total ?? 0);
            setPage(pg);
        } catch {
            if (reqId === reqIdRef.current) setError(true);
        } finally {
            if (reqId === reqIdRef.current) setLoading(false);
        }
    }, [targetId, severityF, statusF, search]);

    useEffect(() => { fetchFindings(0); }, [targetId]);

    const handleStatusChange = async (id: string, status: Finding['status']) => {
        try {
            await ptkClient.patch(`/api/v2/findings/${id}`, { status });
            setFindings(prev => prev.map(f => f.id === id ? { ...f, status } : f));
            if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : null);
            return { success: true };
        } catch (e: unknown) {
            return { success: false, error: extractApiError(e, 'Failed to update finding status') };
        }
    };

    const totalPages = Math.ceil(total / PAGE_SIZE);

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
                .finding-row {
                    transition: background-color 0.15s ease, box-shadow 0.15s ease;
                }
                .finding-row:hover .row-accent {
                    opacity: 1;
                }
                .row-accent {
                    opacity: 0;
                    transition: opacity 0.15s ease;
                }
            `}</style>

            {/* ── Filter bar ── */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    {/* Search */}
                    <div className="relative flex-1">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') fetchFindings(0, severityF, statusF, e.currentTarget.value);
                                if (e.key === 'Escape') { setSearch(''); fetchFindings(0, severityF, statusF, ''); }
                            }}
                            placeholder="Search findings by vulnerability name, path, or CVE..."
                            className="w-full h-9 pl-9 pr-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors duration-150"
                        />
                        {search && (
                            <button onClick={() => { setSearch(''); fetchFindings(0, severityF, statusF, ''); }}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                                <X size={12} />
                            </button>
                        )}
                    </div>

                    {/* Status pills */}
                    <div className="flex items-center gap-0.5 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0">
                        {[
                            { id: 'open',          label: 'Open'     },
                            { id: 'fixed',         label: 'Fixed'    },
                            { id: 'accepted_risk', label: 'Accepted' },
                            { id: 'false_positive',label: 'FP'       },
                            { id: '',              label: 'All'      },
                        ].map(s => (
                            <button key={s.id} type="button"
                                onClick={() => { setStatusF(s.id); fetchFindings(0, severityF, s.id, search); }}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                                    statusF === s.id
                                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm border border-[var(--border-default)]'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                }`}>
                                {s.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Severity + count */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] flex items-center gap-1 mr-0.5">
                            <Filter size={11} /> Severity:
                        </span>
                        {[
                            { id: '', label: 'All Severities' },
                            { id: 'critical', label: 'Critical', color: 'var(--sev-critical-text)', dot: 'var(--sev-critical)' },
                            { id: 'high',     label: 'High',     color: 'var(--sev-high-text)',     dot: 'var(--sev-high)'     },
                            { id: 'medium',   label: 'Medium',   color: 'var(--sev-medium-text)',   dot: 'var(--sev-medium)'   },
                            { id: 'low',      label: 'Low',      color: 'var(--sev-low-text)',      dot: 'var(--sev-low)'      },
                            { id: 'info',     label: 'Info',     color: 'var(--sev-info-text)',     dot: 'var(--sev-info)'     },
                        ].map(s => {
                            const active = severityF === s.id;
                            return (
                                <button key={s.id} type="button"
                                    onClick={() => { setSeverityF(s.id); fetchFindings(0, s.id, statusF, search); }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-all duration-150 cursor-pointer ${
                                        active
                                            ? 'bg-[var(--accent-primary)] text-white'
                                            : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                                    }`}>
                                    {s.dot && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: active ? 'rgba(255,255,255,0.7)' : s.dot }} />}
                                    {s.label}
                                </button>
                            );
                        })}
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                        <b className="text-[var(--text-primary)]">{total}</b> {total === 1 ? 'finding' : 'findings'} loaded
                    </span>
                </div>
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
                        <p className="text-[12px] text-[var(--text-muted)] m-0">Try adjusting your severity or status filter.</p>
                    </div>
                ) : (
                    <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
                        <colgroup>
                            <col style={{ width: '76px' }} />
                            <col />                          {/* flex — takes all remaining */}
                            <col style={{ width: '190px' }} />
                            <col style={{ width: '82px' }} />
                            <col style={{ width: '108px' }} />
                        </colgroup>

                        <thead>
                            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                {['SEV', 'VULNERABILITY & DETAILS', 'SCAN ENGINE', 'STATUS', 'DISCOVERED'].map(h => (
                                    <th key={h} className="px-4 py-2.5 text-left text-[9px] font-black tracking-widest text-[var(--text-muted)] uppercase">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[var(--border-subtle)]">
                            {loading ? (
                                <SkeletonRows />
                            ) : findings.map((f, i) => {
                                const sev = f.severity?.toLowerCase() || 'info';
                                const accentColor = SEV_CFG[sev]?.dot ?? 'var(--border-strong)';
                                return (
                                    <tr
                                        key={f.id}
                                        onClick={() => setSelected(f)}
                                        className="finding-row group cursor-pointer hover:bg-[var(--bg-elevated)] relative"
                                        style={{ animationDelay: `${i * 30}ms` }}
                                    >
                                        {/* Severity col */}
                                        <td className="px-4 py-3 align-middle relative">
                                            {/* hover accent stripe */}
                                            <span
                                                className="row-accent absolute left-0 top-0 bottom-0 w-0.5 rounded-r-sm"
                                                style={{ backgroundColor: accentColor }}
                                            />
                                            <SeverityBadge severity={f.severity} />
                                        </td>

                                        {/* Title + description */}
                                        <td className="px-4 py-3 align-middle min-w-0">
                                            <div
                                                className="text-[13px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors duration-150 truncate"
                                                title={f.title}
                                            >
                                                {f.title}
                                            </div>
                                            {f.description && (
                                                <div
                                                    className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate"
                                                    title={f.description}
                                                >
                                                    {f.description}
                                                </div>
                                            )}
                                        </td>

                                        {/* Scan engine */}
                                        <td className="px-4 py-3 align-middle">
                                            <div className="truncate"><ToolPill name={f.tool} /></div>
                                        </td>

                                        {/* Status */}
                                        <td className="px-4 py-3 align-middle">
                                            <StatusBadge status={f.status} />
                                        </td>

                                        {/* Discovered */}
                                        <td className="px-4 py-3 align-middle">
                                            <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)] font-mono whitespace-nowrap">
                                                <Clock size={11} className="shrink-0 opacity-50" />
                                                <span title={f.created_at}>{timeAgo(f.created_at)}</span>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
                        <button
                            disabled={page === 0}
                            onClick={() => fetchFindings(page - 1)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer"
                        >
                            <ChevronLeft size={13} /> Previous
                        </button>
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                            Page <b className="text-[var(--text-primary)]">{page + 1}</b> of {totalPages}
                        </span>
                        <button
                            disabled={page >= totalPages - 1}
                            onClick={() => fetchFindings(page + 1)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer"
                        >
                            Next <ChevronRight size={13} />
                        </button>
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
