'use client';
// AssetExposurePanel.tsx — Phase 4: Exposure Analysis
// Open Ports, Subdomains and the high-risk alert.
//
// Layout: the root is `display: contents`, so the alert, the Open Ports column and the
// Subdomains column become direct children of the parent "Attack surface" grid, next to the
// Technology column. The alert uses `order: -1` + a full-row span to sit above the columns.

import React, { useState } from 'react';
import Link from 'next/link';
import { Wifi, Globe, AlertTriangle, ChevronDown, ArrowRight } from 'lucide-react';
import { timeAgo } from '@/lib/utils/time';
import { useToast } from '@/contexts/toast-context';
import { ColumnHead, EmptyByScan, Fold, columnClass } from './AttackSurfaceParts';
import { normalizeSubdomains } from '@/features/targets/components/attack-surface-data';
import { PORT_INFO } from './port-info';
import { safeText } from './safe-text';
import type { IntelOpenPort, IntelSubdomain, IntelligenceData } from './types';

type SortKey = 'port' | 'service' | 'risk';
type SortDir = 'asc' | 'desc';

const SUBDOMAIN_PREVIEW = 5;

const linkBtn = 'rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-subtle)]';
const rowClass = 'min-w-0 rounded-[10px] transition-colors hover:bg-[var(--bg-elevated)]';

const CMP: Record<SortKey, (a: IntelOpenPort, b: IntelOpenPort) => number> = {
    port:    (a, b) => a.port - b.port,
    service: (a, b) => (a.service ?? '').localeCompare(b.service ?? '') || a.port - b.port,
    risk:    (a, b) => Number(a.high_risk) - Number(b.high_risk) || a.port - b.port,
};

// ── High-risk alert ───────────────────────────────────────────────────────────

function HighRiskAlert({ intel }: { intel: IntelligenceData }) {
    const bad = intel.high_risk_ports;
    if (bad.length === 0) return null;

    const total = intel.open_ports.length;
    const names = bad.map(p => `Port ${p.port} (${safeText(p.service, 40) || 'unknown'})`).join(', ');
    return (
        <div role="alert" style={{ order: -1, gridColumn: '1 / -1' }}
            className="mx-3.5 mt-2 mb-1.5 flex flex-wrap items-center gap-4 rounded-xl border border-[var(--sev-high-border)] bg-[var(--sev-high-bg)] px-4 py-3.5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[var(--bg-card)] text-[var(--sev-high-text)]">
                <AlertTriangle size={18} />
            </span>
            <div className="min-w-[220px] flex-1">
                <b className="block text-sm font-semibold text-[var(--sev-high-text)]">
                    {bad.length} high-risk port{bad.length !== 1 ? 's' : ''} exposed to the internet
                </b>
                <span className="text-[13px] text-[var(--text-secondary)]">{names} can be reached by anyone online.</span>
            </div>
            <div className="flex min-w-[140px] flex-col gap-1.5">
                <div role="img" aria-label={`${bad.length} of ${total} open ports are high risk`} className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-card)]">
                    <div className="h-full rounded-full bg-[var(--sev-high-text)]" style={{ width: `${(bad.length / total) * 100}%` }} />
                </div>
                <small className="text-[11px] text-[var(--text-muted)]">{bad.length} of {total} open ports</small>
            </div>
        </div>
    );
}

// ── Ports column ──────────────────────────────────────────────────────────────

const SORT_LABELS: { key: SortKey; label: string }[] = [
    { key: 'port',    label: 'Port'    },
    { key: 'service', label: 'Service' },
    { key: 'risk',    label: 'Risk'    },
];

