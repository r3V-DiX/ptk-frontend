'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Play, TreeStructure as Network, Trash as Trash2 } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { riskMeta, timeAgo, scoreToGrade } from '@/app/dashboard/targets/shared';
import TypeBadge from '@/components/targets/TypeBadge';
import SeverityBar from '@/components/targets/SeverityBar';

export default function TargetRow({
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
    const [hover, setHover] = useState(false);
    const rawScore = target.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg, glow: gradeGlow } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)', glow: 'transparent' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const crit = target.stats?.open_by_severity?.critical ?? 0;
    const high = target.stats?.open_by_severity?.high ?? 0;
    const med  = target.stats?.open_by_severity?.medium ?? 0;
    const low  = target.stats?.open_by_severity?.low ?? 0;

    const isUnscanned = !target.last_scanned_at;

    return (
        <div
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onClick={() => onClick(target.id)}
            className={`grid grid-cols-[40px_1fr_85px_140px_140px_120px] items-center gap-4 px-6 py-4 border-b border-[var(--border-subtle)] transition-all cursor-pointer ${
                selected
                    ? 'bg-[var(--accent-subtle)]/70'
                    : hover
                    ? 'bg-[var(--bg-elevated)]'
                    : 'bg-[var(--bg-card)]'
            }`}
            style={{ borderLeft: `3px solid ${accentColor}` }}
        >
            {/* Checkbox */}
            <div onClick={e => { e.stopPropagation(); onSelect(target.id); }} className="flex items-center justify-center">
                <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                    selected
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-2xs'
                        : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                }`}>
                    {selected && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    )}
                </div>
            </div>

            {/* Host + Type Badge + Tags */}
            <div className="flex items-center gap-3 min-w-0 overflow-hidden">
                <div
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        isUnscanned
                            ? 'bg-[var(--text-muted)]'
                            : (crit > 0 || high > 0)
                            ? 'bg-[var(--sev-critical)] animate-pulse'
                            : 'bg-[var(--status-success)]'
                    }`}
                    title={isUnscanned ? 'Unscanned' : `${target.host} active`}
                />
                <span className="text-sm sm:text-[14.5px] font-semibold font-mono text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors truncate">
                    {target.host}
                </span>
                {target.type && <TypeBadge type={target.type} size="sm" />}
                {target.name && (
                    <span className="text-xs text-[var(--text-muted)] truncate hidden sm:inline">
                        ({target.name})
                    </span>
                )}
            </div>

            {/* Security Grade Box */}
            <div
                className="flex flex-col items-center justify-center w-12 h-11 rounded-xl border shadow-2xs transition-transform group-hover:scale-105"
                style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40`, boxShadow: `0 0 12px ${gradeGlow}` }}
            >
                <span className="text-lg font-black leading-none" style={{ color: gradeColor }}>
                    {grade}
                </span>
                <span className="text-[10px] font-mono font-bold mt-0.5 opacity-80" style={{ color: gradeColor }}>
                    {score ?? '—'}
                </span>
            </div>

            {/* Severity Breakdown Bar */}
            <div className="tgt-col-findings">
                <SeverityBar crit={crit} high={high} med={med} low={low} />
            </div>

            {/* Last Scanned Timestamp */}
            <div className="tgt-col-lastscan flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Clock size={13} className="opacity-60 flex-shrink-0" />
                <span className="truncate">{timeAgo(target.last_scanned_at)}</span>
            </div>

            {/* Quick Actions & Scans count */}
            <div className="tgt-col-scans flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                {hover ? (
                    <div className="flex items-center gap-1.5 animate-fadeIn">
                        <button
                            type="button"
                            onClick={() => router.push(`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&preset=quick`)}
                            title={`Run Quick Scan on ${target.host}`}
                            className="p-1.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer shadow-2xs"
                        >
                            <Play size={13} weight="fill" />
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push(`/dashboard/graph?target=${encodeURIComponent(target.id)}`)}
                            title={`Explore ${target.host} in Threat Graph`}
                            className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer shadow-2xs"
                        >
                            <Network size={13} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDelete(target.id)}
                            title={`Delete ${target.host}`}
                            className="p-1.5 rounded-lg bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs"
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                ) : (
                    <span className="text-xs font-mono font-medium text-[var(--text-muted)]">
                        {target.stats?.total_scans ?? 0} { (target.stats?.total_scans ?? 0) === 1 ? 'scan' : 'scans' }
                    </span>
                )}
            </div>
        </div>
    );
}
