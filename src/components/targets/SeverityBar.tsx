'use client';

export default function SeverityBar({
    crit,
    high,
    med,
    low,
    info = 0,
}: {
    crit: number;
    high: number;
    med: number;
    low: number;
    info?: number;
}) {
    const total = crit + high + med + low + info;
    if (total === 0) return <span className="text-xs text-[var(--status-success)] font-mono font-bold">No findings</span>;
    const segs = [
        { val: crit, color: 'bg-[var(--sev-critical)]' },
        { val: high, color: 'bg-[var(--sev-high)]' },
        { val: med,  color: 'bg-[var(--sev-medium)]' },
        { val: low,  color: 'bg-[var(--sev-low)]' },
        { val: info, color: 'bg-[var(--text-muted)]' },
    ].filter(s => s.val > 0);

    return (
        <div
            role="img"
            aria-label={`Critical ${crit}, High ${high}, Medium ${med}, Low ${low}, Info ${info}`}
            title={`Critical: ${crit}, High: ${high}, Medium: ${med}, Low: ${low}, Info: ${info}`}
            className="flex flex-col gap-1.5 w-full max-w-[150px]"
        >
            <div className="flex h-[7px] group-hover/row:h-[9px] transition-[height] duration-200 rounded-full overflow-hidden gap-0.5 bg-[var(--bg-elevated)]">
                {segs.map((s, i) => (
                    <div key={i} className={`h-full rounded-full ${s.color}`} style={{ flex: s.val / total }} />
                ))}
            </div>
            <span className="text-xs font-bold font-mono text-[var(--text-secondary)]">
                {total} {total === 1 ? 'finding' : 'findings'}
            </span>
        </div>
    );
}
