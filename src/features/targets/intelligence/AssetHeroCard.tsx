'use client';
// AssetHeroCard.tsx — Phase 1+2: Asset Overview Header + Risk Metric strip
// Presented as one open horizontal strip (no per-metric cards); the parent surface supplies the chrome.

import React from 'react';
import { Globe, Wifi, Layers, ShieldAlert, Activity } from 'lucide-react';
import { useCountUp } from './useIntelMotion';
import { normalizeSubdomains } from '@/features/targets/components/attack-surface-data';
import type { AssetIntelligenceProfile } from './types';

export function AssetHeroCardSkeleton() {
    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs p-5 animate-pulse">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[0, 1, 2, 3, 4].map(i => (
                    <div key={i} className="h-16 rounded-xl bg-[var(--bg-elevated)]" />
                ))}
            </div>
        </div>
    );
}

function Metric({
    label, numeric, suffix = '', fallback = '—', sub, color = 'var(--text-primary)', icon,
}: {
    label: string;
    /** Number to count up to; `null` renders `fallback` as-is. */
    numeric: number | null;
    suffix?: string;
    fallback?: string;
    sub?: string;
    color?: string;
    icon?: React.ReactNode;
}) {
    const animated = useCountUp(numeric ?? 0);
    const final = numeric === null ? fallback : `${numeric}${suffix}`;

    return (
        <div className="relative px-5 py-4 rounded-2xl flex flex-col min-w-0 transition-colors hover:bg-[var(--bg-elevated)] lg:[&:not(:first-child)]:before:content-[''] lg:[&:not(:first-child)]:before:absolute lg:[&:not(:first-child)]:before:left-0 lg:[&:not(:first-child)]:before:top-[24%] lg:[&:not(:first-child)]:before:bottom-[24%] lg:[&:not(:first-child)]:before:w-px lg:[&:not(:first-child)]:before:bg-[var(--border-default)]">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {icon && <span aria-hidden="true">{icon}</span>}
                <span>{label}</span>
            </div>
            <span className="text-2xl sm:text-3xl font-black font-mono leading-none mt-3 mb-2 tabular-nums" style={{ color }}>
                <span aria-hidden="true">{numeric === null ? fallback : `${animated}${suffix}`}</span>
                <span className="sr-only">{final}</span>
            </span>
            {sub && <span className="text-[11px] text-[var(--text-muted)] truncate">{sub}</span>}
        </div>
    );
}

interface Props {
    intel: AssetIntelligenceProfile;
}

export function AssetHeroCard({ intel }: Props) {
    const { risk, intelligence } = intel;

    const highRiskPortCount = intelligence.high_risk_ports.length;
    const techCount         = intelligence.tech_stack.length;
    const subdomainCount    = normalizeSubdomains(intelligence.subdomains).length;
    const fixRatio          = risk.total_findings > 0 ? risk.fixed_findings / risk.total_findings : null;

    return (
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1 font-sans">
            <Metric
                label="Open Findings"
                numeric={risk.open_findings}
                sub={`${risk.total_findings} total findings`}
                color={risk.open_findings > 0 ? 'var(--sev-high-text)' : 'var(--status-success)'}
                icon={<ShieldAlert size={12} />}
            />
            <Metric
                label="Open Ports"
                numeric={intelligence.open_ports.length}
                sub={highRiskPortCount > 0 ? `${highRiskPortCount} high-risk` : 'No critical ports'}
                color={highRiskPortCount > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)'}
                icon={<Wifi size={12} />}
            />
            <Metric
                label="Technologies"
                numeric={techCount}
                sub="Detected fingerprint"
                icon={<Layers size={12} />}
            />
            <Metric
                label="Subdomains"
                numeric={subdomainCount}
                sub="Discovered surface"
                icon={<Globe size={12} />}
            />
            <Metric
                label="Remediation Rate"
                numeric={fixRatio === null ? null : Math.round(fixRatio * 100)}
                suffix="%"
                color={fixRatio !== null && fixRatio >= 0.5 ? 'var(--status-success)' : 'var(--sev-medium-text)'}
                icon={<Activity size={12} />}
            />
        </div>
    );
}
