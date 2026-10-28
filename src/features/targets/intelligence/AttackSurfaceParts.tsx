'use client';
// AttackSurfaceParts.tsx — building blocks shared by the three "Attack surface" columns
// (Technologies, Open Ports, Subdomains) so they stay visually identical.

import React from 'react';

/** Column wrapper: equal width, soft hover background, short vertical hairline on the left (lg+, not first column). */
export function columnClass(withHairline: boolean): string {
    return [
        'relative min-w-0 rounded-2xl px-5 pt-6 pb-7 transition-colors hover:bg-[var(--bg-elevated)]',
        withHairline
            ? "lg:before:content-[''] lg:before:absolute lg:before:left-0 lg:before:top-[14%] lg:before:bottom-[14%] lg:before:w-px lg:before:bg-[var(--border-default)]"
            : '',
    ].join(' ');
}

/** Centered column head: label + count badge, optional trailing action (e.g. "Bulk scan →"). */
export function ColumnHead({ title, count, action, countLabel }: {
    title: string; count: number; action?: React.ReactNode; countLabel?: string;
}) {
    return (
        <div className="flex items-center justify-center flex-wrap gap-x-2.5 gap-y-1 mb-5 text-center">
            <h3 className="m-0 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">{title}</h3>
            <span title={countLabel ?? `${count}`}
                className="font-mono text-[11px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                {count}
            </span>
            {action}
        </div>
    );
}

/** Inline code chip used inside empty-state hints. */
export function CodeChip({ children }: { children: React.ReactNode }) {
    return (
        <code className="font-mono text-xs px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)]">
            {children}
        </code>
    );
}

/** Empty state: dashed-ring icon orb, bold title, hint (may contain <CodeChip/>s). */
export function EmptyColumn({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: React.ReactNode }) {
    return (
        <div className="flex flex-col items-center text-center">
            <div className="relative grid place-items-center size-[60px] mb-3.5 rounded-full text-[var(--accent-primary)]"
                style={{ background: 'radial-gradient(closest-side, var(--accent-subtle), transparent 72%)' }}>
                <span aria-hidden="true" className="absolute inset-1.5 rounded-full border-[1.5px] border-dashed"
                    style={{ borderColor: 'color-mix(in srgb, var(--accent-primary) 35%, transparent)' }} />
                <span aria-hidden="true">{icon}</span>
            </div>
            <b className="text-sm font-semibold text-[var(--text-primary)] mb-1.5">{title}</b>
            <p className="m-0 text-[13px] leading-relaxed text-[var(--text-muted)] max-w-[260px]">{hint}</p>
        </div>
    );
}
