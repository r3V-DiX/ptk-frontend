'use client';
// src/features/targets/components/overview/AiSummaryCard.tsx
// Entry point to the on-demand AI summary. The summary itself is generated in the Intelligence tab.

import React from 'react';
import { Sparkles } from 'lucide-react';
import { OverviewCard } from './OverviewCard';

export function AiSummaryCard({ onGenerate }: { onGenerate?: () => void }) {
    return (
        <OverviewCard
            icon={<Sparkles size={17} />}
            title="AI summary"
            subtitle="Plain-language report"
            index={4}
            className="border-[var(--accent-border)] bg-[linear-gradient(160deg,var(--accent-subtle),var(--bg-card)_60%)]"
        >
            <p className="m-0 mb-3.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                A short summary of your biggest risks and what to fix first. Created when you ask for it.
            </p>
            {onGenerate && (
                <button
                    type="button"
                    onClick={onGenerate}
                    className="ovw-press inline-flex w-fit cursor-pointer items-center gap-2 rounded-[11px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[var(--accent-secondary)] hover:shadow-lg"
                >
                    <Sparkles size={14} aria-hidden="true" />
                    Generate summary
                </button>
            )}
        </OverviewCard>
    );
}
