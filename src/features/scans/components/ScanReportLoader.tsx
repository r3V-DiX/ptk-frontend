// src/features/scans/components/ScanReportLoader.tsx
// Calm page-open loader: shield tile, label and a thin indeterminate progress line.

import { ShieldCheck } from 'lucide-react';

export default function ScanReportLoader() {
    return (
        <div className="sr-root grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
            <div className="grid justify-items-center gap-3.5">
                <div className="sr-loader-in grid size-12 place-items-center rounded-[13px] border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs">
                    <ShieldCheck size={22} strokeWidth={1.7} className="text-[var(--accent-primary)]" />
                </div>
                <p className="sr-loader-in m-0 text-[13.5px] font-medium text-[var(--text-muted)] [animation-delay:120ms]">
                    Preparing your report
                </p>
                <div className="sr-loader-in h-0.5 w-[132px] overflow-hidden rounded-sm bg-[var(--border-subtle)] [animation-delay:200ms]">
                    <i className="sr-loader-bar block h-full w-2/5 bg-[var(--accent-primary)]" />
                </div>
            </div>
        </div>
    );
}
