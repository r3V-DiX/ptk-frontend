'use client';
// src/features/targets/components/asm/AsmPortsSection.tsx

import React, { useState, useMemo } from 'react';
import { useToast } from '@/contexts/toast-context';
import { PORT_INFO } from '@/features/targets/intelligence/port-info';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { timeAgo } from '@/lib/utils/time';
import { HIGH_RISK_PORTS, type OpenPort } from '../attack-surface-data';
import { Server, AlertTriangle, Copy, ChevronDown } from 'lucide-react';

const CARD = 'w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';
const COLS = 'grid items-center gap-x-4 grid-cols-[1fr_70px_20px] min-[640px]:grid-cols-[130px_90px_minmax(0,1fr)_20px] min-[1000px]:grid-cols-[180px_110px_minmax(0,1fr)_150px_110px_20px]';

type SortKey = 'port' | 'service' | 'risk';

const fadeIn = (i: number): React.CSSProperties => ({
    animation: 'ptk-fade-in 300ms ease-out both',
    animationDelay: `${Math.min(i, 8) * 45}ms`,
});

export function HighRiskAlert({ ports }: { ports: OpenPort[] }) {
    if (ports.length === 0) return null;
    const names = ports.map(p => `Port ${p.port} (${safeText(p.service, 40) || 'unknown'})`).join(', ');
    return (
        <div
            role="alert"
            className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-4 py-3.5"
            style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <span
                aria-hidden="true"
                className="grid size-[34px] place-items-center rounded-[9px] bg-[var(--bg-card)] text-[var(--sev-critical-text)]">
                <AlertTriangle size={18} />
            </span>
            <div className="min-w-[220px] flex-1">
                <b className="block text-sm font-semibold text-[var(--sev-critical-text)]">
                    {ports.length} high-risk port{ports.length !== 1 ? 's' : ''} exposed to the internet
                </b>
                <span className="text-[13px] text-[var(--text-muted)]">{names} can be reached by anyone online.</span>
            </div>
        </div>
    );
}

function PortRow({
    p,
    index,
    isHighRisk,
    open,
    onToggle,
}: {
    p: OpenPort;
    index: number;
    isHighRisk: boolean;
    open: boolean;
    onToggle: () => void;
}) {
    const { success } = useToast();
    const info = PORT_INFO[p.port];
    const productVersion = [p.product, p.version].filter(Boolean).join(' ');

    const copyIp = async () => {
        try {
            await navigator.clipboard.writeText(p.ip);
        } catch {
            return;
        }
        success('Copied', p.ip);
    };

    return (
        <li
            className="group relative border-t border-[var(--border-subtle)] first:border-t-0 transition-colors hover:bg-[var(--bg-elevated)]"
            style={fadeIn(index)}>
            <span
                aria-hidden="true"
                className={`absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-sm transition-opacity ${
                    isHighRisk
                        ? 'bg-[var(--sev-critical-text)] opacity-100'
                        : 'bg-[var(--accent-primary)] opacity-0 group-hover:opacity-100'
                }`}
            />
            {info && (
                <button
                    type="button"
                    aria-expanded={open}
                    aria-label={`Details for port ${p.port}`}
                    onClick={onToggle}
                    className="absolute inset-0 z-0 rounded-[inherit]"
                />
            )}
            <div className={`${COLS} pointer-events-none relative py-3.5 pr-3.5 pl-[18px]`}>
                <span className="flex flex-wrap items-center gap-2">
                    <span
                        className={`font-mono text-[19px] font-semibold leading-none tabular-nums transition-colors ${
                            isHighRisk
                                ? 'text-[var(--sev-critical-text)]'
                                : 'text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]'
                        }`}>
                        {p.port}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">/{safeText(p.protocol, 12)}</span>
                    {isHighRisk && (
                        <span className="rounded-[7px] border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-2 py-0.5 text-[10.5px] font-bold tracking-[0.07em] text-[var(--sev-critical-text)]">
                            HIGH RISK
                        </span>
                    )}
                </span>
                <span className="min-w-0">
                    <span className="block truncate font-mono text-[13.5px] font-medium text-[var(--text-primary)]">
                        {safeText(p.service, 60) || '—'}
                    </span>
                    {productVersion && (
                        <span className="block truncate text-xs text-[var(--text-muted)]">{safeText(productVersion, 80)}</span>
                    )}
                </span>
                <span className="hidden min-w-0 truncate text-[13px] text-[var(--text-secondary)] min-[640px]:block">
                    {info?.what ?? '—'}
                </span>
                <span className="hidden min-[1000px]:block">
                    <button
                        type="button"
                        title="Copy IP"
                        onClick={copyIp}
                        className="pointer-events-auto relative z-10 -mx-1 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 font-mono text-[13px] text-[var(--text-muted)] transition-colors hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]">
                        {safeText(p.ip, 45) || '—'}
                        <Copy size={12} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" />
                    </button>
                </span>
                <span className="hidden whitespace-nowrap text-[13px] text-[var(--text-muted)] min-[640px]:block">
                    {timeAgo(p.first_seen)}
                </span>
                {info ? (
                    <ChevronDown
                        size={14}
                        aria-hidden="true"
                        className={`text-[var(--text-faint)] transition-[transform,color] duration-200 group-hover:text-[var(--accent-primary)] ${
                            open ? 'rotate-180' : ''
                        }`}
                    />
                ) : (
                    <span />
                )}
            </div>
            {open && info && (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-4 text-[13px] text-[var(--text-secondary)]">
                    <p className="m-0 font-medium">{info.what}</p>
                    <p className="m-0 mt-1.5 text-[var(--text-muted)]">{info.todo}</p>
                </div>
            )}
        </li>
    );
}

