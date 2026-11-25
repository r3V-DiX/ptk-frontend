'use client';
// src/features/scans/components/ScanFindingDetails.tsx
// Technical panel of a finding card: one facts strip (risk score, CWE, OWASP, first seen,
// times seen), then evidence and fix steps. Mounted the first time the card is expanded,
// so long lists stay cheap. All scan text is rendered as React text, never as HTML.

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, WrapText } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { useAfterMount } from '@/hooks/use-after-mount';
import { useCountUp } from '@/hooks/use-count-up';
import { ageLabelVerbose } from '@/lib/utils/time';
import { cvssToSeverity, getSeverityConfig } from '@/lib/utils/severity';
import { SEVERITY_COLOR } from '@/features/scans/lib/scan-metrics';
import {
    cleanEvidence,
    copyText,
    formatCweTag,
    getFixSteps,
    normaliseCategory,
    parseEvidence,
    plainEvidence,
} from '@/features/scans/lib/scan-findings-utils';
import { cssVars } from './scan-report-style';

const METER_RADIUS = 38;
const METER_CIRCUMFERENCE = 2 * Math.PI * METER_RADIUS;
const MAX_CVSS = 10;
const SCALE_BANDS: readonly { flex: number; color: string }[] = [
    { flex: 4, color: SEVERITY_COLOR.low },
    { flex: 3, color: SEVERITY_COLOR.medium },
    { flex: 2, color: SEVERITY_COLOR.high },
    { flex: 1, color: SEVERITY_COLOR.critical },
];

const CELL = 'sr-stag min-w-0 bg-[var(--bg-elevated)] px-4 py-3 transition-colors hover:bg-[color-mix(in_srgb,var(--sr-c)_6%,var(--bg-elevated))]';
const LABEL = 'text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-faint)]';
const VALUE = 'm-0 mt-0.5 break-words text-[13.5px] font-semibold text-[var(--text-primary)]';

/** Real CVSS only. Findings the scanner did not score show "Not scored", never an estimate. */
function readScore(finding: Finding): number | null {
    const raw = finding.cvss_score;
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(MAX_CVSS, Math.max(0, raw)) : null;
}

/** Remounted on every open (keyed by the card), so the ring, marker and count-up replay. */
function RiskCell({ score }: { score: number | null }) {
    const animateIn = useAfterMount();
    const shown = useCountUp(Math.round((score ?? 0) * 10), 900, 250) / 10;
    const scored = score !== null;
    const band = cvssToSeverity(score ?? 0);
    const color = !scored || score === 0 ? 'var(--text-faint)' : SEVERITY_COLOR[band];
    const rating = !scored ? 'Not scored' : score === 0 ? 'None' : getSeverityConfig(band).label;

    return (
        <div className="sr-stag col-span-2 grid min-w-0 grid-cols-[56px_minmax(0,1fr)] items-center gap-x-3.5 bg-[var(--bg-elevated)] px-4 py-3 @3xl:col-span-1" style={cssVars({ '--n': 0 })}>
            <dd className="relative col-start-1 row-span-2 row-start-1 m-0 size-14" aria-hidden>
                <svg viewBox="0 0 96 96" className="size-full -rotate-90">
                    <circle cx="48" cy="48" r={METER_RADIUS} fill="none" strokeWidth="9" style={{ stroke: 'var(--border-default)' }} />
                    {scored && (
                        <circle
                            cx="48" cy="48" r={METER_RADIUS} fill="none" strokeWidth="9" strokeLinecap="round"
                            className="transition-[stroke-dasharray] duration-1000 [transition-delay:150ms] [transition-timing-function:var(--sr-ease)]"
                            style={{ stroke: color }}
                            strokeDasharray={`${animateIn ? (score / MAX_CVSS) * METER_CIRCUMFERENCE : 0} ${METER_CIRCUMFERENCE}`}
                        />
                    )}
                </svg>
                <b className="absolute inset-0 grid place-items-center font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    {scored ? shown.toFixed(1) : '–'}
                </b>
            </dd>
            <dt className={`${LABEL} col-start-2 row-start-1 self-end`}>Risk score (CVSS)</dt>
            <dd className="col-start-2 row-start-2 m-0 grid min-w-0 gap-0.5 self-start">
                <span className="sr-only">{scored ? `${score.toFixed(1)} out of 10, ` : ''}{rating}</span>
                <b className="text-sm" style={{ color }} aria-hidden>{rating}</b>
                {scored ? (
                    <span className="mt-1 block w-full max-w-[132px]" aria-hidden>
                        <span className="flex h-1.5 gap-0.5">
                            {SCALE_BANDS.map(({ flex, color: bandColor }) => (
                                <i key={bandColor} className="rounded-[3px] opacity-35" style={{ flex, backgroundColor: bandColor }} />
                            ))}
                        </span>
                        <span className="relative block h-[9px]">
                            <u
                                className="absolute top-0.5 -translate-x-[5px] border-x-[5px] border-b-[6px] border-x-transparent border-b-[var(--text-primary)] transition-[left] duration-[1100ms] [transition-delay:250ms] [transition-timing-function:var(--sr-ease)]"
                                style={{ left: animateIn ? `${(score / MAX_CVSS) * 100}%` : '0%' }}
                            />
                        </span>
                    </span>
                ) : (
                    <small className="text-[11.5px] text-[var(--text-muted)]">Not scored by this check</small>
                )}
        </dd>
        </div>
    );
}

