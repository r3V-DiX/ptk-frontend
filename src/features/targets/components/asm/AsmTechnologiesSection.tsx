'use client';
// src/features/targets/components/asm/AsmTechnologiesSection.tsx

import React from 'react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import type { Technology } from '../attack-surface-data';
import { Code2 } from 'lucide-react';

const CARD = 'w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';

const fadeIn = (i: number): React.CSSProperties => ({
    animation: 'ptk-fade-in 300ms ease-out both',
    animationDelay: `${Math.min(i, 8) * 45}ms`,
});

export interface AsmTechnologiesSectionProps {
    technologies: Technology[];
}

export function AsmTechnologiesSection({ technologies }: AsmTechnologiesSectionProps) {
    if (technologies.length === 0) return null;

    return (
        <section
            aria-label="Fingerprinted Technologies"
            className={`${CARD} px-6 pt-5 pb-3.5 max-sm:px-3.5`}
            style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        className="grid size-[30px] place-items-center rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        <Code2 size={16} />
                    </span>
                    <h3 className="m-0 text-[12.5px] font-bold uppercase tracking-[0.09em] text-[var(--accent-primary)]">
                        Fingerprinted Technologies
                    </h3>
                    <span className="font-mono text-[11.5px] font-semibold px-2 py-px rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        {technologies.length}
                    </span>
                </div>
            </div>
            <p className="m-0 mt-1 mb-3.5 pl-10 text-[13px] text-[var(--text-muted)] max-sm:pl-0">
                Software, frameworks, and web servers detected on exposed web services.
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0 pb-3">
                {technologies.map((t, i) => (
                    <li
                        key={`${t.name}@${t.version}`}
                        style={fadeIn(i)}
                        title={`${safeText(t.name, 80)} · detected by ${safeText(t.source, 40)}`}
                        className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 transition-colors hover:border-[var(--accent-primary)]">
                        <i aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-[var(--accent-primary)]" />
                        <span className="text-[13.5px] font-semibold text-[var(--text-primary)] break-words">
                            {safeText(t.name, 80)}
                        </span>
                        {t.version && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                {safeText(t.version, 40)}
                            </span>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}
