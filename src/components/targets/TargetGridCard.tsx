'use client';

import { useRouter } from 'next/navigation';
import { Clock, Play, TreeStructure as Network, Trash as Trash2 } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { timeAgo, scoreToGrade } from '@/app/dashboard/targets/shared';
import TypeBadge from '@/components/targets/TypeBadge';

export default function TargetGridCard({
    target,
    selected,
    onSelect,
    onClick,
    onDelete,
}: {
    target: ApiTarget;
    selected: boolean;
    onSelect: (id: string) => void;
    onClick: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const router = useRouter();
    const rawScore = target.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg, glow: gradeGlow } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)', glow: 'transparent' };
    const crit = target.stats?.open_by_severity?.critical ?? 0;
    const high = target.stats?.open_by_severity?.high ?? 0;
    const med  = target.stats?.open_by_severity?.medium ?? 0;
    const low  = target.stats?.open_by_severity?.low ?? 0;
    const totalFlaws = crit + high + med + low;

    return (
        <div
            onClick={() => onClick(target.id)}
            className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between relative overflow-hidden group shadow-2xs ${
                selected
                    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 bg-[var(--accent-subtle)]/40'
                    : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]'
            }`}
        >
            {/* Top Row: Checkbox, Host, Grade Pill */}
            <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                            onClick={e => { e.stopPropagation(); onSelect(target.id); }}
                            className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all cursor-pointer flex-shrink-0 ${
                                selected
                                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                                    : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                            }`}
                        >
                            {selected && (
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                    <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                        </div>
                        <span className="font-mono font-bold text-sm text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                            {target.host}
                        </span>
                    </div>

                    <div
                        className="flex items-center justify-center w-8 h-8 rounded-xl border shadow-2xs flex-shrink-0"
                        style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40`, boxShadow: `0 0 8px ${gradeGlow}` }}
                    >
                        <span className="text-sm font-black" style={{ color: gradeColor }}>
                            {grade}
                        </span>
                    </div>
                </div>

                {/* Subtitle / Type */}
                <div className="flex items-center gap-2 mb-4 flex-wrap">
                    {target.type && <TypeBadge type={target.type} size="sm" />}
                    {target.is_group && (
                        <span className="px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-[10px] font-mono font-bold">
                            GROUP
                        </span>
                    )}
                    {target.tags?.map((t, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] font-mono">
                            {t}
                        </span>
                    ))}
                </div>
            </div>

            {/* Bottom Row: Flaws Breakdown & Quick Actions */}
            <div className="pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <Clock size={12} className="opacity-60" />
                        <span>{timeAgo(target.last_scanned_at)}</span>
                    </div>
                    <span className="text-xs font-mono font-bold" style={{ color: totalFlaws > 0 ? 'var(--sev-high-text)' : 'var(--status-success)' }}>
                        {totalFlaws} {totalFlaws === 1 ? 'flaw' : 'flaws'}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                    <button
                        type="button"
                        onClick={() => router.push(`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&preset=quick`)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer shadow-2xs"
                    >
                        <Play size={11} weight="fill" />
                        <span>Run Scan</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push(`/dashboard/graph?target=${encodeURIComponent(target.id)}`)}
                        title="Explore Threat Graph"
                        className="p-1.5 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer shadow-2xs"
                    >
                        <Network size={13} />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(target.id)}
                        title="Delete Target"
                        className="p-1.5 rounded-xl bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs"
                    >
                        <Trash2 size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}
