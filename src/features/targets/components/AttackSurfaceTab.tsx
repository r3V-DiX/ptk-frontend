'use client';
// src/features/targets/components/AttackSurfaceTab.tsx

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { useAssetIntelligence } from '@/features/targets/intelligence';
import { timeAgo } from '@/lib/utils/time';
import { staggerIn } from '@/lib/animations';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { CodeChip, EmptyColumn } from '@/features/targets/intelligence/AttackSurfaceParts';
import { useToast } from '@/contexts/toast-context';
import { AttackSurfaceHeader } from '@/features/targets/intelligence/AttackSurfaceHeader';
import { PORT_INFO } from '@/features/targets/intelligence/port-info';
import { Fold } from '@/features/targets/intelligence/AttackSurfaceParts';
import { Globe, ArrowRight, ChevronDown, Copy, Wifi, Code2, AlertTriangle } from 'lucide-react';
import {
    HIGH_RISK_PORTS,
    deriveSurfaceFromFindings,
    type SurfaceFinding,
    surfaceFromIntelligence,
    type AttackSurface,
    type OpenPort,
} from './attack-surface-data';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

const EMPTY_SURFACE: AttackSurface = { ports: [], technologies: [], subdomains: [] };

export interface AttackSurfaceTabProps {
    targetId: string;
    /** Groups aggregate child-target findings, which /intelligence does not cover. */
    isGroup?: boolean;
}

/** Group targets: derive from the (aggregated) findings feed. */
function useGroupSurface(targetId: string, enabled: boolean) {
    const [state, setState] = useState<{ surface: AttackSurface; loading: boolean }>({
        surface: EMPTY_SURFACE, loading: enabled,
    });

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;

        const fetchAll = async () => {
            let surface = EMPTY_SURFACE;
            try {
                const all: SurfaceFinding[] = [];
                let offset = 0;
                const limit = 500;
                const MAX_PAGES = 10;

                for (let page = 0; page < MAX_PAGES; page++) {
                    if (cancelled) break;
                    const res = await targetsAPI.getFindings(targetId, { limit, offset });
                    const items = res.items || [];
                    all.push(...items);

                    if (!res.has_more || items.length === 0) break;
                    offset += limit;
                }
                surface = deriveSurfaceFromFindings(all);
            } catch {
                // leave the empty surface; the empty-state copy is shown
            } finally {
                if (!cancelled) setState({ surface, loading: false });
            }
        };

        fetchAll();
        return () => { cancelled = true; };
    }, [targetId, enabled]);

    return state;
}

const CARD = 'w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';

type SortKey = 'port' | 'service' | 'risk';
type SortDir = 'asc' | 'desc';

const SORTS: { key: SortKey; label: string }[] = [
    { key: 'risk', label: 'Risk' },
    { key: 'port', label: 'Port' },
    { key: 'service', label: 'Service' },
];

const COLS = 'grid items-center gap-x-4 grid-cols-[1fr_70px_20px] min-[640px]:grid-cols-[130px_90px_minmax(0,1fr)_20px] min-[1000px]:grid-cols-[180px_110px_minmax(0,1fr)_150px_110px_20px]';

/** Opacity-only entrance, staggered by row (capped so the whole list settles in about 400ms). */
const fadeIn = (i: number): React.CSSProperties => ({
    animation: 'ptk-fade-in 300ms ease-out both',
    animationDelay: `${Math.min(i, 8) * 45}ms`,
});

function SectionCard({ icon, title, count, subtitle, action, children }: {
    icon: React.ReactNode; title: string; count: number; subtitle: string; action?: React.ReactNode; children: React.ReactNode;
}) {
    return (
        <section aria-label={title} className={`${CARD} px-6 pt-5 pb-3.5 max-sm:px-3.5`} style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="grid size-[30px] place-items-center rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)]">{icon}</span>
                    <h3 className="m-0 text-[12.5px] font-bold uppercase tracking-[0.09em] text-[var(--accent-primary)]">{title}</h3>
                    <span className="font-mono text-[11.5px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">{count}</span>
                </div>
                {action}
            </div>
            <p className="m-0 mt-1 mb-3.5 pl-10 text-[13px] text-[var(--text-muted)] max-sm:pl-0">{subtitle}</p>
            {children}
        </section>
    );
}

