'use client';

import { useState } from 'react';
import { CaretDown as ChevronDown, CaretRight as ChevronRight, Clock } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { riskMeta, timeAgo, scoreToGrade } from '@/app/dashboard/targets/shared';
import SeverityBar from '@/components/targets/SeverityBar';
import TargetRow from '@/components/targets/TargetRow';

export default function GroupRow({
    group,
    items,
    expanded,
    onToggle,
    selected,
    onSelect,
    onClick,
    onSelectChild,
    selectedIds,
    onDeleteChild,
}: {
    group: ApiTarget;
    items: ApiTarget[];
    expanded: boolean;
    onToggle: () => void;
    selected: boolean;
    onSelect: (id: string) => void;
    onClick: (id: string) => void;
    onSelectChild: (id: string) => void;
    selectedIds: Set<string>;
    onDeleteChild?: (id: string) => void;
}) {
    const [hover, setHover] = useState(false);
    const rawScore = group.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const childCount = items.length || group.stats?.child_count || 0;
    const crit = group.stats?.open_by_severity?.critical ?? 0;
    const high = group.stats?.open_by_severity?.high ?? 0;
    const med  = group.stats?.open_by_severity?.medium ?? 0;
    const low  = group.stats?.open_by_severity?.low ?? 0;

    return (
        <>
            <div
                onMouseEnter={() => setHover(true)}
                onMouseLeave={() => setHover(false)}
                onClick={() => onClick(group.id)}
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
                <div onClick={e => { e.stopPropagation(); onSelect(group.id); }} className="flex items-center justify-center">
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

                {/* Group Host + Expand Accordion */}
                <div className="flex items-center gap-2.5 min-w-0" onClick={() => onClick(group.id)}>
                    <button
                        type="button"
                        onClick={e => { e.stopPropagation(); onToggle(); }}
                        className="p-1 rounded-md hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer bg-transparent border-none"
                    >
                        {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                    <span className="text-sm sm:text-[15px] font-bold font-mono text-[var(--text-primary)] truncate">
                        {group.host}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-[10px] font-mono font-bold flex-shrink-0">
                        GROUP
                    </span>
                    <span className="text-xs text-[var(--text-muted)] flex-shrink-0">
                        {childCount} {childCount === 1 ? 'asset' : 'assets'}
                    </span>
                </div>

                {/* Grade Box */}
                <div
                    className="flex flex-col items-center justify-center w-12 h-11 rounded-xl border shadow-2xs"
                    style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40` }}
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

                {/* Last Scanned */}
                <div className="tgt-col-lastscan flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Clock size={13} className="opacity-60 flex-shrink-0" />
                    <span className="truncate">{timeAgo(group.last_scanned_at)}</span>
                </div>

                {/* Scans Count */}
                <div className="tgt-col-scans flex items-center justify-end">
                    <span className="text-xs font-mono font-medium text-[var(--text-muted)]">
                        {group.stats?.total_scans ?? 0} { (group.stats?.total_scans ?? 0) === 1 ? 'scan' : 'scans' }
                    </span>
                </div>
            </div>

            {/* Expanded Child Targets */}
            {expanded && items.map(child => (
                <div key={child.id} className="pl-6 bg-[var(--bg-elevated)]/30 border-b border-[var(--border-subtle)]">
                    <TargetRow
                        target={child}
                        selected={selectedIds.has(child.id)}
                        onSelect={onSelectChild}
                        onClick={onClick}
                        onDelete={onDeleteChild ?? (() => {})}
                    />
                </div>
            ))}
        </>
    );
}