function PortRow({ p, open, onToggle }: { p: IntelOpenPort; open: boolean; onToggle: () => void }) {
    const { success } = useToast();
    const info = PORT_INFO[p.port];

    const copyIp = async () => {
        try { await navigator.clipboard.writeText(p.ip); } catch { return; }
        success('Copied', p.ip);
    };

    const head = (
        <>
            <span className={`min-w-[52px] font-mono text-[21px] font-semibold leading-none tabular-nums ${p.high_risk ? 'text-[var(--sev-high-text)]' : 'text-[var(--text-primary)]'}`}>{p.port}</span>
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 font-mono text-[10.5px] font-semibold uppercase text-[var(--text-muted)]">{safeText(p.protocol, 12)}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--text-primary)]">{safeText(p.service, 60) || '—'}</span>
            {p.high_risk && (
                <span className="shrink-0 rounded-[7px] border border-[var(--sev-high-border)] bg-[var(--sev-high-bg)] px-2 py-0.5 text-[10.5px] font-bold tracking-[0.07em] text-[var(--sev-high-text)]">HIGH RISK</span>
            )}
            {info && <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-[var(--text-faint)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />}
        </>
    );
    const headClass = 'flex w-full items-center gap-3 rounded-[10px] py-2.5 pr-3 pl-4 text-left';

    return (
        <li className={`${rowClass} relative`}>
            <span aria-hidden="true" className={`absolute top-3 bottom-3 left-0 w-[3px] rounded-sm ${p.high_risk ? 'bg-[var(--sev-high-text)]' : 'bg-[var(--border-default)]'}`} />
            {info
                ? <button type="button" aria-expanded={open} onClick={onToggle} className={headClass}>{head}</button>
                : <div className={headClass}>{head}</div>}
            <div className="flex items-center gap-2 pr-3 pb-2.5 pl-[84px] text-xs text-[var(--text-muted)]">
                <button type="button" title="Copy IP" onClick={copyIp}
                    className="-mx-1 rounded-[5px] px-1 font-mono transition-colors hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]">
                    {safeText(p.ip, 45) || '—'}
                </button>
                <span aria-hidden="true">·</span>
                <span>{timeAgo(p.first_seen)}</span>
            </div>
            {info && (
                <Fold open={open}>
                    <div className="mr-3 mb-3 ml-[84px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-3 text-[13px] text-[var(--text-secondary)]">
                        <b className="mb-0.5 block text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">What it is</b>
                        <p className="m-0">{info.what}</p>
                        <b className="mt-2.5 mb-0.5 block text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">{p.high_risk ? 'What to do' : 'Good to know'}</b>
                        <p className="m-0">{info.todo}</p>
                    </div>
                </Fold>
            )}
        </li>
    );
}

function PortsPanel({ ports, toolsUsed }: { ports: IntelOpenPort[]; toolsUsed?: string[] }) {
    const [sortKey, setSortKey] = useState<SortKey>('risk');
    const [sortDir, setSortDir] = useState<SortDir>('desc');
    const [showAll, setShowAll] = useState(false);
    const [openPorts, setOpenPorts] = useState<ReadonlySet<number>>(new Set());

    const sorted = [...ports].sort((a, b) => CMP[sortKey](a, b) * (sortDir === 'asc' ? 1 : -1));
    const visible = showAll ? sorted : sorted.slice(0, 20);

    const handleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir(key === 'risk' ? 'desc' : 'asc'); }
    };

    const toggleRow = (port: number) => setOpenPorts(prev => {
        const next = new Set(prev);
        if (!next.delete(port)) next.add(port);
        return next;
    });

    const head = (
        <ColumnHead icon={<Wifi size={15} />} title="Open ports" count={ports.length}
            subtitle="Doors that are open to the internet. Select a row for details." />
    );

    if (!ports.length) return (
        <section aria-label="Open ports" className={columnClass(true)}>
            {head}
            <EmptyByScan icon={<Wifi size={24} />} noun="open ports" tools={['nmap']} toolsUsed={toolsUsed} />
        </section>
    );

    return (
        <section aria-label="Open ports" className={columnClass(true)}>
            {head}

            <div role="group" aria-label="Sort ports" className="mb-2.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">Sort</span>
                {SORT_LABELS.map(({ key, label }) => {
                    const active = sortKey === key;
                    return (
                        <button key={key} type="button" onClick={() => handleSort(key)} aria-pressed={active}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${active
                                ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                                : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}`}>
                            {label}
                            {active && <ChevronDown size={12} aria-hidden="true" className={sortDir === 'asc' ? 'rotate-180' : ''} />}
                        </button>
                    );
                })}
            </div>

            <ul className="m-0 grid max-h-[420px] list-none gap-0.5 overflow-y-auto p-0">
                {visible.map(p => (
                    <PortRow key={p.port} p={p} open={openPorts.has(p.port)} onToggle={() => toggleRow(p.port)} />
                ))}
            </ul>

            {ports.length > 20 && (
                <div className="pt-2 text-center">
                    <button type="button" onClick={() => setShowAll(s => !s)} className={linkBtn}>
                        {showAll ? 'Show fewer' : `Show all ${ports.length} ports`}
                    </button>
                </div>
            )}
        </section>
    );
}

// ── Subdomains column ─────────────────────────────────────────────────────────

function SubdomainsPanel({ subdomains: rawSubdomains, toolsUsed }: { subdomains: IntelSubdomain[]; toolsUsed?: string[] }) {
    const [showAll, setShowAll] = useState(false);
    // Real hostnames only (some scanners store a descriptive sentence as the "host").
    const subdomains = normalizeSubdomains(rawSubdomains);
    const visible = showAll ? subdomains : subdomains.slice(0, SUBDOMAIN_PREVIEW);

    return (
        <section aria-label="Subdomains" className={columnClass(true)}>
            <ColumnHead
                icon={<Globe size={15} />} title="Subdomains" count={subdomains.length}
                subtitle="Other addresses found under your domain."
                action={subdomains.length > 1 ? (
                    <Link
                        href={`/dashboard/scans/new?targets=${encodeURIComponent(subdomains.map(s => s.host).join(','))}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-[13px] font-semibold text-[var(--accent-primary)] no-underline transition-colors hover:bg-[var(--accent-subtle)]">
                        Bulk scan <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                ) : undefined}
            />

            {subdomains.length === 0 ? (
                <EmptyByScan icon={<Globe size={24} />} noun="subdomains" tools={['subfinder']} toolsUsed={toolsUsed} />
            ) : (
                <>
                    <ul className="m-0 grid max-h-[420px] list-none gap-0.5 overflow-y-auto p-0">
                        {visible.map(s => (
                            <li key={s.host} className={`${rowClass} group grid grid-cols-[auto_1fr_auto] items-center gap-3 px-3 py-2.5`}>
                                <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition-colors group-hover:border-[var(--accent-border)] group-hover:text-[var(--accent-primary)]">
                                    <Globe size={16} />
                                </span>
                                <div className="min-w-0">
                                    <div title={safeText(s.host)} className="truncate font-mono text-[13.5px] font-semibold text-[var(--text-primary)]">{safeText(s.host)}</div>
                                    <div className="mt-px text-xs text-[var(--text-muted)]">subfinder · {timeAgo(s.first_seen)}</div>
                                </div>
                                <Link href={`/dashboard/scans/new?target=${encodeURIComponent(s.host)}`}
                                    aria-label={`Scan ${safeText(s.host)}`}
                                    className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)] no-underline transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white">
                                    scan
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {subdomains.length > SUBDOMAIN_PREVIEW && (
                        <div className="pt-2 text-center">
                            <button type="button" onClick={() => setShowAll(v => !v)} className={linkBtn}>
                                {showAll ? 'Show fewer' : `Show all ${subdomains.length} subdomains`}
                            </button>
                        </div>
                    )}
                    <p className="m-0 mt-2 px-3 text-xs text-[var(--text-muted)]">Scan a subdomain to check it for open ports and technology.</p>
                </>
            )}
        </section>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    intelligence: IntelligenceData;
    /** Tools seen in the recent scans — lets empty states say "ran, found nothing" vs "not scanned yet". */
    toolsUsed?: string[];
}

export function AssetExposurePanel({ intelligence, toolsUsed }: Props) {
    return (
        <div style={{ display: 'contents' }}>
            <HighRiskAlert intel={intelligence} />
            <PortsPanel ports={intelligence.open_ports} toolsUsed={toolsUsed} />
            <SubdomainsPanel subdomains={intelligence.subdomains} toolsUsed={toolsUsed} />
        </div>
    );
}
