'use client';
// AttackSurfaceParts.tsx — building blocks shared by the three "Attack surface" columns
// (Technologies, Open Ports, Subdomains) so they stay visually identical.

import React from 'react';
import { ranTools } from '@/features/targets/components/attack-surface-data';

/** Column wrapper: equal width, hairline on the left once the columns sit side by side (1100px+, not first column). */
export function columnClass(withHairline: boolean): string {
    return [
        'relative min-w-0 px-5 pt-5 pb-6',
        withHairline
            ? "min-[1100px]:before:content-[''] min-[1100px]:before:absolute min-[1100px]:before:left-0 min-[1100px]:before:top-4 min-[1100px]:before:bottom-4 min-[1100px]:before:w-px min-[1100px]:before:bg-[var(--border-subtle)]"
            : '',
    ].join(' ');
}

/** Column head: icon tile, brand-colored label, count badge, subtitle and an optional trailing action. */
export function ColumnHead({ icon, title, count, subtitle, action, countLabel }: {
    icon: React.ReactNode; title: string; count: number; subtitle: string; action?: React.ReactNode; countLabel?: string;
}) {
    return (
        <div className="mb-3.5">
            <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">{icon}</span>
                    <h3 className="m-0 text-xs font-bold uppercase tracking-[0.09em] text-[var(--accent-primary)]">{title}</h3>
                    <span title={countLabel ?? `${count}`}
                        className="font-mono text-[11px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        {count}
                    </span>
                </div>
                {action}
            </div>
            <p className="m-0 mt-1 pl-[38px] text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>
    );
}

/** Height-animated disclosure body (about 200ms; collapsed to instant by the global reduced-motion rule). */
export function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
    return (
        <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
            <div className="overflow-hidden" inert={!open}>{children}</div>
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