function HighRiskAlert({ ports }: { ports: OpenPort[] }) {
    if (ports.length === 0) return null;
    const names = ports.map(p => `Port ${p.port} (${safeText(p.service, 40) || 'unknown'})`).join(', ');
    return (
        <div role="alert" className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-4 py-3.5" style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <span aria-hidden="true" className="grid size-[34px] place-items-center rounded-[9px] bg-[var(--bg-card)] text-[var(--sev-critical-text)]"><AlertTriangle size={18} /></span>
            <div className="min-w-[220px] flex-1">
                <b className="block text-sm font-semibold text-[var(--sev-critical-text)]">
                    {ports.length} high-risk port{ports.length !== 1 ? 's' : ''} exposed to the internet
                </b>
                <span className="text-[13px] text-[var(--text-muted)]">{names} can be reached by anyone online.</span>
            </div>
        </div>
    );
}

function PortRow({ p, index, isHighRisk, open, onToggle }: {
    p: OpenPort; index: number; isHighRisk: boolean; open: boolean; onToggle: () => void;
}) {
    const { success } = useToast();
    const info = PORT_INFO[p.port];
    const productVersion = [p.product, p.version].filter(Boolean).join(' ');

    const copyIp = async () => {
        try { await navigator.clipboard.writeText(p.ip); } catch { return; }
        success('Copied', p.ip);
    };

    return (
        <li className="group relative border-t border-[var(--border-subtle)] first:border-t-0 transition-colors hover:bg-[var(--bg-elevated)]" style={fadeIn(index)}>
            <span aria-hidden="true" className={`absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-sm transition-opacity ${isHighRisk ? 'bg-[var(--sev-critical-text)] opacity-100' : 'bg-[var(--accent-primary)] opacity-0 group-hover:opacity-100'}`} />
            {info && (
                <button type="button" aria-expanded={open} aria-label={`Details for port ${p.port}`} onClick={onToggle}
                    className="absolute inset-0 z-0 rounded-[inherit]" />
            )}
            <div className={`${COLS} pointer-events-none relative py-3.5 pr-3.5 pl-[18px]`}>
                <span className="flex flex-wrap items-center gap-2">
                    <span className={`font-mono text-[19px] font-semibold leading-none tabular-nums transition-colors ${isHighRisk ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]'}`}>{p.port}</span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">/{safeText(p.protocol, 12)}</span>
                    {isHighRisk && (
                        <span className="rounded-[7px] border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-2 py-0.5 text-[10.5px] font-bold tracking-[0.07em] text-[var(--sev-critical-text)]">HIGH RISK</span>
                    )}
                </span>
                <span className="min-w-0">
                    <span className="block truncate font-mono text-[13.5px] font-medium text-[var(--text-primary)]">{safeText(p.service, 60) || '—'}</span>
                    {productVersion && <span className="block truncate text-xs text-[var(--text-muted)]">{safeText(productVersion, 80)}</span>}
                </span>
                <span className="hidden min-w-0 truncate text-[13px] text-[var(--text-secondary)] min-[640px]:block">{info?.what ?? '—'}</span>
                <span className="hidden min-[1000px]:block">
                    <button type="button" title="Copy IP" onClick={copyIp}
                        className="pointer-events-auto relative z-10 -mx-1 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 font-mono text-[13px] text-[var(--text-muted)] transition-colors hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]">
                        {safeText(p.ip, 45) || '—'}
                        <Copy size={12} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" />
                    </button>
                </span>
                <span className="hidden whitespace-nowrap text-[13px] text-[var(--text-muted)] min-[640px]:block">{timeAgo(p.first_seen)}</span>
                {info
                    ? <ChevronDown size={14} aria-hidden="true" className={`text-[var(--text-faint)] transition-[transform,color] duration-200 group-hover:text-[var(--accent-primary)] ${open ? 'rotate-180' : ''}`} />
                    : <span />}
            </div>
            {info && (
                <Fold open={open}>
                    <div className="mx-[18px] mb-3.5 grid gap-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-3 text-[13px] text-[var(--text-secondary)] min-[1000px]:grid-cols-2">
                        <div>
                            <b className="mb-0.5 block text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">What it is</b>
                            {info.what}
                        </div>
                        <div>
                            <b className="mb-0.5 block text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">{isHighRisk ? 'What to do' : 'Good to know'}</b>
                            {info.todo}
                        </div>
                    </div>
                </Fold>
            )}
        </li>
    );
}

