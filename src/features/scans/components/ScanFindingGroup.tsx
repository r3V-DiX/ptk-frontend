'use client';
// src/features/scans/components/ScanFindingGroup.tsx
// A labelled group of finding cards: small uppercase heading, count, hint and a divider line.

import type { ReactNode } from 'react';
import { pluralise } from '@/features/scans/lib/scan-metrics';

interface Props {
    title: string;
    color: string;
    count: number;
    hint?: string;
    /** When set, the group can be collapsed; `collapsed` hides its cards. */
    collapsed?: boolean;
    onToggle?: () => void;
    children: ReactNode;
}

export default function ScanFindingGroup({ title, color, count, hint, collapsed = false, onToggle, children }: Props) {
    return (
        <section className={collapsed ? 'mb-3' : 'mb-6'} aria-label={title}>
            <div className="mb-3 flex items-center gap-2.5 px-0.5">
                <h3 className="m-0 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.07em] text-[var(--text-muted)]">
                    <i className="size-2 rounded-full" style={{ backgroundColor: color }} />
                    {title}
                </h3>
                <span className="text-[12.5px] text-[var(--text-muted)]">
                    {pluralise(count, 'item')}
                    {hint ? ` · ${hint}` : ''}
                </span>
                <span aria-hidden className="ml-1 h-px flex-1 bg-[var(--border-subtle)]" />
                {onToggle && (
                    <button
                        type="button"
                        onClick={onToggle}
                        aria-expanded={!collapsed}
                        className="cursor-pointer rounded-[7px] px-2.5 py-1 text-[12.5px] font-semibold text-[var(--accent-primary-text)] transition-colors hover:bg-[var(--accent-subtle)]"
                    >
                        {collapsed ? 'Show' : 'Hide'}
                    </button>
                )}
            </div>
            {!collapsed && <div className="flex flex-col gap-2.5">{children}</div>}
        </section>
    );
}
