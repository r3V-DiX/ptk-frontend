'use client';
// src/features/targets/components/asm/AsmTakeoverAlert.tsx

import React from 'react';
import { ShieldAlert } from 'lucide-react';

export interface AsmTakeoverAlertProps {
    takeoverRisksCount: number;
    onFilterTakeovers: () => void;
}

export function AsmTakeoverAlert({
    takeoverRisksCount,
    onFilterTakeovers,
}: AsmTakeoverAlertProps) {
    if (takeoverRisksCount <= 0) return null;

    return (
        <div
            role="alert"
            className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-5 py-4"
            style={{ animation: 'ptk-fade-in 240ms ease-out both' }}>
            <span
                aria-hidden="true"
                className="grid size-9 place-items-center rounded-xl bg-[var(--bg-card)] text-[var(--sev-critical-text)] shrink-0">
                <ShieldAlert size={20} />
            </span>
            <div className="min-w-[240px] flex-1">
                <b className="block text-sm font-bold text-[var(--sev-critical-text)]">
                    Subdomain Takeover Detected ({takeoverRisksCount} dangling DNS record{takeoverRisksCount !== 1 ? 's' : ''})
                </b>
                <span className="text-xs text-[var(--text-muted)] leading-relaxed">
                    One or more subdomains point to an unclaimed third-party cloud service (e.g. S3, Heroku, GitHub Pages).
                    An attacker can register the missing resource to take over the subdomain and hijack authentication cookies.
                </span>
            </div>
            <button
                type="button"
                onClick={onFilterTakeovers}
                className="rounded-lg bg-[var(--bg-card)] border border-[var(--sev-critical-border)] px-3 py-1.5 text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer">
                Filter Takeovers →
            </button>
        </div>
    );
}
