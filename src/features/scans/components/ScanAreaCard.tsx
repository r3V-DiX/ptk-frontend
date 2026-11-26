'use client';
// src/features/scans/components/ScanAreaCard.tsx
// Collapsed "Results by area" disclosure: the five busiest categories, coloured by their worst severity.

import { useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { SEVERITY_COLOR, pluralise, summariseAreas } from '@/features/scans/lib/scan-metrics';
import { stagger } from './scan-report-style';

interface Props {
    findings: Finding[];
}

const OWASP_2025_NAMES: Record<string, string> = {
    'A01:2025': 'Broken Access Control',
    'A02:2025': 'Security Misconfiguration',
    'A03:2025': 'Software Supply Chain Failures',
    'A04:2025': 'Cryptographic Failures',
    'A05:2025': 'Injection',
    'A06:2025': 'Insecure Design',
    'A07:2025': 'Authentication Failures',
    'A08:2025': 'Software or Data Integrity Failures',
    'A09:2025': 'Security Logging and Alerting Failures',
    'A10:2025': 'Mishandling of Exceptional Conditions',
};

function formatAreaLabel(code: string): string {
    const name = OWASP_2025_NAMES[code];
    return name ? `${code} · ${name}` : code;
}

export default function ScanAreaCard({ findings }: Props) {
    const [open, setOpen] = useState(false);
    const bodyId = useId();
    const areas = useMemo(() => summariseAreas(findings), [findings]);
    const busiest = areas[0]?.count ?? 1;

    return (
        <section
            style={stagger(2)}
            className="sr-rv overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs"
        >
            <button
                type="button"
                onClick={() => setOpen(value => !value)}
                aria-expanded={open}
                aria-controls={bodyId}
                className="group relative z-[1] flex w-full cursor-pointer items-center gap-2.5 px-5 py-3.5 text-left"
            >
                <span className="text-sm font-semibold text-[var(--text-primary)]">Results by OWASP Top 10 (2025)</span>
                <small className="text-[12.5px] text-[var(--text-muted)] max-sm:hidden">
                    {pluralise(areas.length, 'category', 'categories')}, coloured by highest risk
                </small>
                <ChevronDown
                    size={16}
                    className={`ml-auto shrink-0 text-[var(--text-muted)] transition-[transform,color] duration-[450ms] [transition-timing-function:var(--sr-spring)] group-hover:text-[var(--accent-primary)] ${
                        open ? 'rotate-180' : ''
                    }`}
                />
            </button>
            <div id={bodyId} className="sr-collapse" data-open={open} inert={!open}>
                <div>
                    <div className="sr-collapse-in grid gap-x-10 gap-y-3 px-5 pb-5 pt-1.5 lg:grid-cols-2">
                        {areas.length === 0 ? (
                            <p className="m-0 text-[13.5px] text-[var(--text-muted)]">Nothing to show. No findings were recorded.</p>
                        ) : (
                            areas.map(area => (
                                <div key={area.name} className="group/bar">
                                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px] font-medium text-[var(--text-primary)]">
                                        <span className="truncate" title={formatAreaLabel(area.name)}>{formatAreaLabel(area.name)}</span>
                                        <small className="shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
                                            {pluralise(area.count, 'result')}
                                        </small>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                                        <div
                                            className="h-full rounded-full transition-[width] duration-[1100ms] [transition-timing-function:var(--sr-ease)]"
                                            style={{
                                                width: open ? `${Math.max(8, (area.count / busiest) * 100)}%` : 0,
                                                backgroundColor: SEVERITY_COLOR[area.worst],
                                            }}
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
