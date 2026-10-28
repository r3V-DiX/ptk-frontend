'use client';
// AttackSurfaceParts.tsx — building blocks shared by the three "Attack surface" columns
// (Technologies, Open Ports, Subdomains) so they stay visually identical.

import React from 'react';
import { useCountUp } from './useIntelMotion';
import { ranTools } from '@/features/targets/components/attack-surface-data';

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
    const shown = useCountUp(count, 700);
    return (
        <div className="flex items-center justify-center flex-wrap gap-x-2.5 gap-y-1 mb-5 text-center">
            <h3 className="m-0 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">{title}</h3>
            <span title={countLabel ?? `${count}`}
                className="font-mono text-[11px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                <span aria-hidden="true">{shown}</span>
                <span className="sr-only">{count}</span>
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

/** Empty state: icon orb with a slowly rotating dashed ring, bold title, hint (may contain <CodeChip/>s). */
export function EmptyColumn({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: React.ReactNode }) {
    return (
        <div className="group flex flex-col items-center text-center">
            <div className="relative grid place-items-center size-[60px] mb-3.5 rounded-full text-[var(--accent-primary)] transition-transform duration-300 group-hover:scale-110 motion-reduce:group-hover:scale-100"
                style={{ background: 'radial-gradient(closest-side, var(--accent-subtle), transparent 72%)' }}>
                <span aria-hidden="true" className="absolute inset-1.5 rounded-full border-[1.5px] border-dashed"
                    style={{ borderColor: 'color-mix(in srgb, var(--accent-primary) 35%, transparent)', animation: 'ptk-spin 24s linear infinite' }} />
                <span aria-hidden="true">{icon}</span>
            </div>
            <b className="text-sm font-semibold text-[var(--text-primary)] mb-1.5">{title}</b>
            <p className="m-0 text-[13px] leading-relaxed text-[var(--text-muted)] max-w-[260px]">{hint}</p>
        </div>
    );
}

/**
 * Empty state that reflects what actually happened: if one of the `tools` already ran in the recent
 * scans, say it found nothing; otherwise say it has not been scanned and which tool to run.
 */
export function EmptyByScan({ icon, noun, tools, toolsUsed }: {
    icon: React.ReactNode; noun: string; tools: string[]; toolsUsed?: string[];
}) {
    const ran = ranTools(toolsUsed, tools);
    const chips = (list: string[], joiner: string) => list.map((t, i) => (
        <React.Fragment key={t}>{i > 0 && ` ${joiner} `}<CodeChip>{t}</CodeChip></React.Fragment>
    ));

    return ran.length > 0
        ? <EmptyColumn icon={icon} title={`No ${noun} found`} hint={<>{chips(ran, '·')} ran — nothing found.</>} />
        : <EmptyColumn icon={icon} title="Not scanned yet" hint={<>Run {chips(tools, 'or')}.</>} />;
}
