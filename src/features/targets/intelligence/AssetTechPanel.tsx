'use client';
// AssetTechPanel.tsx — Phase 3: Technology Intelligence
// Presents detected technologies grouped by category with icons, badges, and versions.
// Extracted from AssetIntelligenceTab for standalone reuse.

import React, { useMemo, useState } from 'react';
import { Code2, ChevronDown, ChevronRight } from 'lucide-react';
import ToolPill from '@/components/ui/ToolPill';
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
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingBottom: 10, paddingLeft: 19 }}>
                    {items.map(t => (
                        <div
                            key={`${t.name}@${t.version}`}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '5px 10px',
                                borderRadius: 'var(--radius-sm)',
                                border: `1px solid ${cfg.border}`,
                                backgroundColor: cfg.bg,
                                transition: 'opacity 0.12s',
                            }}
                            onMouseEnter={e => (e.currentTarget.style.opacity = '0.75')}
                            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}>
                            <span style={{ fontSize: 12, fontWeight: 600, color: cfg.color }}>{t.name}</span>
                            {t.version && (
                                <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', padding: '1px 4px', borderRadius: 3, backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }}>
                                    {t.version}
                                </span>
                            )}
                            <ToolPill name={t.source} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function TechEmptyState() {
    return (
        <div style={{ padding: '32px 20px', textAlign: 'center' }}>
            <Code2 size={28} color="var(--border-strong)" style={{ display: 'block', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', margin: '0 0 4px' }}>No technologies detected</p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                Run httpx or whatweb to fingerprint the technology stack.
            </p>
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    techs: IntelTech[];
}

export function AssetTechPanel({ techs }: Props) {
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
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Code2 size={12} color="var(--accent-primary)" />
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-primary)' }}>Technology Fingerprint</span>
                </div>
                {techs.length > 0 && (
                    <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}>
                        {techs.length} detected
                    </span>
                )}
            </div>

            {/* Body */}
            <div style={{ padding: techs.length ? '8px 16px 2px' : 0 }}>
                {techs.length === 0
                    ? <TechEmptyState />
                    : grouped.map(([cat, items]) => (
                        <CategoryRow key={cat} cat={cat} items={items} />
                    ))
                }
            </div>
        </div>
    );
}
