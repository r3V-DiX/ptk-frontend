'use client';
// AIBriefingLoader.tsx — presentation-only loading state for the AI briefing.
// The backend is a single request (no progress events), so the steps below are paced by elapsed
// time and the last one holds until the response lands. There is deliberately no percentage.

import React, { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';

const STEPS = [
    'Reading findings and exposure',
    'Mapping the attack surface',
    'Ranking the biggest risks',
    'Writing your briefing',
] as const;

const STEP_MS = 2600;

/** Orbiting-ring sparkle used in the card header while the AI works. `compact` is the slimmer header variant. */
export function AIOrb({ active, compact = false }: { active: boolean; compact?: boolean }) {
    return (
        <span aria-hidden="true" className={`relative grid place-items-center shrink-0 bg-[var(--bg-card)] ${compact ? 'size-9 rounded-xl' : 'size-11 rounded-2xl'}`}
            style={{ boxShadow: '0 6px 16px -8px var(--accent-primary)' }}>
            {active && (
                <>
                    <span className={`absolute -inset-1.5 ${compact ? 'rounded-[16px]' : 'rounded-[18px]'}`}
                        style={{ background: 'conic-gradient(from 0deg, transparent 0 55%, var(--accent-primary) 100%)', WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px))', mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px))', animation: 'ptk-ai-orbit 1.4s linear infinite' }} />
                    <span className="absolute -right-1 -top-1 size-2 rounded-full" style={{ background: 'var(--accent-primary)', animation: 'ptk-ai-twinkle 1.2s ease-in-out infinite' }} />
                    <span className="absolute -left-1.5 bottom-0 size-1.5 rounded-full" style={{ background: 'var(--accent-primary)', animation: 'ptk-ai-twinkle 1.2s ease-in-out 0.5s infinite' }} />
                </>
            )}
            <Sparkles size={compact ? 16 : 18} color="var(--accent-primary)" style={active ? { animation: 'ptk-pulse 1.2s ease-in-out infinite' } : undefined} />
        </span>
    );
}

export function AIBriefingLoader() {
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        const t0 = Date.now();
        const id = setInterval(() => setElapsed(Date.now() - t0), 250);
        return () => clearInterval(id);
    }, []);

    const current = Math.min(Math.floor(elapsed / STEP_MS), STEPS.length - 1);
    const seconds = Math.floor(elapsed / 1000);

    return (
        <div role="status" aria-live="polite" className="relative" style={{ marginTop: 16 }}>
            <span className="sr-only">{STEPS[current]}…</span>

            {/* Indeterminate bar */}
            <div aria-hidden="true" className="relative overflow-hidden rounded-full" style={{ height: 3, background: 'var(--accent-subtle)' }}>
                <span className="absolute inset-y-0 left-0 w-1/3 rounded-full"
                    style={{ background: 'linear-gradient(90deg, transparent, var(--accent-primary), transparent)', animation: 'ptk-ai-sweep 1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite' }} />
            </div>

            <div className="flex flex-wrap gap-6" style={{ marginTop: 16 }}>
                {/* Steps */}
                <ol className="m-0 p-0 list-none flex flex-col gap-2.5 basis-64 grow-0 shrink-0">
                    {STEPS.map((label, i) => {
                        const done = i < current;
                        const active = i === current;
                        return (
                            <li key={label} className="flex items-center gap-2.5 transition-opacity duration-500"
                                style={{ opacity: done || active ? 1 : 0.4, fontSize: 12.5, color: active ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: active ? 600 : 400 }}>
                                <span aria-hidden="true" className="grid place-items-center shrink-0 rounded-full"
                                    style={{ width: 18, height: 18, background: done ? 'var(--status-success)' : 'transparent', border: done ? 'none' : `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}` }}>
                                    {done
                                        ? <Check key="d" size={11} color="#fff" strokeWidth={3} style={{ animation: 'ptk-ai-pop 320ms ease-out both' }} />
                                        : active && <span className="rounded-full" style={{ width: 8, height: 8, border: '1.5px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.7s linear infinite' }} />}
                                </span>
                                {label}
                                {active && (
                                    <span aria-hidden="true" className="inline-flex gap-0.5">
                                        {[0, 1, 2].map(d => (
                                            <span key={d} className="rounded-full" style={{ width: 3, height: 3, background: 'var(--accent-primary)', animation: `ptk-ai-twinkle 1s ease-in-out ${d * 0.18}s infinite` }} />
                                        ))}
                                    </span>
                                )}
                            </li>
                        );
                    })}
                    <li aria-hidden="true" style={{ fontSize: 10.5, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                        {seconds}s elapsed · usually 10–20s
                    </li>
                </ol>

                {/* Skeleton of the result so the layout doesn't jump */}
                <div aria-hidden="true" className="flex-1 min-w-56 flex flex-col gap-2.5 pt-1">
                    <span className="ptk-ai-line" style={{ width: '92%' }} />
                    <span className="ptk-ai-line" style={{ width: '100%', animationDelay: '0.1s' }} />
                    <span className="ptk-ai-line" style={{ width: '64%', animationDelay: '0.2s' }} />
                    <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', marginTop: 8 }}>
                        {[0, 1, 2].map(i => (
                            <span key={i} className="ptk-ai-line" style={{ height: 56, borderRadius: 14, animationDelay: `${i * 0.15}s` }} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
