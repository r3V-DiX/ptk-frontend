'use client';
// src/features/targets/components/AttackSurfaceTab.tsx

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import ToolPill from '@/components/ui/ToolPill';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function timeAgo(d: string | null | undefined): string {
    if (!d) return '—';
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
}

interface OpenPort {
    port:       number;
    protocol:   string;
    service:    string;
    product:    string;
    version:    string;
    ip:         string;
    severity:   string;
    first_seen: string;
}

interface Technology {
    name:       string;
    version:    string;
    source:     string;
    first_seen: string;
}

interface Subdomain {
    host:       string;
    first_seen: string;
}

const HIGH_RISK_PORTS = new Set([21, 22, 23, 445, 3306, 3389, 5432, 5900, 6379, 9200, 27017]);

export interface AttackSurfaceTabProps {
    targetId: string;
}

export function AttackSurfaceTab({ targetId }: AttackSurfaceTabProps) {
    const [findings, setFindings] = useState<any[]>([]);
    const [loading,  setLoading]  = useState(true);

    useEffect(() => {
        let cancelled = false;

        const fetchAll = async () => {
            try {
                const all: any[] = [];
                let offset = 0;
                const limit = 500;

                while (true) {
                    const r = await ptkClient.get(`/api/v1/targets/${targetId}/findings`, {
                        params: { limit, offset },
                    });

                    const data = r.data;
                    const page: any[] =
                        Array.isArray(data?.items) ? data.items :
                        Array.isArray(data)        ? data :
                        [];

                    all.push(...page);

                    const hasMore = data?.has_more ?? false;
                    if (!hasMore || page.length === 0) break;
                    offset += limit;
                }

                if (!cancelled) setFindings(all);
            } catch {
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchAll();
        return () => { cancelled = true; };
    }, [targetId]);

    const portMap = new Map<number, OpenPort>();
    const techMap = new Map<string, Technology>();
    const subdomainMap = new Map<string, Subdomain>();

    if (!loading) {
        for (const f of findings) {
            const tool  = (f.tool  ?? '').toLowerCase();
            const title = (f.title ?? '');

            if (tool === 'nmap' && title.startsWith('Open Port')) {
                const titleMatch = title.match(/Open Port (\d+)\/(\w+)/i);
                if (titleMatch) {
                    const portNum  = Number(titleMatch[1]);
                    const protocol = titleMatch[2] ?? 'tcp';

                    if (!isNaN(portNum) && portNum > 0 && !portMap.has(portNum)) {
                        const ev      = String(f.evidence ?? '');
                        const ipMatch = ev.match(/^([\d.]+):/);
                        const svcMatch = ev.match(/- (\S+)\s*$/);

                        const ip      = ipMatch  ? ipMatch[1]  : '';
                        const service = svcMatch ? svcMatch[1] : '—';

                        portMap.set(portNum, {
                            port:       portNum,
                            protocol,
                            service,
                            product:    '',
                            version:    '',
                            ip,
                            severity:   f.severity  ?? 'info',
                            first_seen: f.first_seen ?? f.created_at ?? '',
                        });
                    }
                }
            }

            if ((tool === 'httpx' || tool === 'whatweb') && f.meta_info?.tech) {
                const techArr: { name: string; version: string }[] =
                    Array.isArray(f.meta_info.tech) ? f.meta_info.tech : [];
                for (const t of techArr) {
                    if (!t.name) continue;
                    const key = `${t.name.toLowerCase()}@${(t.version ?? '').toLowerCase()}`;
                    if (!techMap.has(key)) {
                        techMap.set(key, {
                            name:       t.name,
                            version:    t.version ?? '',
                            source:     tool,
                            first_seen: f.first_seen ?? f.created_at ?? '',
                        });
                    }
                }
            }

            if (
                (tool === 'subfinder' || tool === 'dns') &&
                title.toLowerCase().includes('subdomain')
            ) {
                const metaSubdomains: string[] =
                    Array.isArray(f.meta_info?.subdomains) ? f.meta_info.subdomains : [];

                if (metaSubdomains.length > 0) {
                    for (const host of metaSubdomains) {
                        if (host && !subdomainMap.has(host)) {
                            subdomainMap.set(host, {
                                host,
                                first_seen: f.first_seen ?? f.created_at ?? '',
                            });
                        }
                    }
                } else if (f.evidence) {
                    const lines = String(f.evidence)
                        .split('\n')
                        .map((l: string) => l.trim())
                        .filter((l: string) => l.length > 0 && l.includes('.'));
                    for (const host of lines) {
                        if (!subdomainMap.has(host)) {
                            subdomainMap.set(host, {
                                host,
                                first_seen: f.first_seen ?? f.created_at ?? '',
                            });
                        }
                    }
                }
            }
        }
    }

    const ports = Array.from(portMap.values()).sort((a, b) => {
        const aRisk = HIGH_RISK_PORTS.has(a.port) ? 0 : 1;
        const bRisk = HIGH_RISK_PORTS.has(b.port) ? 0 : 1;
        return aRisk - bRisk || a.port - b.port;
    });

    const technologies = Array.from(techMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
    );

    const subdomains = Array.from(subdomainMap.values());

    if (loading) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>
                Building attack surface…
            </div>
        );
    }

    if (ports.length === 0 && subdomains.length === 0 && technologies.length === 0) {
        return (
            <div style={card({ padding: '48px', textAlign: 'center' })}>
                <div style={{ fontSize: 20, marginBottom: 12, color: 'var(--text-faint)' }}>◎</div>
                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>
                    No attack surface data yet
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>
                    Run nmap to map open ports · Run subfinder to discover subdomains
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
                    Run httpx to detect technologies
                </p>
            </div>
        );
    }

    const sectionHeader = (label: string, count: number): React.CSSProperties => ({
        padding: '12px 20px',
        borderBottom: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-elevated)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Open Ports */}
            {ports.length > 0 && (
                <div style={card({ overflow: 'hidden' })}>
                    <div style={sectionHeader('Open Ports', ports.length)}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                            Open Ports
                        </span>
                        <span style={{
                            fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)',
                            border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)',
                        }}>
                            {ports.length}
                        </span>
                    </div>

                    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <table style={{ width: '100%', minWidth: 500, fontSize: 12, borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                                {['PORT', 'SERVICE', 'PRODUCT / VERSION', 'IP', 'FIRST SEEN'].map(h => (
                                    <th key={h} style={{
                                        padding: '8px 16px', textAlign: 'left',
                                        fontSize: 9, fontWeight: 600,
                                        color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
                                    }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {ports.map((p, i) => {
                                const isHighRisk = HIGH_RISK_PORTS.has(p.port);
                                const portColor  =
                                    p.severity === 'high'   ? 'var(--sev-high-text)'   :
                                    p.severity === 'medium' ? 'var(--sev-medium-text)' :
                                    isHighRisk              ? 'var(--sev-high-text)'   :
                                    'var(--text-primary)';

                                const productVersion = [p.product, p.version]
                                    .filter(Boolean)
                                    .join(' ') || '—';

                                return (
                                    <tr
                                        key={p.port}
                                        style={{
                                            borderBottom: i < ports.length - 1
                                                ? '1px solid var(--border-default)'
                                                : 'none',
                                        }}
                                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                                    >
                                        <td style={{ padding: '10px 16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <span style={{ fontWeight: 700, fontSize: 13, color: portColor, fontFamily: 'var(--font-mono)' }}>
                                                    {p.port}
                                                </span>
                                                <span style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)' }}>
                                                    /{p.protocol}
                                                </span>
                                                {isHighRisk && (
                                                    <span style={{
                                                        fontSize: 8, padding: '1px 4px', borderRadius: 'var(--radius-sm)',
                                                        color: 'var(--sev-high-text)',
                                                        backgroundColor: 'var(--sev-high-bg)',
                                                        border: '1px solid var(--sev-high-border)',
                                                        fontFamily: 'var(--font-sans)', fontWeight: 600,
                                                    }}>
                                                        HIGH RISK
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: '10px 16px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                                            {p.service}
                                        </td>
                                        <td style={{ padding: '10px 16px', color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
                                            {productVersion}
                                        </td>
                                        <td style={{ padding: '10px 16px', color: 'var(--text-faint)', fontFamily: 'var(--font-mono)' }}>
                                            {p.ip || '—'}
                                        </td>
                                        <td style={{ padding: '10px 16px', color: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--font-sans)' }}>
                                            {timeAgo(p.first_seen)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    </div>
                </div>
            )}

            {/* Technologies */}
            {technologies.length > 0 && (
                <div style={card({ overflow: 'hidden' })}>
                    <div style={sectionHeader('Detected Technologies', technologies.length)}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                            Detected Technologies
                        </span>
                        <span style={{
                            fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)',
                            border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)',
                        }}>
                            {technologies.length}
                        </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '14px 20px' }}>
                        {technologies.map(t => (
                            <div
                                key={`${t.name}@${t.version}`}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '5px 10px',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--border-default)',
                                    backgroundColor: 'var(--bg-elevated)',
                                }}
                            >
                                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                                    {t.name}
                                </span>
                                {t.version && (
                                    <span style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)' }}>
                                        {t.version}
                                    </span>
                                )}
                                <ToolPill name={t.source} />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Subdomains */}
            {subdomains.length > 0 && (
                <div style={card({ overflow: 'hidden' })}>
                    <div style={{
                        padding: '12px 20px',
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                                Subdomains
                            </span>
                            <span style={{
                                fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)',
                                border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)',
                            }}>
                                {subdomains.length}
                            </span>
                        </div>
                        <Link
                            href={`/dashboard/scans/new?targets=${encodeURIComponent(subdomains.map(s => s.host).join(','))}`}
                            style={{ fontSize: 10, color: 'var(--accent-primary)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.7')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                        >
                            Bulk scan all
                        </Link>
                    </div>

                    <div>
                        {subdomains.map((s, i) => (
                            <div
                                key={s.host}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 12,
                                    padding: '9px 20px',
                                    borderBottom: i < subdomains.length - 1
                                        ? '1px solid var(--border-default)'
                                        : 'none',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                            >
                                <span style={{
                                    fontWeight: 600, fontSize: 12,
                                    color: 'var(--text-primary)', flex: 1, fontFamily: 'var(--font-mono)',
                                }}>
                                    {s.host}
                                </span>

                                <ToolPill name="subfinder" />

                                <span style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
                                    {timeAgo(s.first_seen)}
                                </span>

                                <Link
                                    href={`/dashboard/scans/new?target=${encodeURIComponent(s.host)}`}
                                    style={{ fontSize: 10, color: 'var(--text-faint)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-faint)')}
                                >
                                    scan
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            )}

        </div>
    );
}
