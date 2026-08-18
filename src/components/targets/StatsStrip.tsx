'use client';

import {
    Warning as AlertTriangle,
    Globe,
    Sparkle as Sparkles,
    Stack as Layers,
} from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { scoreToGrade } from '@/app/dashboard/targets/shared';

export default function StatsStrip({
    targets,
    activeRiskFilter,
    onSelectFilter,
}: {
    targets: ApiTarget[];
    activeRiskFilter: string;
    onSelectFilter: (risk: string) => void;
}) {
    const real = targets.filter(t => !t.is_group);
    const totalAssets = real.length;
    const atRisk = real.filter(t => t.stats?.score != null && t.stats.score < 65).length;
    const critHigh = real.reduce((s, t) =>
        s + (t.stats?.open_by_severity?.critical ?? 0) + (t.stats?.open_by_severity?.high ?? 0), 0);
    const scanned = real.filter(t => t.stats?.score != null);
    const unscanned = real.filter(t => t.stats?.score == null).length;
    const avgScore = scanned.length > 0
        ? Math.round(scanned.reduce((s, t) => s + t.stats!.score!, 0) / scanned.length)
        : null;
    const gradeInfo = avgScore != null ? scoreToGrade(avgScore) : null;

    const cards = [
        {
            id: '',
            label: 'Total Attack Surface',
            value: String(totalAssets),
            color: 'text-[var(--text-primary)]',
            sub: `${targets.filter(t => t.is_group).length} scope groups`,
            icon: Globe,
            badge: `${unscanned} unscanned`,
            badgeColor: unscanned > 0 ? 'var(--sev-medium-text)' : 'var(--status-success)',
        },
        {
            id: 'risk',
            label: 'Perimeter Risk Exposure',
            value: String(atRisk),
            color: atRisk > 0 ? 'text-[var(--sev-high-text)]' : 'text-[var(--status-success)]',
            sub: atRisk > 0 ? 'Grade C/D/F assets' : 'All assets hardened',
            icon: AlertTriangle,
            badge: atRisk > 0 ? `${Math.round((atRisk / (totalAssets || 1)) * 100)}% of scope` : '0% breach risk',
            badgeColor: atRisk > 0 ? 'var(--sev-high-text)' : 'var(--status-success)',
        },
        {
            id: 'critical',
            label: 'High & Critical Flaws',
            value: String(critHigh),
            color: critHigh > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--status-success)]',
            sub: 'Open blast radius',
            icon: Layers,
            badge: critHigh > 0 ? 'Immediate Fix Required' : 'Clean Perimeter',
            badgeColor: critHigh > 0 ? 'var(--sev-critical-text)' : 'var(--status-success)',
        },
        {
            id: 'health',
            label: 'Portfolio Resilience',
            value: gradeInfo?.grade ?? '—',
            color: gradeInfo ? '' : 'text-[var(--text-muted)]',
            colorCustom: gradeInfo?.color,
            sub: avgScore != null ? `Mean score: ${avgScore}/100` : 'Awaiting baseline audit',
            icon: Sparkles,
            badge: avgScore != null ? `Health: ${avgScore}%` : 'Unrated',
            badgeColor: gradeInfo?.color || 'var(--text-muted)',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 py-1">
            {cards.map(c => {
                const Icon = c.icon;
                const isSelected = activeRiskFilter === c.id && c.id !== '';
                return (
                    <div
                        key={c.label}
                        onClick={() => {
                            if (c.id === 'risk') onSelectFilter(activeRiskFilter === 'high' ? '' : 'high');
                            else if (c.id === 'critical') onSelectFilter(activeRiskFilter === 'critical' ? '' : 'critical');
                            else if (c.id === '') onSelectFilter('');
                        }}
                        className={`p-4 rounded-2xl bg-[var(--bg-card)] border transition-all duration-200 flex items-center justify-between relative overflow-hidden shadow-2xs group ${
                            isSelected
                                ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 bg-[var(--bg-elevated)]'
                                : 'border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]'
                        } ${c.id ? 'cursor-pointer' : ''}`}
                    >
                        <div
                            className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-5 pointer-events-none transition-all group-hover:scale-125"
                            style={{ backgroundColor: c.colorCustom || 'var(--accent-primary)' }}
                        />

                        <div className="min-w-0 flex-1 pr-2">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                                    {c.label}
                                </span>
                            </div>
                            <div
                                className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${c.color}`}
                                style={c.colorCustom ? { color: c.colorCustom } : undefined}
                            >
                                {c.value}
                            </div>
                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                <span className="text-[11px] text-[var(--text-muted)] truncate">
                                    {c.sub}
                                </span>
                                <span
                                    className="text-[9.5px] font-mono font-bold px-1.5 py-0.2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                                    style={{ color: c.badgeColor }}
                                >
                                    {c.badge}
                                </span>
                            </div>
                        </div>

                        <div
                            className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:scale-105 transition-all flex-shrink-0 shadow-2xs"
                            style={isSelected ? { color: 'var(--accent-primary)', borderColor: 'var(--accent-border)' } : undefined}
                        >
                            <Icon size={20} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