export function AsmPortsSection({ ports }: { ports: OpenPort[] }) {
    const [sortKey, setSortKey] = useState<SortKey>('risk');
    const [openPorts, setOpenPorts] = useState<Set<number>>(new Set());

    const toggleRow = (port: number) => {
        setOpenPorts(prev => {
            const next = new Set(prev);
            if (next.has(port)) next.delete(port);
            else next.add(port);
            return next;
        });
    };

    const sorted = useMemo(() => {
        return [...ports].sort((a, b) => {
            if (sortKey === 'risk') {
                const aRisk = HIGH_RISK_PORTS.has(a.port) ? 1 : 0;
                const bRisk = HIGH_RISK_PORTS.has(b.port) ? 1 : 0;
                if (aRisk !== bRisk) return bRisk - aRisk;
                return a.port - b.port;
            }
            if (sortKey === 'port') return a.port - b.port;
            return (a.service || '').localeCompare(b.service || '');
        });
    }, [ports, sortKey]);

    return (
        <section
            aria-label="Open Ports"
            className={`${CARD} px-6 pt-5 pb-3.5 max-sm:px-3.5`}
            style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        className="grid size-[30px] place-items-center rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        <Server size={16} />
                    </span>
                    <h3 className="m-0 text-[12.5px] font-bold uppercase tracking-[0.09em] text-[var(--accent-primary)]">
                        Open Ports
                    </h3>
                    <span className="font-mono text-[11.5px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        {ports.length}
                    </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <span>Sort:</span>
                    <select
                        aria-label="Sort ports"
                        value={sortKey}
                        onChange={e => setSortKey(e.target.value as SortKey)}
                        className="rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)]">
                        <option value="risk">Risk</option>
                        <option value="port">Port</option>
                        <option value="service">Service</option>
                    </select>
                </div>
            </div>
            <p className="m-0 mt-1 mb-3.5 pl-10 text-[13px] text-[var(--text-muted)] max-sm:pl-0">
                Accessible network services detected across scanned ports.
            </p>
            <ol className="m-0 list-none p-0">
                {sorted.map((p, i) => (
                    <PortRow
                        key={p.port}
                        p={p}
                        index={i}
                        isHighRisk={HIGH_RISK_PORTS.has(p.port)}
                        open={openPorts.has(p.port)}
                        onToggle={() => toggleRow(p.port)}
                    />
                ))}
            </ol>
        </section>
    );
}
