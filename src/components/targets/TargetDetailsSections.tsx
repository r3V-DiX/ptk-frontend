'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowSquareOut as OpenIcon, Check, Clock, Play, TreeStructure as Network, Trash as Trash2, Warning, X } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { scoreToGrade, timeAgo } from '@/app/dashboard/targets/shared';
import TypeBadge from '@/components/targets/TypeBadge';
import {
    SEVERITY_META,
    getNextStep,
    getSeverityTotals,
    isAtRisk,
    isHealthy,
    isNeverScanned,
    openHighCritical,
    type NextStep,
    type SeverityKey,
} from '@/components/targets/target-insights';
import { useCountUp } from '@/hooks/use-count-up';

const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const sectionLabel = 'm-0 text-[11px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]';

/** Orders the rise-in entrance; the CSS multiplies it by 70ms. */
const rise = (order: number): CSSProperties => ({ '--ptk-d': order } as CSSProperties);

export interface DetailsModel {
    score: number | null;
    grade: ReturnType<typeof scoreToGrade> | null;
    neverScanned: boolean;
    /** Open findings per severity; null when the list payload has no scan data. */
    counts: Record<SeverityKey, number> | null;
    openTotal: number;
    highCritical: number;
    step: NextStep | null;
}

/** Everything the popup shows, derived once from the already-loaded target. */
export function getDetailsModel(target: ApiTarget): DetailsModel {
    const score = target.stats?.score != null ? Math.round(target.stats.score) : null;
    const neverScanned = isNeverScanned(target);
    const counts = target.stats?.open_by_severity && !neverScanned ? getSeverityTotals([target]) : null;
    return {
        score,
        grade: score != null ? scoreToGrade(score) : null,
        neverScanned,
        counts,
        openTotal: counts ? SEVERITY_META.reduce((sum, s) => sum + counts[s.key], 0) : 0,
        highCritical: openHighCritical(target),
        step: getNextStep(target),
    };
}

/** Counts up for sighted users; assistive tech reads only the final value. */
function CountedValue({ value, delayMs }: { value: number; delayMs: number }) {
    const shown = useCountUp(value, 900, delayMs);
    return (
        <>
            <span aria-hidden="true">{shown}</span>
            <span className="sr-only">{value}</span>
        </>
    );
}

function Chip({ tone = 'neutral', children }: { tone?: 'neutral' | 'risk' | 'ok'; children: ReactNode }) {
    const toneClass = {
        neutral: 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)]',
        risk: 'bg-[var(--sev-critical-bg)] border-[var(--sev-critical-border)] text-[var(--sev-critical-text)]',
        ok: 'bg-[var(--status-success-bg)] border-[color-mix(in_srgb,var(--status-success)_30%,transparent)] text-[var(--status-success)]',
    }[tone];
    return (
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[12.5px] font-semibold whitespace-nowrap ${toneClass}`}>
            {children}
        </span>
    );
}

function ScoreRing({ model }: { model: DetailsModel }) {
    const { score, grade } = model;
    const color = grade?.color ?? 'var(--text-muted)';
    return (
        <div
            className="ptk-td-ring relative shrink-0"
            role="img"
            aria-label={grade && score != null ? `Security score ${score} out of 100, grade ${grade.grade}` : 'No security score yet'}
        >
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
                <circle
                    cx="50"
                    cy="50"
                    r={RING_RADIUS}
                    fill="none"
                    strokeWidth={6}
                    stroke={grade ? grade.bg : 'var(--border-strong)'}
                    strokeDasharray={grade ? undefined : '3 5'}
                />
                {grade && score != null && (
                    <circle
                        className="ptk-td-arc"
                        cx="50"
                        cy="50"
                        r={RING_RADIUS}
                        fill="none"
                        strokeWidth={6}
                        strokeLinecap="round"
                        stroke={color}
                        strokeDasharray={`${(Math.min(100, score) / 100) * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                        style={{ '--c': RING_CIRCUMFERENCE.toFixed(2) } as CSSProperties}
                    />
                )}
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center">
                <b className="font-mono text-[32px] font-semibold leading-none tracking-[-0.045em] text-[var(--text-primary)]">
                    {score != null ? <CountedValue value={score} delayMs={350} /> : '–'}
                </b>
                <small className="mt-1 text-[10.5px] font-semibold tracking-[0.08em] text-[var(--text-muted)]">
                    {score != null ? 'OF 100' : 'NO SCORE'}
                </small>
            </div>
            <span
                aria-hidden="true"
                className={`ptk-td-pop absolute -right-1.5 -bottom-1 size-9 grid place-items-center rounded-full border-[3px] border-[var(--bg-card)] text-[17px] font-bold ${grade ? 'text-[var(--text-inverse)]' : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'}`}
                style={grade ? { backgroundColor: grade.color } : undefined}
            >
                {grade ? grade.grade : '–'}
            </span>
        </div>
    );
}

