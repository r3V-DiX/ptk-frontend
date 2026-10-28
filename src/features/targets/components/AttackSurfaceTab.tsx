'use client';
// src/features/targets/components/AttackSurfaceTab.tsx

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { useAssetIntelligence } from '@/features/targets/intelligence';
import ToolPill from '@/components/ui/ToolPill';
import { timeAgo } from '@/lib/utils/time';
import { staggerIn } from '@/lib/animations';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { CodeChip, EmptyColumn } from '@/features/targets/intelligence/AttackSurfaceParts';
import { Globe, ArrowRight } from 'lucide-react';
import {
    HIGH_RISK_PORTS,
    deriveSurfaceFromFindings,
    type SurfaceFinding,
    surfaceFromIntelligence,
    type AttackSurface,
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

function SectionCard({ title, count, index, action, children }: {
    title: string; count: number; index: number; action?: React.ReactNode; children: React.ReactNode;
}) {
    return (
        <section aria-label={title} className={CARD} style={staggerIn(index, 'slide-up', 70)}>
            <div className="flex items-center justify-between gap-3 px-6 pt-5 pb-3">
                <div className="flex items-center gap-2.5">
                    <h3 className="m-0 text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">{title}</h3>
                    <span className="font-mono text-[11px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">{count}</span>
                </div>
                {action}
            </div>
            {children}
        </section>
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

    const hasProduct = ports.some(p => p.product || p.version);
    const portHeaders = ['Port', 'Service', ...(hasProduct ? ['Product / version'] : []), 'IP', 'First seen'];
    let section = 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

            {/* Open Ports */}
            {ports.length > 0 && (
                <SectionCard title="Open ports" count={ports.length} index={section++}>
                    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                        <table className="w-full text-xs border-collapse" style={{ minWidth: 480 }}>
                            <thead>
                                <tr>
                                    {portHeaders.map(h => (
                                        <th key={h} className="px-6 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--text-muted)]">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {ports.map(p => {
                                    const isHighRisk = HIGH_RISK_PORTS.has(p.port);
                                    const portColor =
                                        p.severity === 'high'   ? 'var(--sev-high-text)'   :
                                        p.severity === 'medium' ? 'var(--sev-medium-text)' :
                                        isHighRisk              ? 'var(--sev-high-text)'   :
                                        'var(--text-primary)';
                                    const productVersion = [p.product, p.version].filter(Boolean).join(' ') || '—';

                                    return (
                                        <tr key={p.port} className="border-t border-[var(--border-subtle)] transition-colors hover:bg-[var(--bg-elevated)]">
                                            <td className="px-6 py-3">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-mono font-bold text-[13px]" style={{ color: portColor }}>{p.port}</span>
                                                    <span className="font-mono text-[10px] text-[var(--text-faint)]">/{safeText(p.protocol, 12)}</span>
                                                    {isHighRisk && (
                                                        <span style={{ fontSize: 8, padding: '1px 5px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', fontWeight: 700, letterSpacing: '0.06em' }}>
                                                            HIGH RISK
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-3 font-mono text-[var(--text-secondary)]">{safeText(p.service, 60)}</td>
                                            {hasProduct && <td className="px-6 py-3 text-[var(--text-muted)]">{safeText(productVersion, 80)}</td>}
                                            <td className="px-6 py-3 font-mono text-[var(--text-muted)]">{safeText(p.ip, 45) || '—'}</td>
                                            <td className="px-6 py-3 text-[11px] text-[var(--text-muted)] whitespace-nowrap">{timeAgo(p.first_seen)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}

            {/* Technologies */}
            {technologies.length > 0 && (
                <SectionCard title="Technologies" count={technologies.length} index={section++}>
                    <div className="flex flex-wrap gap-2 px-6 pt-1 pb-6">
                        {technologies.map(t => (
                            <div key={`${t.name}@${t.version}`}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] transition-all hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 hover:shadow-sm hover:border-[var(--accent-primary)]">
                                <span className="text-xs font-semibold text-[var(--text-primary)] break-words">{safeText(t.name, 80)}</span>
                                {t.version && <span className="font-mono text-[10px] text-[var(--text-muted)]">{safeText(t.version, 40)}</span>}
                                <ToolPill name={safeText(t.source, 40)} />
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* Subdomains */}
            {subdomains.length > 0 && (
                <SectionCard title="Subdomains" count={subdomains.length} index={section++}
                    action={
                        <Link
                            href={`/dashboard/scans/new?mode=bulk&targets=${encodeURIComponent(subdomains.map(s => s.host).join(','))}`}
                            className="group inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold no-underline transition-colors bg-[var(--accent-subtle)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white">
                            Bulk scan all
                            <ArrowRight size={12} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0" />
                        </Link>
                    }>
                    <ul className="m-0 p-0 list-none pb-2">
                        {subdomains.map(s => (
                            <li key={s.host}
                                className="group flex items-start gap-3 px-6 py-3 border-t border-[var(--border-subtle)] transition-colors hover:bg-[var(--bg-elevated)]">
                                <Globe size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--text-faint)] transition-colors group-hover:text-[var(--accent-primary)]" />
                                <div className="min-w-0 flex-1">
                                    <div title={safeText(s.host, 500)} className="font-mono text-xs font-semibold text-[var(--text-primary)] break-words line-clamp-2">
                                        {safeText(s.host, 500)}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">subfinder · {timeAgo(s.first_seen)}</div>
                                </div>
                                <Link href={`/dashboard/scans/new?target=${encodeURIComponent(s.host)}`}
                                    aria-label={`Scan ${safeText(s.host, 80)}`}
                                    className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold no-underline text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-primary)] hover:underline">
                                    Scan <ArrowRight size={11} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </SectionCard>
            )}

        </div>
    );
}
