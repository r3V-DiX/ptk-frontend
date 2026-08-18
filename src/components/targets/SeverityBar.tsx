'use client';

export default function SeverityBar({
    crit,
    high,
    med,
    low,
}: {
    crit: number;
    high: number;
    med: number;
    low: number;
}) {
    const total = crit + high + med + low;
    if (total === 0) return <span className="text-xs text-[var(--status-success)] font-mono font-bold">0 flaws</span>;
    const segs = [
        { val: crit, color: 'bg-[var(--sev-critical)]' },
        { val: high, color: 'bg-[var(--sev-high)]' },
        { val: med,  color: 'bg-[var(--sev-medium)]' },
        { val: low,  color: 'bg-[var(--sev-low)]' },
    ].filter(s => s.val > 0);

    return (
        <div title={`Critical: ${crit}, High: ${high}, Med: ${med}, Low: ${low}`} className="flex flex-col gap-1.5 w-full max-w-[130px]">
            <div className="flex h-2 rounded-full overflow-hidden gap-0.5 bg-[var(--bg-elevated)] p-0.5 border border-[var(--border-subtle)]">
                {segs.map((s, i) => (
                    <div key={i} className={`h-full rounded-full ${s.color}`} style={{ flex: s.val / total }} />
                ))}
            </div>
            <span className="text-[11px] font-bold font-mono text-[var(--text-secondary)]">
                {total} open {total === 1 ? 'vuln' : 'vulns'}
            </span>
        </div>
    );
}
