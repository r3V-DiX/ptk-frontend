'use client';
// src/features/targets/components/asm/AsmEndpointsSection.tsx

import React, { useState, useMemo } from 'react';
import { useToast } from '@/contexts/toast-context';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { timeAgo } from '@/lib/utils/time';
import type { DiscoveredEndpoint } from '../attack-surface-data';
import { Search, Copy, Check, Route, ExternalLink, ChevronLeft, ChevronRight, ShieldCheck, ShieldAlert } from 'lucide-react';

const CARD = 'w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';

const fadeIn = (i: number): React.CSSProperties => ({
    animation: 'ptk-fade-in 300ms ease-out both',
    animationDelay: `${Math.min(i, 8) * 35}ms`,
});

export interface AsmEndpointsSectionProps {
    endpoints: DiscoveredEndpoint[];
}

type FilterStatus = 'all' | 'exposed' | 'protected';

const PAGE_SIZE = 20;

export function AsmEndpointsSection({ endpoints }: AsmEndpointsSectionProps) {
    const { success } = useToast();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<FilterStatus>('all');
    const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
    const [page, setPage] = useState(0);

    const exposedCount = useMemo(
        () => endpoints.filter(e => e.is_exposed || (e.status_code >= 200 && e.status_code < 300)).length,
        [endpoints]
    );
    const protectedCount = endpoints.length - exposedCount;

    const filtered = useMemo(() => {
        let list = endpoints;
        if (filter === 'exposed') {
            list = list.filter(e => e.is_exposed || (e.status_code >= 200 && e.status_code < 300));
        } else if (filter === 'protected') {
            list = list.filter(e => !(e.is_exposed || (e.status_code >= 200 && e.status_code < 300)));
        }

        if (search.trim()) {
            const q = search.toLowerCase().trim();
            list = list.filter(e =>
                e.endpoint.toLowerCase().includes(q) ||
                e.source_script.toLowerCase().includes(q)
            );
        }

        return list;
    }, [endpoints, filter, search]);

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
    const paginated = useMemo(
        () => filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
        [filtered, page]
    );

    const copyToClipboard = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedUrl(text);
            success('Copied to clipboard', text);
            setTimeout(() => setCopiedUrl(null), 2000);
        } catch {
            // ignore clipboard errors
        }
    };

    if (endpoints.length === 0) return null;

    return (
        <section
            aria-label="Discovered API & Client Endpoints"
            className={`${CARD} px-6 pt-5 pb-4 max-sm:px-3.5`}
            style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        className="grid size-[30px] place-items-center rounded-[9px] bg-teal-500/10 text-teal-400">
                        <Route size={16} />
                    </span>
                    <h3 className="m-0 text-[12.5px] font-bold uppercase tracking-[0.09em] text-teal-400">
                        API & Client Endpoints
                    </h3>
                    <span className="font-mono text-[11.5px] font-semibold px-2 py-px rounded-full bg-teal-500/10 text-teal-400">
                        {endpoints.length}
                    </span>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 text-xs">
                    <button
                        type="button"
                        onClick={() => { setFilter('all'); setPage(0); }}
                        className={`px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                            filter === 'all'
                                ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] font-semibold'
                                : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}>
                        All ({endpoints.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => { setFilter('exposed'); setPage(0); }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                            filter === 'exposed'
                                ? 'bg-amber-500/15 border-amber-500/30 text-amber-400 font-semibold'
                                : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}>
                        <ShieldAlert size={12} />
                        Exposed ({exposedCount})
                    </button>
                    <button
                        type="button"
                        onClick={() => { setFilter('protected'); setPage(0); }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                            filter === 'protected'
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 font-semibold'
                                : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}>
                        <ShieldCheck size={12} />
                        Protected / Other ({protectedCount})
                    </button>
                </div>
            </div>

            <p className="m-0 mt-1 mb-3.5 pl-10 text-[13px] text-[var(--text-muted)] max-sm:pl-0">
                Hidden routes, REST endpoints, and API paths discovered inside client-side JavaScript bundles and sourcemaps.
            </p>

            {/* Search Box */}
            <div className="mb-3.5 relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                    type="text"
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(0); }}
                    placeholder="Search routes or source scripts..."
                    className="w-full bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg pl-9 pr-4 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                />
            </div>

            {/* Endpoints Table / List */}
            {filtered.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                    No matching endpoints found for &ldquo;{search}&rdquo;.
                </div>
            ) : (
                <div className="overflow-x-auto border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-card)]">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead>
                            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                <th className="py-2.5 px-3.5">Method</th>
                                <th className="py-2.5 px-3.5">Discovered Endpoint</th>
                                <th className="py-2.5 px-3.5">Status</th>
                                <th className="py-2.5 px-3.5 hidden min-[768px]:table-cell">Source Script</th>
                                <th className="py-2.5 px-3.5 hidden min-[900px]:table-cell">Discovered</th>
                                <th className="py-2.5 px-3.5 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                            {paginated.map((ep, i) => {
                                const isExposed = ep.is_exposed || (ep.status_code >= 200 && ep.status_code < 300);
                                const isProbed = ep.status_code > 0;
                                const scriptBasename = ep.source_script
                                    ? ep.source_script.split('/').pop()?.split('?')[0] || ep.source_script
                                    : '—';

                                return (
                                    <tr
                                        key={`${ep.endpoint}-${i}`}
                                        style={fadeIn(i)}
                                        className="group hover:bg-[var(--bg-elevated)] transition-colors">
                                        {/* Method */}
                                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                                            <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                                                {ep.method || 'GET'}
                                            </span>
                                        </td>

                                        {/* Route */}
                                        <td className="py-2.5 px-3.5 font-mono text-[12px] text-[var(--text-primary)] font-medium max-w-[320px] truncate" title={ep.endpoint}>
                                            <span className="group-hover:text-[var(--accent-primary)] transition-colors">
                                                {ep.endpoint}
                                            </span>
                                        </td>

                                        {/* Status */}
                                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                                            {isProbed ? (
                                                <span className={`inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded-full border ${
                                                    isExposed
                                                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 font-semibold'
                                                        : ep.status_code === 401 || ep.status_code === 403
                                                        ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                                                        : 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400'
                                                }`}>
                                                    {isExposed && <ShieldAlert size={11} />}
                                                    {ep.status_code} {isExposed ? 'Exposed' : 'Restricted'}
                                                </span>
                                            ) : (
                                                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                                    Discovered
                                                </span>
                                            )}
                                        </td>

                                        {/* Source Script */}
                                        <td className="py-2.5 px-3.5 text-[var(--text-muted)] hidden min-[768px]:table-cell max-w-[200px] truncate" title={ep.source_script || ''}>
                                            <span className="font-mono text-[11px]">
                                                {safeText(scriptBasename, 40)}
                                            </span>
                                        </td>

                                        {/* Discovered / First Seen */}
                                        <td className="py-2.5 px-3.5 text-[var(--text-muted)] hidden min-[900px]:table-cell whitespace-nowrap">
                                            {ep.first_seen ? timeAgo(ep.first_seen) : '—'}
                                        </td>

                                        {/* Copy Action */}
                                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => copyToClipboard(ep.endpoint)}
                                                title="Copy endpoint route"
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors">
                                                {copiedUrl === ep.endpoint ? (
                                                    <Check size={12} className="text-emerald-400" />
                                                ) : (
                                                    <Copy size={12} />
                                                )}
                                                <span className="text-[10px]">Copy</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>
                        Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            disabled={page === 0}
                            onClick={() => setPage(p => p - 1)}
                            className="p-1 rounded border border-[var(--border-default)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-elevated)] transition-colors">
                            <ChevronLeft size={14} />
                        </button>
                        <span className="px-2 font-mono text-[11px]">
                            {page + 1} / {totalPages}
                        </span>
                        <button
                            type="button"
                            disabled={page >= totalPages - 1}
                            onClick={() => setPage(p => p + 1)}
                            className="p-1 rounded border border-[var(--border-default)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-elevated)] transition-colors">
                            <ChevronRight size={14} />
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
