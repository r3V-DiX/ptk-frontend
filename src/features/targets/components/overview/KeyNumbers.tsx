'use client';
// src/features/targets/components/overview/KeyNumbers.tsx
// Hero zone 3: four key numbers, each with a one-line plain explanation (also shown on hover).

import { CountValue } from './CountValue';
import type { CssVars } from './overview-helpers';

interface KeyNumbersProps {
    isGroup: boolean;
    /** Total scans, or the number of assets for a group. */
    total: number;
    /** Counted from the loaded scans; `null` hides the line (group targets, or scans not loaded). */
    outcomes: { completed: number; failed: number } | null;
    open: number;
    /** Open findings that are critical or high: tints the number. */
    urgent: boolean;
    fixed: number;
    /** `null` when there are no findings at all: the tile is hidden. */
    fixRate: number | null;
}

interface Tile {
    label: string;
    value: number;
    suffix?: string;
    note: string;
    hover: string;
    tone?: 'urgent';
}

export function KeyNumbers({ isGroup, total, outcomes, open, urgent, fixed, fixRate }: KeyNumbersProps) {
    const tiles: Tile[] = [
        isGroup
            ? { label: 'Subdomains', value: total, note: 'Assets in this group.', hover: 'How many subdomains this group covers.' }
            : {
                label: 'Total scans',
                value: total,
                note: outcomes ? `${outcomes.completed} completed · ${outcomes.failed} failed or stopped` : 'Scans run on this target.',
                hover: 'All scans run on this target. Failed or stopped includes cancelled and timed-out scans.',
            },
        { label: 'Open findings', value: open, note: 'Problems not fixed yet.', hover: 'Findings that are still open.', tone: urgent ? 'urgent' : undefined },
        { label: 'Fixed', value: fixed, note: 'Findings marked as fixed.', hover: 'Findings that have been fixed.' },
        ...(fixRate === null ? [] : [{ label: 'Fix rate', value: fixRate, suffix: '%', note: 'Fixed findings divided by all findings.', hover: 'The share of all findings that are fixed.' }]),
    ];

    return (
        <div className="p-[18px_24px_20px]">
            <div className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]">Key numbers</div>
            <div className="grid grid-cols-2 gap-2.5 [&>*:last-child:nth-child(odd)]:col-span-2">
                {tiles.map((t, i) => {
                    const style: CssVars = { '--i': i };
                    return (
                        <div key={t.label} tabIndex={0} title={t.hover} style={style} className="ovw-kt ovw-rv min-w-0 cursor-default rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-[11px_14px] outline-offset-2">
                            <div className="truncate text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">{t.label}</div>
                            <b className={`mt-1 block font-mono text-[24px] font-semibold leading-none tracking-[-0.04em] ${t.tone === 'urgent' ? 'text-[var(--sev-high-text)]' : 'text-[var(--text-primary)]'}`}>
                                <CountValue value={t.value} suffix={t.suffix} delayMs={100 + i * 50} durationMs={600} />
                            </b>
                            <small className="mt-1 block truncate text-[11.5px] leading-snug text-[var(--text-muted)]">{t.note}</small>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
