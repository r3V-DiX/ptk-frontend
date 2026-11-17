'use client';
// src/features/targets/components/overview/SecuritySetupCard.tsx
// Security setup checklist. Every step is derived from loaded data (see deriveSetupSteps); a step whose data is
// missing is not shown. CTA pills only appear on incomplete steps.

import { ShieldCheck } from 'lucide-react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { OverviewCard, SkeletonRows } from './OverviewCard';
import { ringLength, safeCount, type CssVars, type SetupStep, type SetupStepId } from './overview-helpers';

const RADIUS = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface SecuritySetupCardProps {
    steps: SetupStep[];
    loading: boolean;
    host: string;
    completedScans: number;
    credentialsTotal: number | undefined;
    criticalHighOpen: number | undefined;
    onAction: (id: SetupStepId) => void;
    index: number;
}

interface StepText { title: string; done: string; todo: string; cta?: string }

const TEXT: Record<SetupStepId, StepText> = {
    added: { title: 'Target added', done: '', todo: '' },
    scan: { title: 'Run a first scan', done: '', todo: 'Start with a surface scan.', cta: 'Scan now' },
    ownership: { title: 'Verify ownership', done: 'Ownership is verified.', todo: 'Verify to unlock intrusive scans.', cta: 'Verify' },
    login: { title: 'Add a login', done: '', todo: 'Scan the pages behind your sign-in.', cta: 'Add login' },
    fix: { title: 'Fix high & critical findings', done: 'None open.', todo: '', cta: 'Open findings' },
};

export function SecuritySetupCard({ steps, loading, host, completedScans, credentialsTotal, criticalHighOpen, onAction, index }: SecuritySetupCardProps) {
    const doneCount = steps.filter(s => s.done).length;
    const all = doneCount === steps.length;
    if (loading) {
        return (
            <OverviewCard
                icon={<ShieldCheck size={17} />}
                title="Security setup"
                subtitle="Checking your setup"
                right={<div className="ptk-skeleton size-[46px] rounded-full" aria-hidden="true" />}
                index={index}
                accent
            >
                <SkeletonRows rows={5} height={52} />
            </OverviewCard>
        );
    }

    const detail = (id: SetupStepId, done: boolean): string => {
        const t = TEXT[id];
        if (id === 'added') return `${safeText(host, 80)} is in your inventory.`;
        if (id === 'scan' && done) return `${completedScans} completed scan${completedScans === 1 ? '' : 's'}.`;
        if (id === 'login' && done) return `${safeCount(credentialsTotal)} login${credentialsTotal === 1 ? '' : 's'} saved.`;
        if (id === 'fix' && !done) return `${safeCount(criticalHighOpen)} to fix first.`;
        return done ? t.done : t.todo;
    };

    const ring = (
        <div className="relative size-[46px] shrink-0" role="img" aria-label={`${doneCount} of ${steps.length} steps done`}>
            <svg viewBox="0 0 44 44" className="size-[46px] -rotate-90" aria-hidden="true">
                <circle cx="22" cy="22" r={RADIUS} fill="none" stroke="var(--border-default)" strokeWidth="4" />
                <circle
                    className="ovw-ring-arc" cx="22" cy="22" r={RADIUS} fill="none" strokeWidth="4" strokeLinecap="round"
                    stroke={all ? 'var(--status-success)' : 'var(--accent-primary)'}
                    style={{ '--c': CIRCUMFERENCE.toFixed(2), strokeDasharray: `${ringLength((doneCount / steps.length) * 100, RADIUS).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}` } as CssVars}
                />
            </svg>
            <b className="absolute inset-0 grid place-items-center font-mono text-[11.5px] font-bold tracking-[-0.03em] text-[var(--text-primary)]" aria-hidden="true">{doneCount}/{steps.length}</b>
        </div>
    );

    return (
        <OverviewCard
            icon={<ShieldCheck size={17} />}
            title="Security setup"
            subtitle={all ? 'Everything is set up' : `${doneCount} of ${steps.length} steps done`}
            right={ring}
            index={index}
            accent
        >
            <div className="ovw-list">
                {steps.map((step, i) => {
                    const t = TEXT[step.id];
                    const style: CssVars = { '--i': i };
                    const text = detail(step.id, step.done);
                    return (
                        <div key={step.id} style={style} className="ovw-row ovw-row-static ovw-rv grid-cols-[38px_minmax(0,1fr)_auto]">
                            <span
                                aria-hidden="true"
                                className={`grid size-9 place-items-center rounded-full font-mono text-[12.5px] ${step.done ? 'bg-[var(--status-success-bg)]' : 'border-[1.5px] border-dashed border-[var(--border-strong)] text-[var(--text-muted)]'}`}
                            >
                                {step.done ? (
                                    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="var(--status-success)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path className="ovw-check" style={{ '--i': i } as CssVars} d="m6 12.5 4 4 8-9" pathLength={1} />
                                    </svg>
                                ) : <b>{i + 1}</b>}
                            </span>
                            <span className="min-w-0">
                                <b className={`block truncate text-[14px] font-semibold ${step.done ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'}`} title={t.title}>
                                    {t.title}<span className="sr-only">{step.done ? ' (done)' : ' (not done)'}</span>
                                </b>
                                <small className="mt-px block truncate text-[12.5px] text-[var(--text-muted)]" title={text}>{text}</small>
                            </span>
                            {!step.done && t.cta && (
                                <button
                                    type="button"
                                    onClick={() => onAction(step.id)}
                                    className="ovw-pill cursor-pointer whitespace-nowrap rounded-full border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-[13px] py-1.5 text-[12.5px] font-semibold text-[var(--accent-primary-text)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                                >
                                    {t.cta}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </OverviewCard>
    );
}
