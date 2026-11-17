'use client';
// src/features/targets/components/overview/OverviewCard.tsx
// Shared card shell and small controls for the Overview tab.

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { CssVars } from './overview-helpers';
import './overview.css';

interface OverviewCardProps {
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    /** Pill, button or progress ring shown at the right of the header. */
    right?: React.ReactNode;
    /** Position in the staggered entrance. */
    index?: number;
    /** Adds the accent bar and lets the list fill the card (bottom row). */
    accent?: boolean;
    className?: string;
    children: React.ReactNode;
}

export function OverviewCard({ icon, title, subtitle, right, index = 0, accent = false, className, children }: OverviewCardProps) {
    const style: CssVars = { '--i': index };
    return (
        <section
            style={style}
            className={cn(
                'ovw-rise flex min-w-0 flex-col rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-card)] p-[22px_24px] shadow-xs',
                accent && 'ovw-card-accent',
                className,
            )}
        >
            <header className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-[11px]">
                    <span aria-hidden="true" className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]">
                        {icon}
                    </span>
                    <div className="min-w-0">
                        <h3 className="m-0 truncate text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">{title}</h3>
                        {subtitle && <p className="m-0 truncate text-[12.5px] text-[var(--text-muted)]">{subtitle}</p>}
                    </div>
                </div>
                {right}
            </header>
            {children}
        </section>
    );
}

const PILL = 'ovw-pill inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-[var(--accent-subtle)] px-3 text-[12.5px] font-semibold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white';

export function PillButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
    return (
        <button type="button" onClick={onClick} className={PILL}>
            {children}
            <ChevronRight size={13} aria-hidden="true" />
        </button>
    );
}

export function PillLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <Link href={href} className={PILL}>
            {children}
            <ChevronRight size={13} aria-hidden="true" />
        </Link>
    );
}

export function EmptyNote({ text }: { text: string }) {
    return <p className="m-0 py-2 text-[13px] leading-relaxed text-[var(--text-muted)]">{text}</p>;
}

export function ErrorNote({ text, onRetry }: { text: string; onRetry?: () => void }) {
    return (
        <div className="flex items-start justify-between gap-3 py-2 text-[13px] text-[var(--text-secondary)]">
            <span>{text}</span>
            {onRetry && (
                <button type="button" onClick={onRetry} className="ovw-press shrink-0 cursor-pointer rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[12px] font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]">
                    Retry
                </button>
            )}
        </div>
    );
}

export function SkeletonRows({ rows = 3, height = 48 }: { rows?: number; height?: number }) {
    return (
        <div className="flex flex-col gap-2" aria-hidden="true">
            {Array.from({ length: rows }, (_, i) => <div key={i} className="ptk-skeleton rounded-md" style={{ height }} />)}
        </div>
    );
}
