'use client';
// AIBriefingContent.tsx — presentation of a generated AI asset briefing (no data fetching).
// One segmented card: bottom line on top, then Biggest risks | Fix first | Do next as equal-height
// columns, then a slim row for "show all" and the technical details.
// Hairlines are a 1px grid gap over a border-coloured background, so they stay right at every column
// count (1 / 2 / 3) without per-breakpoint border rules. Column count follows the card's own width
// (container queries), not the viewport, because the sidebar changes how much room the card gets.

import React, { useId, useState } from 'react';
import { AlertTriangle, Wrench, ListChecks, ChevronDown } from 'lucide-react';
import { useTypewriter } from './useIntelMotion';
import type { AssetAISummary } from './types';

const PREVIEW_COUNT = 3;

// ── Plain-text export (Copy button) ───────────────────────────────────────────

export function briefingToText(data: AssetAISummary): string {
    return [
        `Executive Summary:\n${data.executive_summary}`,
        `Technical Summary:\n${data.technical_summary}`,
        `Top Risks:\n${data.top_risks.map((r, i) => `${i + 1}. ${r}`).join('\n')}`,
        `Attack Surface:\n${data.attack_surface_summary}`,
        `Remediation:\n${data.prioritized_remediation.map((r, i) => `${i + 1}. ${r}`).join('\n')}`,
        `Next Actions:\n${data.next_actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`,
    ].join('\n\n');
}

// ── Scannable items ───────────────────────────────────────────────────────────
// The AI writes each item as one long sentence. Emphasise the opening clause (the "what") and let the
// rest ("because / so that") read as supporting detail. Text is never altered; with no clean break the
// item renders plain.

const LEAD_BREAK = /\s(?:due to|because|via|through|allowing|enabling|leaving|failing to|that|which|with|set to|specifying|and (?:verify|validate|identify)|to|before|within|across)\s/gi;
const MIN_LEAD = 12;
const MAX_LEAD = 90;

function splitLead(text: string): [string, string] | null {
    const re = new RegExp(LEAD_BREAK.source, LEAD_BREAK.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
        if (m.index < MIN_LEAD) continue;
        return m.index <= MAX_LEAD ? [text.slice(0, m.index), text.slice(m.index)] : null;
    }
    return null;
}

function Item({ text, n, color }: { text: string; n: number; color: string }) {
    const parts = splitLead(text);
    return (
        <li className="flex items-start gap-2.5">
            <span aria-hidden="true" className="grid place-items-center shrink-0 mt-px size-[18px] rounded-full text-[10px] font-bold"
                style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}>{n}</span>
            <span className="text-[12.5px] leading-[1.55] text-[var(--text-secondary)]">
                {parts
                    ? <><b className="font-semibold text-[var(--text-primary)]">{parts[0]}</b>{parts[1]}</>
                    : text}
            </span>
        </li>
    );
}

// ── Column ────────────────────────────────────────────────────────────────────

interface ListSpec {
    title: string;
    hint:  string;
    icon:  React.ReactNode;
    color: string;
    items: string[];
}

function BriefColumn({ spec, expanded, index, rise, className }: {
    spec: ListSpec; expanded: boolean; index: number; rise?: string; className: string;
}) {
    const { title, hint, icon, color, items } = spec;
    const shown = expanded ? items : items.slice(0, PREVIEW_COUNT);

    return (
        <section aria-label={title} className={`${className} ${rise ?? ''}`} style={{ ['--i' as string]: index + 1 }}>
            <div className="flex items-center gap-2.5 mb-3">
                <span aria-hidden="true" className="grid place-items-center shrink-0 size-[26px] rounded-lg"
                    style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>{icon}</span>
                <div className="min-w-0 flex-1">
                    <h4 className="m-0 text-[13px] font-semibold leading-tight text-[var(--text-primary)]">{title}</h4>
                    <p className="m-0 mt-0.5 text-[11px] leading-tight text-[var(--text-muted)]">{hint}</p>
                </div>
                <span className="shrink-0 px-2 py-px rounded-full text-[10.5px] font-semibold font-mono"
                    style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}>{items.length}</span>
            </div>
            <ol className="m-0 p-0 list-none flex flex-col gap-2.5">
                {shown.map((item, i) => <Item key={i} text={item} n={i + 1} color={color} />)}
            </ol>
        </section>
    );
}

// Literal class strings so Tailwind can see them. 3 lists: 1 col → 2 cols (third spans) → 3 cols.
const GRID_BY_COUNT: Record<number, { grid: string; last: string }> = {
    1: { grid: 'grid-cols-1',                                         last: '' },
    2: { grid: 'grid-cols-1 @2xl:grid-cols-2',                        last: '' },
    3: { grid: 'grid-cols-1 @2xl:grid-cols-2 @4xl:grid-cols-3',       last: '@2xl:@max-4xl:col-span-2' },
};

const CELL = 'min-w-0 bg-[var(--bg-card)] px-4 py-3.5';
const LINK_BTN = 'inline-flex items-center gap-1 p-0 text-[11.5px] font-semibold text-[var(--accent-primary)] bg-transparent border-0 cursor-pointer font-[var(--font-sans)] hover:underline underline-offset-2';

