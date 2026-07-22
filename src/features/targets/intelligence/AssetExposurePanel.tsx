'use client';
// AssetExposurePanel.tsx — Phase 4: Exposure Analysis
// Dedicated panel: Open Ports, Services, Subdomains, Internet exposure indicator.
// Extracted and enhanced from AssetIntelligenceTab for standalone reuse.

import React, { useState } from 'react';
import Link from 'next/link';
import { Wifi, Globe, AlertTriangle, ChevronUp, ChevronDown } from 'lucide-react';
import ToolPill from '@/components/ui/ToolPill';
import { timeAgo } from '@/lib/utils/time';
import type { IntelOpenPort, IntelSubdomain, IntelligenceData } from './types';

// ── Design helpers ────────────────────────────────────────────────────────────

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
};

type SortKey = 'port' | 'service' | 'risk';
type SortDir = 'asc' | 'desc';

function riskRank(p: IntelOpenPort): number {
    return p.high_risk ? 1 : 0;
}

// ── Exposure banner ───────────────────────────────────────────────────────────

function ExposureBanner({ intel }: { intel: IntelligenceData }) {
    const highRiskCount = intel.high_risk_ports.length;
    if (!intel.internet_exposed && !intel.has_web && highRiskCount === 0) return null;

    const danger = highRiskCount > 0;
    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
            backgroundColor: danger ? 'var(--sev-high-bg)' : 'var(--accent-subtle)',
            border: `1px solid ${danger ? 'var(--sev-high-border)' : 'var(--accent-border)'}`,
            borderRadius: 'var(--radius-md)', flexWrap: 'wrap',
        }}>
            <AlertTriangle size={13} color={danger ? 'var(--sev-high-text)' : 'var(--accent-primary)'} />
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

// ── Port table ────────────────────────────────────────────────────────────────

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

    const SortIndicator = ({ col }: { col: SortKey }) => {
        if (sortKey !== col) return <ChevronDown size={9} color="var(--text-faint)" />;
        return sortDir === 'asc' ? <ChevronUp size={9} color="var(--accent-primary)" /> : <ChevronDown size={9} color="var(--accent-primary)" />;
    };

    if (!ports.length) return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <Wifi size={12} color="var(--text-muted)" />
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-primary)' }}>Open Ports</span>
            </div>
            <div style={{ padding: '24px', textAlign: 'center' }}>
                <Wifi size={24} color="var(--border-strong)" style={{ display: 'block', margin: '0 auto 8px' }} />
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>No open ports detected. Run nmap to scan for exposed services.</p>
            </div>
        </div>
    );

    return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Wifi size={12} color="var(--sev-high-text)" />
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-primary)' }}>Open Ports</span>
                    <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--sev-high-bg)', color: 'var(--sev-high-text)', border: '1px solid var(--sev-high-border)' }}>
                        {ports.length}
                    </span>
                </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: 460, fontSize: 12, borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                            {[
                                { key: 'port' as SortKey, label: 'PORT' },
                                { key: null, label: 'PROTOCOL' },
                                { key: 'service' as SortKey, label: 'SERVICE' },
                                { key: null, label: 'IP' },
                                { key: 'risk' as SortKey, label: 'RISK' },
                                { key: null, label: 'FIRST SEEN' },
                            ].map(({ key, label }) => (
                                <th key={label}
                                    onClick={key ? () => handleSort(key) : undefined}
                                    style={{ padding: '8px 14px', textAlign: 'left', fontSize: 9, fontWeight: 600, color: key && sortKey === key ? 'var(--accent-primary)' : 'var(--text-muted)', letterSpacing: '0.06em', whiteSpace: 'nowrap', cursor: key ? 'pointer' : 'default', userSelect: 'none' }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                        {label}
                                        {key && <SortIndicator col={key} />}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visible.map((p, i) => (
                            <tr key={p.port}
                                style={{ borderBottom: i < visible.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 0.1s' }}
                                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                                <td style={{ padding: '9px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: p.high_risk ? 'var(--sev-high-text)' : 'var(--text-primary)', fontSize: 13 }}>
                                    {p.port}
                                </td>
                                <td style={{ padding: '9px 14px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                    {p.protocol}
                                </td>
                                <td style={{ padding: '9px 14px', color: 'var(--text-secondary)' }}>
                                    {p.service || '—'}
                                </td>
                                <td style={{ padding: '9px 14px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                                    {p.ip || '—'}
                                </td>
                                <td style={{ padding: '9px 14px' }}>
                                    {p.high_risk ? (
                                        <span style={{ fontSize: 8, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', fontWeight: 700, letterSpacing: '0.06em' }}>
                                            HIGH RISK
                                        </span>
                                    ) : (
                                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>—</span>
                                    )}
                                </td>
                                <td style={{ padding: '9px 14px', fontSize: 11, color: 'var(--text-muted)' }}>
                                    {timeAgo(p.first_seen)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {ports.length > 20 && (
                <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                    <button
                        onClick={() => setShowAll(s => !s)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                        {showAll ? `Show fewer` : `Show all ${ports.length} ports`}
                    </button>
                </div>
            )}
        </div>
    );
}

// ── Subdomains panel ──────────────────────────────────────────────────────────

function SubdomainsPanel({ subdomains }: { subdomains: IntelSubdomain[] }) {
    const [showAll, setShowAll] = useState(false);
    const visible = showAll ? subdomains : subdomains.slice(0, 15);

    return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Globe size={12} color="var(--accent-primary)" />
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-primary)' }}>Subdomains</span>
                    <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}>
                        {subdomains.length}
                    </span>
                </div>
                {subdomains.length > 1 && (
                    <Link
                        href={`/dashboard/scans/new?targets=${encodeURIComponent(subdomains.map(s => s.host).join(','))}`}
                        style={{ fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.7')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
                        Bulk scan →
                    </Link>
                )}
            </div>

            {subdomains.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center' }}>
                    <Globe size={24} color="var(--border-strong)" style={{ display: 'block', margin: '0 auto 8px' }} />
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>No subdomains discovered. Run subfinder to enumerate subdomains.</p>
                </div>
            ) : (
                <>
                    <div>
                        {visible.map((s, i) => (
                            <div key={s.host}
                                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderBottom: i < visible.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 0.1s' }}
                                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                                <Globe size={10} color="var(--text-faint)" style={{ flexShrink: 0 }} />
                                <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {s.host}
                                </span>
                                <ToolPill name="subfinder" />
                                <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>{timeAgo(s.first_seen)}</span>
                                <Link href={`/dashboard/scans/new?target=${encodeURIComponent(s.host)}`}
                                    style={{ fontSize: 10, color: 'var(--text-muted)', textDecoration: 'none', flexShrink: 0 }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                                    scan
                                </Link>
                            </div>
                        ))}
                    </div>
                    {subdomains.length > 15 && (
                        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                            <button
                                onClick={() => setShowAll(s => !s)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                                {showAll ? 'Show fewer' : `Show all ${subdomains.length} subdomains`}
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    intelligence: IntelligenceData;
}

export function AssetExposurePanel({ intelligence }: Props) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <ExposureBanner intel={intelligence} />
            <PortsPanel ports={intelligence.open_ports} />
            <SubdomainsPanel subdomains={intelligence.subdomains} />
        </div>
    );
}