function FactsStrip({ finding, cycle, strict }: { finding: Finding; cycle: number; strict: boolean }) {
    const occurrences = Math.max(1, finding.occurrence_count || 1);
    return (
        <dl className="m-0 mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] @3xl:grid-cols-[minmax(230px,1.5fr)_repeat(4,minmax(0,1fr))]">
            <RiskCell key={cycle} score={readScore(finding)} />
            <div className={CELL} style={cssVars({ '--n': 1 })}>
                <dt className={LABEL}>Weakness (CWE)</dt>
                <dd className={`${VALUE} font-mono`}>
                    {(() => {
                        const cweTag = formatCweTag(finding.cwe_id);
                        if (!cweTag) return '—';
                        const cweNum = cweTag.replace(/^CWE-/i, '');
                        return /^\d+$/.test(cweNum) ? (
                            <a
                                href={`https://cwe.mitre.org/data/definitions/${cweNum}.html`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                                title={`View ${cweTag} on MITRE`}
                            >
                                {cweTag}
                            </a>
                        ) : (
                            cweTag
                        );
                    })()}
                </dd>
            </div>
            <div className={CELL} style={cssVars({ '--n': 2 })}>
                <dt className={LABEL}>OWASP category</dt>
                <dd className={`${VALUE} font-mono`}>{normaliseCategory(finding.owasp_category) ?? '—'}</dd>
            </div>
            <div className={CELL} style={cssVars({ '--n': 3 })}>
                <dt className={LABEL}>First seen</dt>
                <dd className={VALUE}>
                    {strict
                        ? finding.first_seen ? ageLabelVerbose(finding.first_seen) : <span className="font-medium text-[var(--text-muted)]">Not recorded</span>
                        : ageLabelVerbose(finding.first_seen ?? finding.created_at)}
                </dd>
            </div>
            <div className={CELL} style={cssVars({ '--n': 4 })}>
                <dt className={LABEL}>Times seen</dt>
                <dd className={VALUE}>{occurrences} {occurrences === 1 ? 'time' : 'times'}</dd>
            </div>
        </dl>
    );
}

/** `strict` shows the evidence untouched and unnumbered: its lines are not source-file lines, so no numbers are drawn. */
function EvidenceBlock({ raw, strict }: { raw: string; strict: boolean }) {
    const [wrap, setWrap] = useState(true);
    const [copied, setCopied] = useState(false);
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const lines = parseEvidence(strict ? plainEvidence(raw) : cleanEvidence(raw));

    const onCopy = async () => {
        if (!(await copyText(raw))) return;
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="sr-stag min-w-0" style={cssVars({ '--n': 6 })}>
            <div className="mb-1.5 flex items-center gap-2">
                <h4 className="m-0 text-xs font-bold text-[var(--text-primary)]">Evidence</h4>
                <span className="flex-1" />
                <button
                    type="button"
                    onClick={() => setWrap(value => !value)}
                    aria-pressed={wrap}
                    aria-label="Wrap long evidence lines"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] px-2 py-1 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] aria-pressed:text-[var(--accent-primary-text)]"
                >
                    <WrapText size={13} aria-hidden />
                    Wrap
                </button>
                <button
                    type="button"
                    onClick={onCopy}
                    aria-label="Copy evidence"
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-[7px] px-2 py-1 text-xs font-semibold transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
                        copied ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                >
                    {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                    <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
                </button>
            </div>
            <div
                className="overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 py-2 font-mono text-xs leading-[1.75] select-text"
                tabIndex={0}
                role="region"
                aria-label="Scanner evidence"
            >
                {lines.map((line, index) => (
                    <div
                        key={index}
                        className={`grid ${strict ? 'grid-cols-1 pl-3' : 'grid-cols-[38px_1fr]'} pr-3 ${wrap ? '' : 'min-w-max'} ${
                            line.missing ? 'bg-[var(--sev-critical-bg)] shadow-[inset_2px_0_var(--sev-critical)]' : ''
                        }`}
                    >
                        {!strict && <i className="select-none pr-3 text-right not-italic text-[var(--text-faint)]">{index + 1}</i>}
                        <span
                            className={`${wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'} ${
                                line.missing
                                    ? 'font-medium text-[var(--sev-critical-text)]'
                                    : line.tone === 'command'
                                        ? 'text-[var(--accent-primary-text)]'
                                        : line.tone === 'comment'
                                            ? 'italic text-[var(--text-muted)]'
                                            : 'text-[var(--text-primary)]'
                            }`}
                        >
                            {line.text}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function FixSteps({ steps }: { steps: string[] }) {
    return (
        <div className="sr-stag min-w-0" style={cssVars({ '--n': 7 })}>
            <h4 className="m-0 mb-2 text-xs font-bold text-[var(--text-primary)]">How to fix</h4>
            <ol className="m-0 grid list-none p-0">
                {steps.map((step, index) => (
                    <li
                        key={index}
                        className="sr-stag relative grid grid-cols-[22px_minmax(0,1fr)] items-start gap-3 pb-3 text-[13px] leading-normal last:pb-0 not-last:after:absolute not-last:after:bottom-0.5 not-last:after:left-[10.5px] not-last:after:top-6 not-last:after:w-px not-last:after:bg-[var(--border-strong)]"
                        style={cssVars({ '--n': 8 + index })}
                    >
                        <span className="relative z-[1] grid size-[22px] place-items-center rounded-full bg-[var(--accent-subtle)] text-[11px] font-bold text-[var(--accent-primary-text)]">
                            {index + 1}
                        </span>
                        <span className="break-words pt-0.5 text-[var(--text-primary)]">{step}</span>
                    </li>
                ))}
            </ol>
        </div>
    );
}

interface Props {
    finding: Finding;
    /** Increments on every open; remounts the animated risk cell so it replays. */
    cycle: number;
    /** Bulk Scan: show only what the API recorded (no substituted dates, no line numbers) and say what it does not tell. */
    strict?: boolean;
}

export default function ScanFindingDetails({ finding, cycle, strict = false }: Props) {
    const steps = getFixSteps(finding);
    const evidence = typeof finding.evidence === 'string' ? finding.evidence.trim() : '';
    const hasEvidence = evidence !== '';
    const hasFix = steps.length > 0;

    return (
        <div className="@container border-t border-dashed border-[var(--border-strong)] pt-3.5">
            <FactsStrip finding={finding} cycle={cycle} strict={strict} />
            {strict && (
                <p className="m-0 -mt-2 mb-4 text-[11.5px] leading-snug text-[var(--text-muted)]">
                    CVSS, CWE and OWASP are taken from the finding record; the scan data does not say whether the scanner reported them or the
                    platform filled them in. Times seen counts this issue across all scans of the same target.
                </p>
            )}
            {(hasEvidence || hasFix) && (
                <div className={`grid items-start gap-5 ${hasEvidence && hasFix ? '@4xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}`}>
                    {hasEvidence && <EvidenceBlock raw={evidence} strict={strict} />}
                    {hasFix && <FixSteps steps={steps} />}
                </div>
            )}
        </div>
    );
}
