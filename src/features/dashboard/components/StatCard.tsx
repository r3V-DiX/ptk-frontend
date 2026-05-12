// Path: src/features/dashboard/components/StatCard.tsx
// Redesigned from src/components/dashboard/StatCard.tsx — matches app terminal theme

interface StatCardProps {
    label: string;
    value: string | number;
    subtext?: string;
    subValue?: string | number;
    subLabel?: string;
    color?: string;
    accentBorder?: boolean;
}

export default function StatCard({
    label,
    value,
    subtext,
    subValue,
    subLabel,
    color = 'var(--text-primary)',
    accentBorder = false,
}: StatCardProps) {
    return (
        <div
            className="p-5"
            style={{
                backgroundColor: 'var(--bg-card)',
                border: `1px solid ${accentBorder ? color : 'var(--border-default)'}`,
                borderRadius: '2px',
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            }}
        >
            <div className="text-xs tracking-wider uppercase mb-3" style={{ color: 'var(--text-muted)' }}>
                {label}
            </div>
            <div className="text-3xl font-bold mb-1" style={{ color }}>
                {value}
            </div>
            {subtext && (
                <div className="text-xs mb-3" style={{ color: 'var(--text-faint)' }}>{subtext}</div>
            )}
            {(subValue !== undefined || subLabel) && (
                <>
                    <div className="h-px mb-2" style={{ backgroundColor: 'var(--border-default)' }} />
                    <div className="flex justify-between text-xs">
                        <span style={{ color: 'var(--text-muted)' }}>{subLabel}</span>
                        <span style={{ color }}>{subValue}</span>
                    </div>
                </>
            )}
        </div>
    );
}