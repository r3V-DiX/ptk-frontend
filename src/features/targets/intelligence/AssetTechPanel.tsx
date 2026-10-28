'use client';
// AssetTechPanel.tsx — Phase 3: Technology Intelligence
// Presents detected technologies grouped by category with icons, badges, and versions.
// Rendered as one column of the unified "Attack surface" card (the parent supplies the card chrome).

import React, { useMemo, useState } from 'react';
import { Code2, ChevronDown, ChevronRight } from 'lucide-react';
import ToolPill from '@/components/ui/ToolPill';
import { ColumnHead, EmptyByScan, columnClass } from './AttackSurfaceParts';
import { safeText } from './safe-text';
import { staggerIn } from '@/lib/animations';
import type { IntelTech } from './types';

// ── Category metadata ─────────────────────────────────────────────────────────

const TECH_CATEGORIES: Record<string, string[]> = {
    'Web Server':   ['nginx', 'apache', 'iis', 'caddy', 'lighttpd', 'tomcat', 'jetty'],
    'Framework':    ['django', 'rails', 'laravel', 'symfony', 'spring', 'express', 'flask', 'fastapi', 'next.js', 'nuxt', 'gatsby', 'react', 'vue', 'angular'],
    'Language':     ['php', 'python', 'ruby', 'java', 'node.js', 'go', '.net', 'asp.net', 'perl'],
    'Database':     ['mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'cassandra', 'sqlite', 'mariadb'],
    'CDN / Proxy':  ['cloudflare', 'fastly', 'akamai', 'cloudfront', 'varnish'],
    'CMS':          ['wordpress', 'drupal', 'joomla', 'typo3', 'magento', 'shopify'],
    'Runtime':      ['node', 'jvm', 'v8', 'cpython', 'gunicorn', 'uwsgi'],
    'Cloud':        ['aws', 'azure', 'gcp', 'heroku', 'vercel'],
    'Container':    ['docker', 'kubernetes', 'k8s'],
    'TLS / Crypto': ['openssl', 'libressl', 'boringssl', 'tls'],
    'Analytics':    ['google analytics', 'matomo', 'gtm', 'mixpanel'],
};

const CAT_CFG: Record<string, { color: string; bg: string; border: string }> = {
    'Web Server':   { color: 'var(--accent-primary)',   bg: 'var(--accent-subtle)',       border: 'var(--accent-border)'           },
    'Framework':    { color: '#F59E0B',                  bg: 'rgba(245,158,11,0.08)',       border: 'rgba(245,158,11,0.25)'          },
    'Language':     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',          border: 'var(--sev-info-border)'         },
    'Database':     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',          border: 'var(--sev-high-border)'         },
    'CDN / Proxy':  { color: 'var(--status-success)',    bg: 'rgba(34,197,94,0.06)',        border: 'rgba(34,197,94,0.20)'           },
    'CMS':          { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',           border: 'var(--sev-low-border)'          },
    'Runtime':      { color: 'var(--text-secondary)',    bg: 'var(--bg-elevated)',          border: 'var(--border-default)'          },
    'Cloud':        { color: 'var(--accent-primary)',    bg: 'var(--accent-subtle)',        border: 'var(--accent-border)'           },
    'Container':    { color: '#F59E0B',                  bg: 'rgba(245,158,11,0.08)',       border: 'rgba(245,158,11,0.25)'          },
    'TLS / Crypto': { color: 'var(--status-success)',    bg: 'rgba(34,197,94,0.06)',        border: 'rgba(34,197,94,0.20)'           },
    'Analytics':    { color: 'var(--text-muted)',        bg: 'var(--bg-elevated)',          border: 'var(--border-default)'          },
    'Other':        { color: 'var(--text-muted)',        bg: 'var(--bg-elevated)',          border: 'var(--border-default)'          },
};

function classifyTech(name: string): string {
    const low = name.toLowerCase();
    for (const [cat, keywords] of Object.entries(TECH_CATEGORIES)) {
        if (keywords.some(k => low.includes(k))) return cat;
    }
    return 'Other';
}

// ── Category row ──────────────────────────────────────────────────────────────

function CategoryRow({ cat, items }: { cat: string; items: IntelTech[] }) {
    const [open, setOpen] = useState(true);
    const cfg = CAT_CFG[cat] ?? CAT_CFG.Other;

    return (
        <div>
            {/* Category header */}
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                {open ? <ChevronDown size={11} color="var(--text-muted)" /> : <ChevronRight size={11} color="var(--text-muted)" />}
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: cfg.color }}>{cat}</span>
                <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 'var(--radius-sm)', backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}>
                    {items.length}
                </span>
            </button>

            {/* Tech badges */}
            {open && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingBottom: 12, paddingLeft: 19 }}>
                    {items.map(t => (
                        <div
                            key={`${t.name}@${t.version}`}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '5px 10px',
                                borderRadius: 'var(--radius-sm)',
                                border: `1px solid ${cfg.border}`,
                                backgroundColor: cfg.bg,
                            }}
                            className="transition-transform hover:-translate-y-px motion-reduce:hover:translate-y-0">
                            <span style={{ fontSize: 12, fontWeight: 600, color: cfg.color, overflowWrap: 'anywhere' }}>{safeText(t.name, 80)}</span>
                            {t.version && (
                                <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', padding: '1px 4px', borderRadius: 3, backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }}>
                                    {safeText(t.version, 40)}
                                </span>
                            )}
                            <ToolPill name={safeText(t.source, 40)} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function TechEmptyState({ toolsUsed }: { toolsUsed?: string[] }) {
    return <EmptyByScan icon={<Code2 size={24} />} noun="technologies" tools={['httpx', 'whatweb']} toolsUsed={toolsUsed} />;
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    techs: IntelTech[];
    /** Tools seen in the recent scans — lets the empty state say "ran, found nothing" vs "not scanned yet". */
    toolsUsed?: string[];
}

export function AssetTechPanel({ techs, toolsUsed }: Props) {
    const grouped = useMemo(() => {
        const map: Record<string, IntelTech[]> = {};
        for (const t of techs) {
            const cat = classifyTech(t.name);
            if (!map[cat]) map[cat] = [];
            map[cat].push(t);
        }
        return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
    }, [techs]);

    return (
        <section aria-label="Technology fingerprint" className={columnClass(false)}>
            <ColumnHead title="Technology fingerprint" count={techs.length} countLabel={`${techs.length} detected`} />

            {techs.length === 0
                ? <TechEmptyState toolsUsed={toolsUsed} />
                : <div className="flex flex-col">
                    {grouped.map(([cat, items], i) => (
                        <div key={cat} style={staggerIn(i, 'slide-up', 60)}>
                            <CategoryRow cat={cat} items={items} />
                        </div>
                    ))}
                </div>
            }
        </section>
    );
}
