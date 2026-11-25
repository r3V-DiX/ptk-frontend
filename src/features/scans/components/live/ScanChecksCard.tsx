'use client';
// src/features/scans/components/live/ScanChecksCard.tsx
// "Checks" card: one step per real check. The grid adapts to any number of steps.

import { useDocumentHidden } from '@/hooks/use-document-hidden';
import type { LiveCheck } from '@/features/scans/lib/scan-live';
import { stagger } from '../scan-report-style';
import ScanCheckStep from './ScanCheckStep';

/** A few steps never stretch wider than this, so 1-3 checks do not become giant tiles. */
const MAX_STEP_REM = 24;

interface Props {
    checks: readonly LiveCheck[];
    /** Final AI consolidation stage, shown last and counted as a step. */
    consolidation: LiveCheck;
    finishedChecks: number;
    /** Includes the consolidation stage. */
    totalChecks: number;
    /** Real progress, 0-100. */
    percent: number;
    leaving: boolean;
}

export default function ScanChecksCard({ checks, consolidation, finishedChecks, totalChecks, percent, leaving }: Props) {
    const steps = checks.length > 0 ? [...checks, consolidation] : [];
    const hidden = useDocumentHidden();
    return (
        <section
            style={stagger(2)}
            data-paused={hidden}
            aria-labelledby="scan-checks-title"
            className={`sr-rv rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs ${leaving ? 'sr-live-leave' : ''}`}
        >
            <div className="mb-3.5 flex items-center gap-2.5">
                <h3 id="scan-checks-title" className="m-0 text-sm font-semibold text-[var(--text-primary)]">Checks</h3>
                <small className="text-[12.5px] text-[var(--text-muted)]">{finishedChecks} of {totalChecks} finished</small>
                <span className="ml-auto hidden h-1 w-36 overflow-hidden rounded-sm bg-[var(--border-subtle)] sm:block" aria-hidden>
                    <i
                        className="block h-full origin-left rounded-sm bg-[var(--accent-primary)] transition-transform duration-700 [transition-timing-function:var(--sr-ease)]"
                        style={{ transform: `scaleX(${percent / 100})` }}
                    />
                </span>
            </div>
            {checks.length === 0 ? (
                <p className="m-0 text-[13px] text-[var(--text-muted)]">Waiting for the check list…</p>
            ) : (
                <ul
                    className="m-0 grid list-none gap-2.5 p-0 [grid-template-columns:repeat(auto-fit,minmax(12.5rem,1fr))]"
                    style={{ maxWidth: `${steps.length * MAX_STEP_REM}rem` }}
                >
                    {steps.map((check, index) => (
                        <ScanCheckStep key={check.id} check={check} index={index} />
                    ))}
                </ul>
            )}
        </section>
    );
}
