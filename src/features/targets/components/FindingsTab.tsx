'use client';
// src/features/targets/components/FindingsTab.tsx — Modernized Target Findings Explorer

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ToolPill from '@/components/ui/ToolPill';
import type { Finding } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';
import { Search, X, ShieldAlert, ChevronLeft, ChevronRight, Filter, AlertCircle, Clock } from 'lucide-react';
import { extractApiError } from '@/lib/utils/api-error';

function SeverityBadge({ severity }: { severity: string }) {
    const sev = severity?.toLowerCase() || 'info';
    const cfg: Record<string, { color: string; bg: string; border: string }> = {
        critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
        high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
        medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
        low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
        info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)'     },
    };
    const c = cfg[sev] ?? { color: 'var(--text-muted)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' };
    return (
        <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-mono font-bold tracking-wider uppercase rounded-lg shadow-2xs"
            style={{ color: c.color, backgroundColor: c.bg, border: `1px solid ${c.border}` }}
        >
            {sev}
        </span>
    );
}

const PAGE_SIZE = 25;

export interface FindingsTabProps {
    targetId: string;
}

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
        setLoading(true);
        setError(false);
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
            const msg = extractApiError(e, 'Failed to update finding status');
            return { success: false, error: msg };
        }
    };

    const totalPages = Math.ceil(total / PAGE_SIZE);

    return (
        <div className="flex flex-col gap-4 font-sans animate-fadeIn">
            {/* Filter Control Bar */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col gap-3">
                {/* Search & Status Row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1">
                        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') fetchFindings(0, severityF, statusF, e.currentTarget.value);
                                if (e.key === 'Escape') { setSearch(''); fetchFindings(0, severityF, statusF, ''); }
                            }}
                            placeholder="Search findings by vulnerability name, path, or CVE..."
                            className="w-full h-10 pl-10 pr-9 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all shadow-2xs"
                        />
                        {search && (
                            <button
                                onClick={() => { setSearch(''); fetchFindings(0, severityF, statusF, ''); }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    {/* Status Pill Group */}
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs overflow-x-auto">
                        {[
                            { id: 'open', label: 'Open' },
                            { id: 'fixed', label: 'Fixed' },
                            { id: 'accepted_risk', label: 'Accepted' },
                            { id: 'false_positive', label: 'FP' },
                            { id: '', label: 'All Statuses' },
                        ].map(s => {
                            const active = statusF === s.id;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => { setStatusF(s.id); fetchFindings(0, severityF, s.id, search); }}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                        active
                                            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-strong)]'
                                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    {s.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Severity Pills & Counter */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mr-1 flex items-center gap-1">
                            <Filter size={12} />
                            <span>Severity:</span>
                        </span>
                        {[
                            { id: '', label: 'All Severities' },
                            { id: 'critical', label: 'Critical', color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)' },
                            { id: 'high', label: 'High', color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)' },
                            { id: 'medium', label: 'Medium', color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)' },
                            { id: 'low', label: 'Low', color: 'var(--sev-low-text)', bg: 'var(--sev-low-bg)' },
                            { id: 'info', label: 'Info', color: 'var(--sev-info-text)', bg: 'var(--sev-info-bg)' },
                        ].map(s => {
                            const active = severityF === s.id;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => { setSeverityF(s.id); fetchFindings(0, s.id, statusF, search); }}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                        active
                                            ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                                            : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                                    }`}
                                >
                                    {s.color && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: active ? 'white' : s.color }} />}
                                    <span>{s.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] self-end sm:self-center font-mono">
                        <span className="font-bold text-[var(--text-primary)]">{total}</span>
                        <span>{total === 1 ? 'finding' : 'findings'} loaded</span>
                    </div>
                </div>
            </div>

            {/* Findings Table Card */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-xs text-[var(--text-muted)] flex flex-col items-center justify-center gap-2">
                        <span className="w-5 h-5 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
                        <span>Querying target vulnerabilities…</span>
                    </div>
                ) : error ? (
                    <div className="p-8 text-center text-xs text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] flex items-center justify-center gap-2">
                        <AlertCircle size={15} />
                        <span>Failed to load findings — check backend connectivity.</span>
                    </div>
                ) : findings.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                        <ShieldAlert size={32} className="text-[var(--text-muted)] opacity-50 mb-1" />
                        <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">No Matching Findings</h3>
                        <p className="text-xs text-[var(--text-muted)] m-0">No security issues found matching your active filter criteria.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                    <th className="px-5 py-3 text-left text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">SEV</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">VULNERABILITY &amp; DETAILS</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">SCAN ENGINE</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">STATUS</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">DISCOVERED</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)]">
                                {findings.map(f => (
                                    <tr
                                        key={f.id}
                                        onClick={() => setSelected(f)}
                                        className="hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
                                    >
                                        <td className="px-5 py-3 whitespace-nowrap align-middle">
                                            <SeverityBadge severity={f.severity} />
                                        </td>
                                        <td className="px-5 py-3 max-w-md">
                                            <div className="font-semibold text-sm text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors truncate">
                                                {f.title}
                                            </div>
                                            {f.description && (
                                                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate max-w-md">
                                                    {f.description}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-3 whitespace-nowrap align-middle">
                                            <ToolPill name={f.tool} />
                                        </td>
                                        <td className="px-5 py-3 whitespace-nowrap align-middle">
                                            <span className={`font-mono font-bold text-[11px] uppercase ${
                                                f.status === 'open' ? 'text-[var(--sev-medium-text)]' : f.status === 'fixed' ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'
                                            }`}>
                                                {f.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-[11px] text-[var(--text-muted)] whitespace-nowrap align-middle">
                                            <div className="flex items-center gap-1.5">
                                                <Clock size={12} className="opacity-60" />
                                                <span>{timeAgo(f.created_at)}</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
                        <button
                            disabled={page === 0}
                            onClick={() => fetchFindings(page - 1)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                        >
                            <ChevronLeft size={13} />
                            <span>Previous</span>
                        </button>
                        <span className="text-xs font-mono text-[var(--text-muted)]">
                            Page {page + 1} of {totalPages}
                        </span>
                        <button
                            disabled={page >= totalPages - 1}
                            onClick={() => fetchFindings(page + 1)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-default)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                        >
                            <span>Next</span>
                            <ChevronRight size={13} />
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