export function DetailsHero({
    target,
    model,
    titleId,
    onClose,
}: {
    target: ApiTarget;
    model: DetailsModel;
    titleId: string;
    onClose: () => void;
}) {
    const { grade, neverScanned } = model;
    return (
        <header className="ptk-td-hero relative flex items-center border-b border-[var(--border-default)]">
            {/* First in DOM order so the focus trap lands on it when the dialog opens. */}
            <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="group absolute top-4 right-4 z-10 size-9 grid place-items-center rounded-[11px] bg-transparent border-none text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer transition-colors duration-[160ms]"
            >
                <X size={16} className="ptk-icon-turn" />
            </button>
            <span
                aria-hidden="true"
                className="ptk-td-wash pointer-events-none absolute inset-0"
                style={{ background: `linear-gradient(180deg, ${grade ? grade.bg : 'var(--bg-elevated)'}, transparent)` }}
            />
            <span
                aria-hidden="true"
                className="ptk-td-accent pointer-events-none absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: grade?.color ?? 'var(--border-strong)' }}
            />
            <ScoreRing model={model} />
            <div className="relative min-w-0 flex-1">
                <h2 id={titleId} className="ptk-td-host m-0 font-mono font-bold leading-[1.15] tracking-tight text-[var(--text-primary)] break-all">
                    {target.host}
                </h2>
                {target.name && <p className="m-0 mt-1 text-xs text-[var(--text-muted)] truncate">{target.name}</p>}
                <ul className="m-0 mt-3 p-0 list-none flex flex-wrap gap-2">
                    {target.type && (
                        <li className="ptk-td-rise" style={rise(0)}>
                            <TypeBadge type={target.type} size="md" />
                        </li>
                    )}
                    <li className="ptk-td-rise" style={rise(1)}>
                        {isAtRisk(target) ? (
                            <Chip tone="risk">At risk</Chip>
                        ) : isHealthy(target) ? (
                            <Chip tone="ok">Healthy</Chip>
                        ) : (
                            <Chip>{target.last_scanned_at ? 'Score pending' : 'No score yet'}</Chip>
                        )}
                    </li>
                    {(neverScanned || target.last_scanned_at) && (
                        <li className="ptk-td-rise" style={rise(2)}>
                            <Chip>
                                <Clock size={13} aria-hidden="true" />
                                {neverScanned ? 'Never scanned' : `Scanned ${timeAgo(target.last_scanned_at)}`}
                            </Chip>
                        </li>
                    )}
                </ul>
            </div>
        </header>
    );
}

