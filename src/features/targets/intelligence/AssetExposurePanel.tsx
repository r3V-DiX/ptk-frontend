'use client';
// AssetExposurePanel.tsx — Phase 4: Exposure Analysis
// Open Ports, Subdomains and the internet-exposure banner.
//
// Layout: the root is `display: contents`, so the banner, the Open Ports column and the
// Subdomains column become direct children of the parent "Attack surface" grid, next to the
// Technology column. The banner uses `order: -1` + a full-row span to sit above the columns.

import React, { useState } from 'react';
import Link from 'next/link';
import { Wifi, Globe, AlertTriangle, ChevronUp, ChevronDown } from 'lucide-react';
import { timeAgo } from '@/lib/utils/time';
import { ColumnHead, CodeChip, EmptyColumn, columnClass } from './AttackSurfaceParts';
import { safeText } from './safe-text';
import type { IntelOpenPort, IntelSubdomain, IntelligenceData } from './types';

type SortKey = 'port' | 'service' | 'risk';
type SortDir = 'asc' | 'desc';

function riskRank(p: IntelOpenPort): number {
    return p.high_risk ? 1 : 0;
}

const linkBtn: React.CSSProperties = {
    background: 'none', border: 'none', cursor: 'pointer', fontSize: 11,
    color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)', fontWeight: 600,
};

const rowClass = 'min-w-0 rounded-xl px-3 py-2 transition-colors hover:bg-[var(--bg-card)]';

// ── Exposure banner ───────────────────────────────────────────────────────────

function ExposureBanner({ intel }: { intel: IntelligenceData }) {
    const highRiskCount = intel.high_risk_ports.length;
    if (!intel.internet_exposed && !intel.has_web && highRiskCount === 0) return null;

    const danger = highRiskCount > 0;
    return (
        <div role={danger ? 'alert' : undefined} style={{
            order: -1, gridColumn: '1 / -1',
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px',
            backgroundColor: danger ? 'var(--sev-high-bg)' : 'var(--accent-subtle)',
            borderBottom: `1px solid ${danger ? 'var(--sev-high-border)' : 'var(--accent-border)'}`,
            flexWrap: 'wrap',
        }}>
            <AlertTriangle size={13} color={danger ? 'var(--sev-high-text)' : 'var(--accent-primary)'} aria-hidden="true" />
            <span style={{ fontSize: 12, fontWeight: 600, color: danger ? 'var(--sev-high-text)' : 'var(--accent-primary)' }}>
                {danger
                    ? `${highRiskCount} high-risk port${highRiskCount !== 1 ? 's' : ''} exposed to the internet`
                    : 'Internet-facing asset — monitor exposure regularly'}
            </span>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>
                {intel.open_ports.length} open port{intel.open_ports.length !== 1 ? 's' : ''}
                {intel.tech_stack.length > 0 && ` · ${intel.tech_stack.length} tech detected`}
                {intel.subdomains.length > 0 && ` · ${intel.subdomains.length} subdomain${intel.subdomains.length !== 1 ? 's' : ''}`}
            </span>
        </div>
    );
}

// ── Ports column ──────────────────────────────────────────────────────────────

const SORT_LABELS: { key: SortKey; label: string }[] = [
    { key: 'port',    label: 'Port'    },
    { key: 'service', label: 'Service' },
    { key: 'risk',    label: 'Risk'    },
];

