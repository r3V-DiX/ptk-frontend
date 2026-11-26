'use client';
// src/features/targets/components/overview/FirstScanCard.tsx
// Friendly empty state for a target that has never been scanned. The button uses the page's existing scan action.

import { Play } from 'lucide-react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { OverviewCard } from './OverviewCard';

export function FirstScanCard({ host, onRun }: { host: string; onRun?: () => void }) {
    return (
        <OverviewCard icon={<Play size={17} />} title="No scans yet" subtitle="Run a scan to see findings and a score" index={1}>
            <p className="m-0 mb-3.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Scan <span className="font-mono font-semibold text-[var(--text-primary)]">{safeText(host, 80)}</span> to find open ports, exposed services and misconfigurations.
            </p>
            {onRun && (
                <button
                    type="button"
                    onClick={onRun}
                    className="ovw-press inline-flex w-fit cursor-pointer items-center gap-2 rounded-[11px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[var(--accent-secondary)] hover:shadow-lg"
                >
                    <Play size={14} aria-hidden="true" />
                    Run a first scan
                </button>
            )}
        </OverviewCard>
    );
}
