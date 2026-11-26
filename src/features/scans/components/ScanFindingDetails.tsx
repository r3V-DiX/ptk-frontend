'use client';
// src/features/scans/components/ScanFindingDetails.tsx
// Technical panel of a finding card: one facts strip (CWE, OWASP, first seen), then evidence and
// fix steps. The risk score and times seen live in the card header, so they are not repeated here. Mounted the first time the card is expanded,
// so long lists stay cheap. All scan text is rendered as React text, never as HTML.

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, WrapText } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { ageLabelVerbose } from '@/lib/utils/time';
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

const CELL = 'sr-stag min-w-0 bg-[var(--bg-elevated)] px-4 py-3 transition-colors hover:bg-[color-mix(in_srgb,var(--sr-c)_6%,var(--bg-elevated))]';
const LABEL = 'text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-faint)]';
const VALUE = 'm-0 mt-0.5 break-words text-[13.5px] font-semibold text-[var(--text-primary)]';

function FactsStrip({ finding, strict }: { finding: Finding; strict: boolean }) {
    return (
        <dl className="m-0 mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] @3xl:grid-cols-3">
            <div className={CELL} style={cssVars({ '--n': 0 })}>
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
            <div className={CELL} style={cssVars({ '--n': 1 })}>
                <dt className={LABEL}>OWASP category</dt>
                <dd className={`${VALUE} font-mono`}>{normaliseCategory(finding.owasp_category) ?? '—'}</dd>
            </div>
            <div className={CELL} style={cssVars({ '--n': 2 })}>
                <dt className={LABEL}>First seen</dt>
                <dd className={VALUE}>
                    {strict
                        ? finding.first_seen ? ageLabelVerbose(finding.first_seen) : <span className="font-medium text-[var(--text-muted)]">Not recorded</span>
                        : ageLabelVerbose(finding.first_seen ?? finding.created_at)}
                </dd>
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
    /** Bulk Scan: show only what the API recorded (no substituted dates, no line numbers) and say what it does not tell. */
    strict?: boolean;
}

export default function ScanFindingDetails({ finding, strict = false }: Props) {
    const steps = getFixSteps(finding);
    const evidence = typeof finding.evidence === 'string' ? finding.evidence.trim() : '';
    const hasEvidence = evidence !== '';
    const hasFix = steps.length > 0;

    return (
        <div className="@container border-t border-dashed border-[var(--border-strong)] pt-3.5">
            <FactsStrip finding={finding} strict={strict} />
            {strict && (
                <p className="m-0 -mt-2 mb-4 text-[11.5px] leading-snug text-[var(--text-muted)]">
                    CWE and OWASP are taken from the finding record; the scan data does not say whether the scanner reported them or the
                    platform filled them in.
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
