'use client';
// AssetHeroCard.tsx — Phase 1+2: Asset Overview Header + Risk Metric Cards

import React from 'react';
import { Globe, Wifi, Layers, ShieldAlert, ShieldCheck, ShieldOff, Activity } from 'lucide-react';
import TagPill   from '@/components/ui/TagPill';
import ScoreArc  from '@/components/ui/ScoreArc';
import TypeBadge from '@/components/targets/TypeBadge';
import { timeAgo } from '@/lib/utils/time';
import type { AssetIntelligenceProfile } from './types';

const SEV_HEX: Record<string, string> = {
    critical: '#DC2626', high: '#EA580C', medium: '#F59E0B', low: '#3B82F6', info: '#6B7280',
};

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234, 88, 12, 0.12)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220, 38, 38, 0.12)' };
}

function scoreLabel(score: number): string {
    if (score >= 85) return 'Secure';
    if (score >= 65) return 'Moderate Risk';
    if (score >= 45) return 'High Risk';
    if (score >= 20) return 'Critical Risk';
    return 'Severe';
}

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

function MetricBox({
    label, value, sub, color = 'var(--text-primary)', icon,
}: {
    label: string; value: string | number; sub?: string;
    color?: string; icon?: React.ReactNode;
}) {
    return (
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex flex-col justify-between shadow-2xs">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                {icon && <span className="text-[var(--text-muted)]">{icon}</span>}
                <span>{label}</span>
            </div>
            <span className="text-xl sm:text-2xl font-black font-mono leading-none my-1" style={{ color }}>
                {value}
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
    const subdomainCount    = intelligence.subdomains.length;

    return (
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 font-sans">
            <MetricBox
                label="Open Findings"
                value={risk.open_findings}
                sub={`${risk.total_findings} total findings`}
                color={risk.open_findings > 0 ? 'var(--sev-high-text)' : 'var(--status-success)'}
                icon={<ShieldAlert size={12} />}
            />
            <MetricBox
                label="Open Ports"
                value={intelligence.open_ports.length}
                sub={highRiskPortCount > 0 ? `${highRiskPortCount} high-risk` : 'No critical ports'}
                color={highRiskPortCount > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)'}
                icon={<Wifi size={12} />}
            />
            <MetricBox
                label="Technologies"
                value={techCount}
                sub="Detected fingerprint"
                icon={<Layers size={12} />}
            />
            <MetricBox
                label="Subdomains"
                value={subdomainCount}
                sub="Discovered surface"
                icon={<Globe size={12} />}
            />
            <MetricBox
                label="Remediation Rate"
                value={risk.total_findings > 0 ? `${Math.round((risk.fixed_findings / risk.total_findings) * 100)}%` : '—'}
                sub={`${risk.fixed_findings} fixed`}
                color={risk.total_findings > 0 && (risk.fixed_findings / risk.total_findings) >= 0.5 ? 'var(--status-success)' : 'var(--sev-medium-text)'}
                icon={<Activity size={12} />}
            />
        </div>
    );
}
