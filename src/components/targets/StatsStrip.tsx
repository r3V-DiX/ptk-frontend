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
        <section aria-labelledby="targets-overview-title" className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
                <h2
                    id="targets-overview-title"
                    className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
                >
                    <span className="size-1.5 rounded-full bg-indigo-500" />
                    Target Attack Surface &amp; Perimeter Risk Telemetry
                </h2>
                <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
                    Live Inventory Status
                </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                            className={`p-3.5 rounded-xl border bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all ${
                                isSelected
                                    ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-[var(--bg-elevated)]'
                                    : 'border-[var(--border-default)] hover:bg-[var(--bg-elevated)]'
                            } ${c.id ? 'cursor-pointer' : ''}`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                                        <Icon size={14} weight="bold" />
                                    </div>
                                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                                        {c.label}
                                    </span>
                                </div>
                                <span
                                    className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] shrink-0"
                                    style={{ color: c.badgeColor }}
                                >
                                    {c.badge}
                                </span>
                            </div>

                            <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
                                <div
                                    className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${c.color}`}
                                    style={c.colorCustom ? { color: c.colorCustom } : undefined}
                                >
                                    {c.value}
                                </div>
                                <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
                                    {c.sub}
                                </span>
                            </div>

                            <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                        backgroundColor: c.colorCustom || (c.id === 'critical' ? 'var(--sev-critical-text)' : c.id === 'risk' ? 'var(--sev-high-text)' : '#6366f1'),
                                        width: '100%',
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