function PortsSection({ ports }: { ports: OpenPort[] }) {
    const [sortKey, setSortKey] = useState<SortKey>('risk');
    const [sortDir, setSortDir] = useState<SortDir>('desc');
    const [openPorts, setOpenPorts] = useState<ReadonlySet<number>>(new Set());

    const sign = sortDir === 'asc' ? 1 : -1;
    const sorted = [...ports].sort((a, b) => {
        const cmp =
            sortKey === 'port'    ? a.port - b.port :
            sortKey === 'service' ? a.service.localeCompare(b.service) || a.port - b.port :
            Number(HIGH_RISK_PORTS.has(a.port)) - Number(HIGH_RISK_PORTS.has(b.port)) || b.port - a.port;
        return cmp * sign;
    });

    const handleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir(key === 'risk' ? 'desc' : 'asc'); }
    };

    const toggleRow = (port: number) => setOpenPorts(prev => {
        const next = new Set(prev);
        if (!next.delete(port)) next.add(port);
        return next;
    });

    return (
        <SectionCard icon={<Wifi size={16} />} title="Open ports" count={ports.length}
            subtitle="Doors that are open to the internet. Select a row for details.">
            <div role="group" aria-label="Sort ports" className="mb-2.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">Sort</span>
                {SORTS.map(({ key, label }) => {
                    const active = sortKey === key;
                    return (
                        <button key={key} type="button" aria-pressed={active} onClick={() => handleSort(key)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[12.5px] font-semibold transition-colors ${active
                                ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                                : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}`}>
                            {label}
                            {active && <ChevronDown size={12} aria-hidden="true" className={sortDir === 'asc' ? 'rotate-180' : ''} />}
                        </button>
                    );
                })}
            </div>
            <div aria-hidden="true" className={`${COLS} border-b border-[var(--border-subtle)] py-2.5 pr-3.5 pl-[18px] text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]`}>
                <span>Port</span>
                <span>Service</span>
                <span className="hidden min-[640px]:block">What it is</span>
                <span className="hidden min-[1000px]:block">IP</span>
                <span className="hidden min-[640px]:block">First seen</span>
                <span />
            </div>
            <ol className="m-0 list-none p-0">
                {sorted.map((p, i) => (
                    <PortRow key={p.port} p={p} index={i} isHighRisk={HIGH_RISK_PORTS.has(p.port)}
                        open={openPorts.has(p.port)} onToggle={() => toggleRow(p.port)} />
                ))}
            </ol>
        </SectionCard>
    );
}

export function AttackSurfaceTab({ targetId, isGroup = false }: AttackSurfaceTabProps) {
    // Standalone targets share the page-level /intelligence profile (no extra request).
    const intel  = useAssetIntelligence(targetId);
    const group  = useGroupSurface(targetId, isGroup);

    const loading = isGroup ? group.loading : intel.loading;
    const surface = isGroup
        ? group.surface
        : (intel.data ? surfaceFromIntelligence(intel.data.intelligence) : EMPTY_SURFACE);
    const { ports, technologies, subdomains } = surface;

    if (!isGroup && !loading && (intel.error || !intel.data)) {
        return (
            <div style={card({ padding: '40px', textAlign: 'center' })}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontFamily: 'var(--font-sans)' }}>
                    Couldn&apos;t load attack surface data.
                </p>
                <button onClick={intel.refetch} style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    Retry →
                </button>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>
                Building attack surface…
            </div>
        );
    }

    if (ports.length === 0 && subdomains.length === 0 && technologies.length === 0) {
        return (
            <div className={`${CARD} px-6 py-12`} style={staggerIn(0, 'slide-up', 70)}>
                <EmptyColumn
                    icon={<Globe size={24} />}
                    title="No attack surface data yet"
                    hint={<>Run <CodeChip>nmap</CodeChip>, <CodeChip>httpx</CodeChip> or <CodeChip>subfinder</CodeChip>.</>}
                />
            </div>
        );
    }

    const highRiskPorts = ports.filter(p => HIGH_RISK_PORTS.has(p.port));
    const sources = new Set(technologies.map(t => t.source));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, animation: 'ptk-fade-in 240ms ease-out both' }}>
            <AttackSurfaceHeader host={intel.data?.target.host} />
            <HighRiskAlert ports={highRiskPorts} />

            {ports.length > 0 && <PortsSection ports={ports} />}

            {technologies.length > 0 && (
                <SectionCard icon={<Code2 size={16} />} title="Technologies" count={technologies.length}
                    subtitle="The software and settings detected on your site.">
                    <ul className="m-0 flex list-none flex-wrap gap-2 p-0 pb-3">
                        {technologies.map((t, i) => (
                            <li key={`${t.name}@${t.version}`} style={fadeIn(i)}
                                title={`${safeText(t.name, 80)} · detected by ${safeText(t.source, 40)}`}
                                className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 transition-colors hover:border-[var(--accent-primary)]">
                                <i aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-[var(--accent-primary)]" />
                                <span className="text-[13.5px] font-semibold text-[var(--text-primary)] break-words">{safeText(t.name, 80)}</span>
                                {t.version && <span className="font-mono text-[11px] text-[var(--text-muted)]">{safeText(t.version, 40)}</span>}
                            </li>
                        ))}
                    </ul>
                    {sources.size === 1 && (
                        <p className="m-0 mb-2.5 rounded-[10px] bg-[var(--bg-elevated)] px-3 py-2.5 text-[12.5px] text-[var(--text-muted)]">
                            All detected by <b className="font-mono font-medium text-[var(--text-secondary)]">{safeText(technologies[0].source, 40)}</b>
                        </p>
                    )}
                </SectionCard>
            )}

            {subdomains.length > 0 && (
                <SectionCard icon={<Globe size={16} />} title="Subdomains" count={subdomains.length}
                    subtitle="Other addresses found under your domain."
                    action={
                        <Link
                            href={`/dashboard/scans/new?mode=bulk&targets=${encodeURIComponent(subdomains.map(s => s.host).join(','))}`}
                            className="inline-flex items-center gap-1.5 rounded-[9px] bg-[var(--accent-subtle)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--accent-primary)] no-underline transition-colors hover:bg-[var(--accent-primary)] hover:text-white">
                            Bulk scan all <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                    }>
                    <ul className="m-0 list-none p-0">
                        {subdomains.map((s, i) => (
                            <li key={s.host} style={fadeIn(i)}
                                className="group relative grid grid-cols-[auto_1fr_auto] items-center gap-3.5 border-t border-[var(--border-subtle)] px-3.5 py-3 first:border-t-0 transition-colors hover:bg-[var(--bg-elevated)]">
                                <span aria-hidden="true" className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-sm bg-[var(--accent-primary)] opacity-0 transition-opacity group-hover:opacity-100" />
                                <span aria-hidden="true" className="grid size-8 place-items-center rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition-colors group-hover:border-[var(--accent-border)] group-hover:text-[var(--accent-primary)]">
                                    <Globe size={16} />
                                </span>
                                <div className="min-w-0">
                                    <div title={safeText(s.host, 500)} className="font-mono text-sm font-semibold text-[var(--text-primary)] break-words line-clamp-2 transition-colors group-hover:text-[var(--accent-primary)]">
                                        {safeText(s.host, 500)}
                                    </div>
                                    <div className="mt-px text-[12.5px] text-[var(--text-muted)]">subfinder · {timeAgo(s.first_seen)}</div>
                                </div>
                                <Link href={`/dashboard/scans/new?target=${encodeURIComponent(s.host)}`}
                                    aria-label={`Scan ${safeText(s.host, 80)}`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-secondary)] no-underline transition-colors group-hover:border-[var(--accent-border)] group-hover:bg-[var(--accent-subtle)] group-hover:text-[var(--accent-primary)]">
                                    Scan <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </SectionCard>
            )}
        </div>
    );
}