// Long paragraphs → one short point per sentence, with the technical terms (SPF, DMARC, header names,
// numbers) picked out so the point can be skimmed. Text is never altered.
const SENTENCE_BREAK = /(?<=[.!?])\s+(?=[A-Z0-9])/;
const KEY_TERM = /\b(?:SPF|DKIM|DMARC|DNSSEC|CAA|MX|HSTS|CSP|TLS|SSL|HTTPS?|DNS|CORS)\b|\b[A-Z][A-Za-z]*(?:-[A-Za-z]+){1,}\b|\b\d+\b/g;

function Highlighted({ text }: { text: string }) {
    const out: React.ReactNode[] = [];
    let last = 0;
    for (const m of text.matchAll(KEY_TERM)) {
        const at = m.index ?? 0;
        if (at > last) out.push(text.slice(last, at));
        out.push(<b key={at} className="font-semibold text-[var(--text-primary)]">{m[0]}</b>);
        last = at + m[0].length;
    }
    out.push(text.slice(last));
    return <>{out}</>;
}

function TechBlock({ label, text }: { label: string; text: string }) {
    if (!text) return null;
    const points = text.split(SENTENCE_BREAK).map(t => t.trim()).filter(Boolean);
    return (
        <div>
            <p className="m-0 mb-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">{label}</p>
            <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
                {points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 text-[12px] leading-[1.6] text-[var(--text-secondary)]">
                        <span aria-hidden="true" className="shrink-0 mt-[7px] size-1 rounded-full bg-[var(--accent-primary)]" />
                        <span><Highlighted text={pt} /></span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ── Rendered briefing ─────────────────────────────────────────────────────────

export function AIBriefingContent({ data, animate }: { data: AssetAISummary; animate: boolean }) {
    const { shown, done } = useTypewriter(data.executive_summary, animate);
    const [expanded, setExpanded] = useState(false);
    const [techOpen, setTechOpen] = useState(false);
    const techId = useId();
    const rise = animate ? 'ptk-ai-rise' : undefined;

    const lists: ListSpec[] = [
        { title: 'Biggest risks', hint: 'What could go wrong',      icon: <AlertTriangle size={14} />, color: 'var(--sev-high-text)',   items: data.top_risks },
        { title: 'Fix first',     hint: 'Highest-impact changes',   icon: <Wrench size={14} />,        color: 'var(--accent-primary)',  items: data.prioritized_remediation },
        { title: 'Do next',       hint: 'Once the fixes are in',    icon: <ListChecks size={14} />,    color: 'var(--status-success)',  items: data.next_actions },
    ].filter(l => l.items.length > 0);

    const hidden = lists.reduce((n, l) => n + Math.max(0, l.items.length - PREVIEW_COUNT), 0);
    const hasTech = !!(data.technical_summary || data.attack_surface_summary);
    const layout = GRID_BY_COUNT[Math.min(lists.length, 3)];

    return (
        <div className="@container">
            <div className={`grid ${layout?.grid ?? 'grid-cols-1'} gap-px overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--border-default)]`}>

                {/* Bottom line */}
                <div className={`col-span-full ${CELL} ${rise ?? ''}`}
                    style={{ ['--i' as string]: 0, background: 'color-mix(in srgb, var(--accent-primary) 5%, var(--bg-card))', boxShadow: 'inset 3px 0 0 var(--accent-primary)' }}>
                    <p className="m-0 mb-1 text-[10.5px] font-bold uppercase tracking-[0.07em] text-[var(--accent-primary)]">Bottom line</p>
                    <p className="m-0 text-[14px] leading-[1.6] text-[var(--text-primary)]">
                        <span className="sr-only">{data.executive_summary}</span>
                        <span aria-hidden="true">{shown}</span>
                        {!done && <span aria-hidden="true" className="inline-block w-0.5 h-[1em] ml-0.5 align-text-bottom bg-[var(--accent-primary)]"
                            style={{ animation: 'ptk-ai-caret 0.9s steps(1) infinite' }} />}
                    </p>
                </div>

                {/* Biggest risks | Fix first | Do next */}
                {lists.map((spec, i) => (
                    <BriefColumn key={spec.title} spec={spec} expanded={expanded} index={i} rise={rise}
                        className={`${CELL} ${i === lists.length - 1 ? layout?.last ?? '' : ''}`} />
                ))}

                {/* Footer: show all · technical details */}
                {(hidden > 0 || hasTech) && (
                    <div className={`col-span-full bg-[var(--bg-card)] ${rise ?? ''}`} style={{ ['--i' as string]: 4 }}>
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5">
                            {hasTech
                                ? (
                                    <button type="button" className={LINK_BTN} aria-expanded={techOpen} aria-controls={techId} onClick={() => setTechOpen(o => !o)}>
                                        Technical details
                                        <ChevronDown size={12} aria-hidden="true" style={{ transform: techOpen ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }} />
                                    </button>
                                )
                                : <span />}
                            {hidden > 0 && (
                                <button type="button" className={LINK_BTN} aria-expanded={expanded} onClick={() => setExpanded(e => !e)}>
                                    {expanded ? 'Show less' : `Show all (${hidden} more)`}
                                    <ChevronDown size={12} aria-hidden="true" style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }} />
                                </button>
                            )}
                        </div>
                        {hasTech && techOpen && (
                            <div id={techId} className="grid grid-cols-1 @3xl:grid-cols-2 gap-x-8 gap-y-3 px-4 pb-4 pt-1">
                                <TechBlock label="What we found" text={data.technical_summary} />
                                <TechBlock label="What is exposed" text={data.attack_surface_summary} />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