function PortsPanel({ ports }: { ports: IntelOpenPort[] }) {
    const [sortKey, setSortKey]   = useState<SortKey>('risk');
    const [sortDir, setSortDir]   = useState<SortDir>('desc');
    const [showAll, setShowAll]   = useState(false);

    const sorted = [...ports].sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'port')    cmp = a.port - b.port;
        if (sortKey === 'service') cmp = (a.service ?? '').localeCompare(b.service ?? '');
        if (sortKey === 'risk')    cmp = riskRank(b) - riskRank(a);
        return sortDir === 'asc' ? cmp : -cmp;
    });

    const visible = showAll ? sorted : sorted.slice(0, 20);

    const handleSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('desc'); }
    };

    if (!ports.length) return (
        <section aria-label="Open ports" className={columnClass(true)}>
            <ColumnHead title="Open ports" count={0} />
            <EmptyColumn
                icon={<Wifi size={24} />}
                title="No open ports detected"
                hint={<>Run <CodeChip>nmap</CodeChip> to scan for exposed services.</>}
            />
        </section>
    );

    return (
        <section aria-label="Open ports" className={columnClass(true)}>
            <ColumnHead title="Open ports" count={ports.length} />

            {/* Sort controls (replace the old table header clicks; same keys + direction logic) */}
            <div role="group" aria-label="Sort ports" style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)', marginRight: 2 }}>Sort</span>
                {SORT_LABELS.map(({ key, label }) => {
                    const active = sortKey === key;
                    return (
                        <button key={key} type="button" onClick={() => handleSort(key)} aria-pressed={active}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 8px',
                                fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'pointer',
                                borderRadius: 99, border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                background: active ? 'var(--accent-subtle)' : 'transparent',
                                color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                            }}>
                            {label}
                            {active && (sortDir === 'asc' ? <ChevronUp size={9} aria-hidden="true" /> : <ChevronDown size={9} aria-hidden="true" />)}
                        </button>
                    );
                })}
            </div>

            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 2, maxHeight: 360, overflowY: 'auto' }}>
                {visible.map(p => (
                    <li key={p.port} className={rowClass}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13, color: p.high_risk ? 'var(--sev-high-text)' : 'var(--text-primary)' }}>
                                {p.port}
                            </span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                {safeText(p.protocol, 12)}
                            </span>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {safeText(p.service, 60) || '—'}
                            </span>
                            {p.high_risk && (
                                <span style={{ fontSize: 8, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', fontWeight: 700, letterSpacing: '0.06em', flexShrink: 0 }}>
                                    HIGH RISK
                                </span>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: 10, marginTop: 2, fontSize: 11, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: 'var(--font-mono)' }}>{safeText(p.ip, 45) || '—'}</span>
                            <span>{timeAgo(p.first_seen)}</span>
                        </div>
                    </li>
                ))}
            </ul>

            {ports.length > 20 && (
                <div style={{ paddingTop: 8, textAlign: 'center' }}>
                    <button type="button" onClick={() => setShowAll(s => !s)} style={linkBtn}>
                        {showAll ? `Show fewer` : `Show all ${ports.length} ports`}
                    </button>
                </div>
            )}
        </section>
    );
}

// ── Subdomains column ─────────────────────────────────────────────────────────

const SUBDOMAIN_PREVIEW = 5;

function SubdomainsPanel({ subdomains }: { subdomains: IntelSubdomain[] }) {
    const [showAll, setShowAll] = useState(false);
    const visible = showAll ? subdomains : subdomains.slice(0, SUBDOMAIN_PREVIEW);

    return (
        <section aria-label="Subdomains" className={columnClass(true)}>
            <ColumnHead
                title="Subdomains" count={subdomains.length}
                action={subdomains.length > 1 ? (
                    <Link
                        href={`/dashboard/scans/new?targets=${encodeURIComponent(subdomains.map(s => s.host).join(','))}`}
                        className="transition-opacity hover:opacity-70 whitespace-nowrap"
                        style={{ fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>
                        Bulk scan →
                    </Link>
                ) : undefined}
            />

            {subdomains.length === 0 ? (
                <EmptyColumn
                    icon={<Globe size={24} />}
                    title="No subdomains discovered"
                    hint={<>Run <CodeChip>subfinder</CodeChip> to enumerate subdomains.</>}
                />
            ) : (
                <>
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 2, maxHeight: 360, overflowY: 'auto' }}>
                        {visible.map(s => (
                            <li key={s.host} className={rowClass}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                    <Globe size={10} color="var(--text-faint)" style={{ flexShrink: 0 }} aria-hidden="true" />
                                    <span title={safeText(s.host)} style={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {safeText(s.host)}
                                    </span>
                                    <Link href={`/dashboard/scans/new?target=${encodeURIComponent(s.host)}`}
                                        aria-label={`Scan ${safeText(s.host)}`}
                                        className="transition-colors text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                                        style={{ fontSize: 10, textDecoration: 'none', flexShrink: 0 }}>
                                        scan
                                    </Link>
                                </div>
                                <div style={{ marginTop: 2, paddingLeft: 18, fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    subfinder · {timeAgo(s.first_seen)}
                                </div>
                            </li>
                        ))}
                    </ul>
                    {subdomains.length > SUBDOMAIN_PREVIEW && (
                        <div style={{ paddingTop: 8, textAlign: 'center' }}>
                            <button type="button" onClick={() => setShowAll(v => !v)} style={linkBtn}>
                                {showAll ? 'Show fewer' : `Show all ${subdomains.length} subdomains`}
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    intelligence: IntelligenceData;
}

export function AssetExposurePanel({ intelligence }: Props) {
    return (
        <div style={{ display: 'contents' }}>
            <ExposureBanner intel={intelligence} />
            <PortsPanel ports={intelligence.open_ports} />
            <SubdomainsPanel subdomains={intelligence.subdomains} />
        </div>
    );
}