export function DetailsStats({ target, model }: { target: ApiTarget; model: DetailsModel }) {
    const { counts, openTotal, highCritical, neverScanned } = model;
    const tiles: { label: string; value: number | null; text?: string; red?: boolean }[] = [
        { label: 'Open findings', value: counts ? openTotal : null },
        { label: 'High & critical', value: counts ? highCritical : null, red: highCritical > 0 },
        { label: 'Last scan', value: null, text: target.last_scanned_at ? timeAgo(target.last_scanned_at) : neverScanned ? 'Never' : '–' },
    ];
    return (
        <dl className="ptk-td-stats m-0 grid">
            {tiles.map((tile, i) => (
                <div
                    key={tile.label}
                    className="ptk-td-rise px-4 py-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-md)] transition-[background-color,border-color,box-shadow] duration-200"
                    style={rise(2 + i)}
                >
                    <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">{tile.label}</dt>
                    <dd className={`m-0 mt-1.5 ${tile.text != null ? 'pt-1 text-xl font-semibold tracking-[-0.02em]' : 'font-mono text-[26px] font-semibold leading-[1.1] tracking-[-0.04em]'} ${tile.red ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-primary)]'}`}>
                        {tile.text ?? (tile.value != null ? <CountedValue value={tile.value} delayMs={500 + i * 70} /> : '–')}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export function SeverityBreakdown({ model }: { model: DetailsModel }) {
    const [active, setActive] = useState<SeverityKey | null>(null);
    const { counts, openTotal } = model;
    const percent = (n: number) => (openTotal ? (n / openTotal) * 100 : 0);
    const dim = (key: SeverityKey) => (active && active !== key ? 'opacity-30' : '');

    return (
        <section aria-labelledby="ptk-td-sev-label" className="min-w-0">
            <h3 id="ptk-td-sev-label" className={`${sectionLabel} mb-1`}>Open findings by severity</h3>
            {counts ? (
                <>
                    <div
                        role="img"
                        aria-label={`Open findings by severity: ${SEVERITY_META.map(s => `${s.label} ${counts[s.key]}`).join(', ')}`}
                        onMouseLeave={() => setActive(null)}
                        className={`flex gap-[3px] h-3 my-3 rounded-full ${openTotal ? '' : 'bg-[var(--bg-elevated)]'}`}
                    >
                        {SEVERITY_META.filter(s => counts[s.key] > 0).map((s, i) => (
                            <span
                                key={s.key}
                                onMouseEnter={() => setActive(s.key)}
                                className={`ptk-td-grow h-full rounded-full transition-opacity duration-200 ${dim(s.key)}`}
                                style={{ width: `${percent(counts[s.key])}%`, backgroundColor: s.color, '--ptk-i': i } as CSSProperties}
                            />
                        ))}
                    </div>
                    <ul className="m-0 p-0 list-none">
                        {SEVERITY_META.map((s, i) => (
                            <li
                                key={s.key}
                                onMouseEnter={() => setActive(s.key)}
                                onMouseLeave={() => setActive(null)}
                                className={`ptk-td-rise grid grid-cols-[86px_minmax(70px,1fr)_34px_40px] items-center gap-3 -mx-2.5 px-2.5 py-2 rounded-xl text-[13.5px] transition-[background-color,opacity] duration-200 ${active === s.key ? 'bg-[var(--bg-elevated)]' : ''} ${dim(s.key)}`}
                                style={rise(5 + i)}
                            >
                                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                                    <i className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                                    {s.label}
                                </span>
                                <div className="h-[9px] rounded-full bg-[var(--bg-hover)] overflow-hidden">
                                    <div
                                        className="ptk-td-grow h-full rounded-full"
                                        style={{ width: `${percent(counts[s.key])}%`, backgroundColor: s.color, '--ptk-i': i } as CSSProperties}
                                    />
                                </div>
                                <b className="font-mono font-semibold text-right text-[var(--text-primary)]">
                                    <CountedValue value={counts[s.key]} delayMs={550 + i * 70} />
                                </b>
                                <span className="font-mono text-xs text-right text-[var(--text-muted)]">{Math.round(percent(counts[s.key]))}%</span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : (
                <div
                    className="ptk-td-rise mt-3 px-[18px] py-[22px] rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)] text-center text-[13.5px] text-[var(--text-muted)]"
                    style={rise(5)}
                >
                    <div aria-hidden="true" className="grid gap-[9px] mb-3.5">
                        {[70, 48, 60].map(width => (
                            <i key={width} className="block mx-auto h-[9px] rounded-full bg-[var(--border-default)]" style={{ width: `${width}%` }} />
                        ))}
                    </div>
                    No scan data yet. Run a surface scan to see findings for this target.
                </div>
            )}
        </section>
    );
}

export function NextStepCard({ step }: { step: NextStep | null }) {
    const urgent = step?.kind === 'findings';
    const Icon = !step ? Check : urgent ? Warning : Play;
    const title = !step ? 'No action needed' : urgent ? 'Fix first' : 'Get started';
    const body = !step
        ? 'Nothing needs your attention on this target right now.'
        : urgent
            ? 'Review and fix the high and critical findings first.'
            : 'Run a first scan to see what is exposed.';
    const heading = urgent ? 'text-[var(--sev-critical-text)]' : 'text-[var(--accent-primary-text)]';

    return (
        <section aria-labelledby="ptk-td-next-label" className="min-w-0">
            <h3 id="ptk-td-next-label" className={sectionLabel}>Next step</h3>
            <div
                className={`ptk-td-rise mt-3 grid grid-cols-[44px_minmax(0,1fr)] content-start gap-3.5 p-[18px] rounded-[18px] border ${urgent ? 'bg-[var(--sev-critical-bg)] border-[var(--sev-critical-border)]' : 'bg-[var(--accent-subtle)] border-[var(--accent-border)]'}`}
                style={rise(6)}
            >
                <span className={`ptk-td-drop size-11 grid place-items-center rounded-[13px] bg-[var(--bg-card)] ${heading}`} aria-hidden="true">
                    <Icon size={21} weight={step ? 'fill' : 'bold'} />
                </span>
                <div className="min-w-0">
                    <h4 className={`m-0 mt-0.5 mb-1 text-[11px] font-bold uppercase tracking-[0.11em] ${heading}`}>{title}</h4>
                    <p className="m-0 text-[13.5px] leading-normal text-[var(--text-secondary)]">{body}</p>
                </div>
                {step && (
                    <Link
                        prefetch={false}
                        href={step.href}
                        className={`group ptk-press col-span-full w-full h-11 inline-flex items-center justify-between gap-3 px-4 rounded-xl border text-[13.5px] font-semibold no-underline whitespace-nowrap bg-[var(--bg-card)] border-[var(--border-default)] transition-[background-color,border-color,color,transform] duration-[160ms] ${urgent ? 'text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:border-[var(--sev-critical)] hover:text-white' : 'text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary-text)]'}`}
                    >
                        <span className="truncate">{step.label}</span>
                        <ArrowRight size={14} className="ptk-icon-nudge-4 shrink-0" />
                    </Link>
                )}
            </div>
        </section>
    );
}

const footerButton =
    'group ptk-press ptk-td-rise h-11 min-w-0 inline-flex items-center justify-center gap-2 px-3 rounded-xl text-[13.5px] font-semibold no-underline whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-[160ms]';

export function DetailsFooter({ target, onDelete }: { target: ApiTarget; onDelete: (id: string) => void }) {
    return (
        <footer className="ptk-td-foot grid border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
            <Link
                prefetch={false}
                href={`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&preset=quick`}
                className={`${footerButton} ptk-td-run bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] shadow-[0_4px_10px_-6px_color-mix(in_srgb,var(--accent-primary)_60%,transparent)] hover:shadow-[0_12px_24px_-10px_color-mix(in_srgb,var(--accent-primary)_75%,transparent)]`}
                style={rise(9)}
            >
                <Play size={12} weight="fill" className="ptk-icon-nudge-3" />
                Run Scan
            </Link>
            <Link
                prefetch={false}
                href={`/dashboard/targets/${encodeURIComponent(target.id)}`}
                className={`${footerButton} bg-[var(--accent-subtle)] border border-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-[0_8px_18px_-10px_color-mix(in_srgb,var(--accent-primary)_55%,transparent)] hover:bg-[var(--accent-primary)]/20`}
                style={rise(10)}
            >
                <OpenIcon size={14} className="ptk-icon-up-right" />
                Open target
            </Link>
            <Link
                prefetch={false}
                href={`/dashboard/graph?target=${encodeURIComponent(target.id)}`}
                className={`${footerButton} bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)]`}
                style={rise(11)}
            >
                <Network size={14} className="ptk-icon-tilt-cw" />
                Threat Graph
            </Link>
            <button
                type="button"
                onClick={() => onDelete(target.id)}
                aria-label={`Delete ${target.host}`}
                title="Delete"
                className={`${footerButton} border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white cursor-pointer`}
                style={rise(12)}
            >
                <Trash2 size={15} className="ptk-icon-tilt-ccw" />
            </button>
        </footer>
    );
}
