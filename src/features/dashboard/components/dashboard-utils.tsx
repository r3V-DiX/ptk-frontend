// src/features/dashboard/components/dashboard-utils.tsx
// Small shared pieces used only within dashboard panels.
// Not exported as a standalone route — import directly.

import React from 'react';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

// ─── SevRow ───────────────────────────────────────────────────────────────────
// Severity bar row used in the "By Severity" panel.

export function SevRow({ label, value, max, color }: {
    label: string; value: number; max: number; color: string;
}) {
    const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, textAlign: 'right', fontSize: 9, fontWeight: 700, flexShrink: 0, color, ...mono }}>{label}</div>
            <div style={{ flex: 1, height: 5, borderRadius: 2, overflow: 'hidden', backgroundColor: 'var(--bg-hover)' }}>
                <div style={{ height: '100%', borderRadius: 2, width: `${pct}%`, backgroundColor: color, boxShadow: `0 0 5px ${color}55`, transition: 'width 0.7s ease' }} />
            </div>
            <div style={{ width: 24, textAlign: 'right', fontSize: 11, flexShrink: 0, color: 'var(--text-muted)', ...mono }}>{value}</div>
        </div>
    );
}

// ─── buildScoreExplanation ────────────────────────────────────────────────────
// Returns a one-line human explanation of what's driving the score.

export function buildScoreExplanation(
    score: number,
    trend: string | null | undefined,
    newThisWeek: number,
    criticalCount: number,
    highCount: number,
): string {
    if (score >= 80) {
        if (trend === 'improving') return 'Score improved this week — keep it up.';
        return 'Security posture is healthy. Keep scanning regularly.';
    }
    if (criticalCount > 0) {
        return `${criticalCount} critical finding${criticalCount > 1 ? 's are' : ' is'} pulling your score down. Fix ${criticalCount > 1 ? 'these' : 'this'} first.`;
    }
    if (highCount > 0 && newThisWeek > 0) {
        return `${newThisWeek} new finding${newThisWeek > 1 ? 's' : ''} this week including ${highCount} high severity. Review and remediate.`;
    }
    if (newThisWeek > 0) {
        return `${newThisWeek} new finding${newThisWeek > 1 ? 's' : ''} discovered this week. Review the findings tab.`;
    }
    if (highCount > 0) {
        return `${highCount} high severity finding${highCount > 1 ? 's' : ''} need attention.`;
    }
    return 'Medium and low severity findings are accumulating. Work through the findings list.';
}