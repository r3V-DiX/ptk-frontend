// src/features/targets/components/GroupRow.tsx

import { useRouter } from 'next/navigation';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import SevPills from '@/components/ui/SevPills';
import ChildRow from './ChildRow';
import { staggerIn } from '@/lib/animations';

function scoreColor(s: number) {
    if (s >= 80) return 'var(--accent-primary)';
    if (s >= 60) return 'var(--sev-medium-text)';
    return 'var(--sev-critical-text)';
}

interface Props {
    group:        ApiTarget;
    children:     ApiTarget[];
    expanded:     boolean;
    onToggle:     () => void;
    onDelete:     (id: string, host: string) => void;
    onAddAsset?:  (group: ApiTarget) => void;
}

export default function GroupRow({ group, children, expanded, onToggle, onDelete, onAddAsset }: Props) {
    const router = useRouter();
    const rawScore = group.stats?.score;
    const score    = rawScore != null ? Math.round(rawScore) : null;

    return (
        <>
            <div
                onClick={onToggle}
                style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '12px 20px', cursor: 'pointer',
                    borderBottom: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)', transition: 'background 0.1s',
                }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-elevated))')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}>

                <span style={{
                    fontSize: 10, color: 'var(--text-faint)', flexShrink: 0,
                    display: 'inline-block', transition: 'transform 0.15s',
                    transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
                }}>▶</span>

                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 10, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>⊕</span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                            {group.host}
                        </span>
                        {group.name && (
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>— {group.name}</span>
                        )}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2, fontFamily: 'var(--font-sans)' }}>
                        {children.length} subdomain{children.length !== 1 ? 's' : ''}
                    </div>
                </div>

                <span className="trow-sevpills"><SevPills bySeverity={group.stats?.by_severity ?? {}} /></span>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    {score != null ? (
                        <>
                            <div style={{ fontSize: 16, fontWeight: 800, color: scoreColor(score), fontFamily: 'var(--font-sans)' }}>{score}</div>
                            <div style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>avg</div>
                        </>
                    ) : (
                        <div style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>Not scanned</div>
                    )}
                </div>

                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {onAddAsset && (
                        <button
                            onClick={e => { e.stopPropagation(); onAddAsset(group); }}
                            style={{ padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)' }}
                            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--accent-primary)'; el.style.color = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border-default)'; el.style.color = 'var(--text-muted)'; }}>
                            + Asset
                        </button>
                    )}
                    <button
                        onClick={e => { e.stopPropagation(); router.push(`/dashboard/targets/${group.id}`); }}
                        style={{ padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                        View
                    </button>
                    <button
                        onClick={e => { e.stopPropagation(); onDelete(group.id, group.host); }}
                        style={{ padding: '4px 8px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-faint)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)' }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--sev-high-text)'; el.style.borderColor = 'var(--sev-high-border)'; el.style.backgroundColor = 'var(--sev-high-bg)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-faint)'; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'transparent'; }}>
                        ✕
                    </button>
                </div>
            </div>

            {/* Children */}
            {expanded && children.map((child, idx) => (
                <div key={child.id} style={staggerIn(idx, 'slide-up', 30)}>
                    <ChildRow
                        child={child}
                        isLast={idx === children.length - 1}
                        onDelete={onDelete}
                    />
                </div>
            ))}

            {!expanded && children.length > 0 && (
                <div style={{
                    padding: '5px 20px 5px 52px', fontSize: 10,
                    color: 'var(--text-faint)', borderBottom: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-primary)', fontFamily: 'var(--font-sans)',
                    animation: 'ptk-fade-in 150ms ease-out both',
                }}>
                    {children.length} target{children.length !== 1 ? 's' : ''} — click to expand
                </div>
            )}
        </>
    );
}
