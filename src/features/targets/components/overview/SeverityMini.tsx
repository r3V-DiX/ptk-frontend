// src/features/targets/components/overview/SeverityMini.tsx
// Thin stacked severity bar with counts. Renders nothing when there is no breakdown.

import { SEVERITY_KEYS, clampPct, safeCount, severityTotal, type CssVars, type SeverityCounts } from './overview-helpers';
import { severityMeta } from './overview-severity';

export function SeverityMini({ counts, showCounts = true }: { counts: SeverityCounts | null; showCounts?: boolean }) {
    if (!counts) return null;
    const total = severityTotal(counts);
    if (total <= 0) return null;
    const present = SEVERITY_KEYS.filter(k => safeCount(counts[k]) > 0);
    return (
        <>
            <div className="mt-[9px] flex h-[9px] max-w-[420px] gap-[3px] overflow-hidden rounded-full bg-[var(--border-default)]" aria-hidden="true">
                {present.map((k, i) => {
                    const style: CssVars = { width: `${clampPct((safeCount(counts[k]) / total) * 100)}%`, backgroundColor: severityMeta(k)?.dot, animationDelay: `${i * 80}ms` };
                    return <i key={k} className="ovw-share-seg block h-full" style={style} />;
                })}
            </div>
            {showCounts && (
                <div className="mt-[7px] flex flex-wrap gap-x-3.5 gap-y-1.5 text-[12.5px] text-[var(--text-muted)]">
                    {present.map(k => (
                        <span key={k} className="inline-flex items-center gap-1.5">
                            <i aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: severityMeta(k)?.dot }} />
                            {severityMeta(k)?.label} <b className="font-mono text-[var(--text-primary)]">{safeCount(counts[k])}</b>
                        </span>
                    ))}
                </div>
            )}
        </>
    );
}
