'use client';
// AssetTechPanel.tsx — Phase 3: Technology Intelligence
// Presents detected technologies grouped by category with icons, badges, and versions.
// Rendered as one column of the unified "Attack surface" card (the parent supplies the card chrome).

import React, { useMemo, useState } from 'react';
import { Code2, ChevronDown } from 'lucide-react';
import { ColumnHead, EmptyByScan, Fold, columnClass } from './AttackSurfaceParts';
import { safeText } from './safe-text';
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

const CAT_COLOR: Record<string, string> = {
    'Web Server':   'var(--accent-primary)',
    'Framework':    '#F59E0B',
    'Language':     'var(--sev-info-text)',
    'Database':     'var(--sev-high-text)',
    'CDN / Proxy':  'var(--status-success)',
    'CMS':          'var(--sev-low-text)',
    'Runtime':      'var(--text-secondary)',
    'Cloud':        'var(--accent-primary)',
    'Container':    '#F59E0B',
    'TLS / Crypto': 'var(--status-success)',
    'Analytics':    'var(--text-muted)',
    'Other':        'var(--text-muted)',
};

function classifyTech(name: string): string {
    const low = name.toLowerCase();
    for (const [cat, keywords] of Object.entries(TECH_CATEGORIES)) {
        if (keywords.some(k => low.includes(k))) return cat;
    }
    return 'Other';
}

const CATEGORY_HINTS: Readonly<Record<string, string>> = {
    'Web Server': 'Software that serves the site',
    'Framework':  'What the site is built with',
    'Language':   'What the code runs on',
    'Database':   'Where data is stored',
    'CDN / Proxy': 'Sits in front of the site',
    'CMS':        'Content management',
    'Runtime':    'Where the code executes',
    'Cloud':      'Where it is hosted',
    'Container':  'How it is packaged',
    'TLS / Crypto': 'Encryption libraries',
    'Analytics':  'Usage tracking',
    'Other':      'Security settings, build tools',
};

// ── Category row ──────────────────────────────────────────────────────────────

function CategoryRow({ cat, items }: { cat: string; items: IntelTech[] }) {
    const [open, setOpen] = useState(true);
    const color = CAT_COLOR[cat] ?? CAT_COLOR.Other;

    return (
        <div className="border-t border-[var(--border-subtle)] first:border-t-0">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
                className="flex w-full items-center gap-2 rounded-lg px-1 pt-3 pb-2 text-left transition-colors hover:bg-[var(--bg-elevated)]">
                <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-[var(--text-faint)] transition-transform duration-200 ${open ? '' : '-rotate-90'}`} />
                <i aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">{cat}</span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">{items.length}</span>
                <span className="hidden min-w-0 truncate text-xs text-[var(--text-muted)] sm:block">· {CATEGORY_HINTS[cat] ?? ''}</span>
            </button>

            <Fold open={open}>
                <ul className="m-0 flex list-none flex-wrap gap-2 pt-0.5 pr-1 pb-3.5 pl-[26px]">
                    {items.map(t => (
                        <li
                            key={`${t.name}@${t.version}`}
                            title={`${safeText(t.name, 80)} · detected by ${safeText(t.source, 40)}`}
                            className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 transition-colors hover:bg-[var(--bg-elevated)]">
                            <i aria-hidden="true" className="size-[7px] shrink-0 rounded-full" style={{ backgroundColor: color }} />
                            <span className="text-[13px] font-semibold text-[var(--text-primary)] [overflow-wrap:anywhere]">{safeText(t.name, 80)}</span>
                            {t.version && (
                                <span className="font-mono text-[11px] text-[var(--text-muted)]">{safeText(t.version, 40)}</span>
                            )}
                        </li>
                    ))}
                </ul>
            </Fold>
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
            <ColumnHead
                icon={<Code2 size={15} />} title="Technology fingerprint" count={techs.length}
                countLabel={`${techs.length} detected`} subtitle="The software and settings detected on your site." />

            {techs.length === 0
                ? <TechEmptyState toolsUsed={toolsUsed} />
                : <div className="flex flex-col">
                    {grouped.map(([cat, items]) => <CategoryRow key={cat} cat={cat} items={items} />)}
                </div>
            }
        </section>
    );
}
