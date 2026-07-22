'use client';
// src/features/reports/components/studio/ReportExplorer.tsx
// Left panel — report explorer with sections, structure navigation, drafts.

import React, { useState, useCallback, useMemo } from 'react';
import { GripVertical, Eye, EyeOff, Search, X, FileText, Clock, Layers } from 'lucide-react';
import type { ReportSection } from '../../types';
import { loadAllDrafts } from '../../store';
import { useRouter } from 'next/navigation';

// ── Explorer tabs ─────────────────────────────────────────────────────────────

type ExplorerTab = 'sections' | 'recent' | 'drafts';

interface Props {
    sections: ReportSection[];
    activeSectionId: string | null;
    reportId: string;
    onSectionSelect: (id: string) => void;
    onSectionToggle: (id: string) => void;
    onReorder: (sections: ReportSection[]) => void;
}

export function ReportExplorer({
    sections, activeSectionId, reportId,
    onSectionSelect, onSectionToggle, onReorder,
}: Props) {
    const router = useRouter();
    const [tab, setTab] = useState<ExplorerTab>('sections');
    const [search, setSearch] = useState('');
    const [dragIdx, setDragIdx] = useState<number | null>(null);
    const [overIdx, setOverIdx] = useState<number | null>(null);

    const sorted = useMemo(() =>
        [...sections].sort((a, b) => a.order - b.order),
    [sections]);

    const filtered = useMemo(() => {
        if (!search.trim()) return sorted;
        const q = search.toLowerCase();
        return sorted.filter(s => s.label.toLowerCase().includes(q));
    }, [sorted, search]);

    const drafts = useMemo(() => loadAllDrafts().slice(0, 12), []);
    const enabledCount = sorted.filter(s => s.enabled).length;

    // ── Drag handlers ─────────────────────────────────────────────────────────

    const handleDragStart = useCallback((e: React.DragEvent, idx: number) => {
        setDragIdx(idx);
        e.dataTransfer.effectAllowed = 'move';
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent, idx: number) => {
        e.preventDefault();
        setOverIdx(idx);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent, dropIdx: number) => {
        e.preventDefault();
        if (dragIdx === null || dragIdx === dropIdx) { setDragIdx(null); setOverIdx(null); return; }
        const next = [...sorted];
        const [moved] = next.splice(dragIdx, 1);
        next.splice(dropIdx, 0, moved);
        onReorder(next.map((s, i) => ({ ...s, order: i })));
        setDragIdx(null); setOverIdx(null);
    }, [dragIdx, sorted, onReorder]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', fontFamily: 'var(--font-sans)' }}>
            {/* Panel header */}
            <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
                <div style={{ display: 'flex', gap: 2 }}>
                    {([
                        { id: 'sections' as ExplorerTab, icon: <Layers size={12} />, label: 'Sections' },
                        { id: 'recent'   as ExplorerTab, icon: <Clock   size={12} />, label: 'Recent'   },
                        { id: 'drafts'   as ExplorerTab, icon: <FileText size={12} />, label: 'Drafts'  },
                    ]).map(t => (
                        <button key={t.id} onClick={() => setTab(t.id)}
                            style={{
                                flex: 1, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                                fontSize: 10, fontWeight: tab === t.id ? 700 : 500,
                                color: tab === t.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                                backgroundColor: tab === t.id ? 'var(--accent-subtle)' : 'transparent',
                                border: `1px solid ${tab === t.id ? 'var(--accent-border)' : 'transparent'}`,
                                borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                                textTransform: 'uppercase', letterSpacing: '0.06em',
                            }}>
                            {t.icon} {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Search (sections only) */}
            {tab === 'sections' && (
                <div style={{ padding: '8px 10px', flexShrink: 0, borderBottom: '1px solid var(--border-subtle)' }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={11} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Filter sections…"
                            style={{
                                width: '100%', height: 28, padding: '0 28px 0 26px',
                                fontSize: 11, backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                                fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box',
                            }}
                        />
                        {search && (
                            <button onClick={() => setSearch('')}
                                style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                                <X size={11} />
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>

                {/* ── Sections tab ── */}
                {tab === 'sections' && (
                    <>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 4px 6px', marginBottom: 2 }}>
                            <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                                {enabledCount}/{sorted.length} sections
                            </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {filtered.map((section, idx) => {
                                const isActive  = section.id === activeSectionId;
                                const isDragged = dragIdx === idx;
                                const isOver    = overIdx === idx && dragIdx !== idx;
                                return (
                                    <div
                                        key={section.id}
                                        draggable
                                        onDragStart={e => handleDragStart(e, idx)}
                                        onDragOver={e  => handleDragOver(e, idx)}
                                        onDrop={e      => handleDrop(e, idx)}
                                        onDragEnd={() => { setDragIdx(null); setOverIdx(null); }}
                                        onClick={() => section.enabled && onSectionSelect(section.id)}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: 6,
                                            padding: '6px 7px', borderRadius: 'var(--radius-sm)',
                                            border: isOver ? '1px dashed var(--accent-primary)' : isActive ? '1px solid var(--accent-border)' : '1px solid transparent',
                                            backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
                                            cursor: section.enabled ? 'pointer' : 'default',
                                            opacity: isDragged ? 0.4 : section.enabled ? 1 : 0.45,
                                            transition: 'all 100ms ease', userSelect: 'none',
                                        }}
                                    >
                                        <span style={{ color: 'var(--text-muted)', cursor: 'grab', flexShrink: 0 }}>
                                            <GripVertical size={12} />
                                        </span>
                                        <span style={{
                                            flexShrink: 0, width: 15, height: 15, borderRadius: '50%',
                                            backgroundColor: isActive ? 'var(--accent-primary)' : section.enabled ? 'var(--bg-elevated)' : 'var(--bg-elevated)',
                                            border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                            fontSize: 7, fontWeight: 700,
                                            color: isActive ? 'white' : 'var(--text-muted)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontFamily: 'var(--font-mono)',
                                        }}>
                                            {section.order + 1}
                                        </span>
                                        <span style={{
                                            flex: 1, fontSize: 11, fontWeight: isActive ? 600 : 500,
                                            color: section.enabled ? isActive ? 'var(--accent-primary)' : 'var(--text-primary)' : 'var(--text-muted)',
                                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                        }}>
                                            {section.label}
                                        </span>
                                        <button
                                            onClick={e => { e.stopPropagation(); onSectionToggle(section.id); }}
                                            title={section.enabled ? 'Disable' : 'Enable'}
                                            style={{ flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: section.enabled ? 'var(--text-muted)' : 'var(--border-strong)', display: 'flex', alignItems: 'center' }}
                                        >
                                            {section.enabled ? <Eye size={11} /> : <EyeOff size={11} />}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}

                {/* ── Recent tab ── */}
                {tab === 'recent' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '4px 4px 8px' }}>Recent Reports</p>
                        {drafts.slice(0, 8).map(d => (
                            <button key={d.id} onClick={() => router.push(`/dashboard/reports/studio/${d.id}`)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 8, padding: '7px 8px',
                                    borderRadius: 'var(--radius-sm)', border: `1px solid ${d.id === reportId ? 'var(--accent-border)' : 'transparent'}`,
                                    backgroundColor: d.id === reportId ? 'var(--accent-subtle)' : 'transparent',
                                    cursor: 'pointer', textAlign: 'left', width: '100%',
                                    fontFamily: 'var(--font-sans)', transition: 'all 100ms ease',
                                }}
                                onMouseEnter={e => { if (d.id !== reportId) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                onMouseLeave={e => { if (d.id !== reportId) e.currentTarget.style.backgroundColor = 'transparent'; }}
                            >
                                <FileText size={12} style={{ flexShrink: 0, color: d.id === reportId ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <p style={{ margin: 0, fontSize: 11, fontWeight: d.id === reportId ? 600 : 500, color: d.id === reportId ? 'var(--accent-primary)' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</p>
                                    <p style={{ margin: 0, fontSize: 9, color: 'var(--text-muted)' }}>{new Date(d.updated_at).toLocaleDateString()}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                {/* ── Drafts tab ── */}
                {tab === 'drafts' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '4px 4px 8px' }}>All Drafts ({drafts.length})</p>
                        {drafts.length === 0 && (
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 24 }}>No drafts yet</p>
                        )}
                        {drafts.map(d => (
                            <button key={d.id} onClick={() => router.push(`/dashboard/reports/studio/${d.id}`)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 8, padding: '7px 8px',
                                    borderRadius: 'var(--radius-sm)', border: `1px solid ${d.id === reportId ? 'var(--accent-border)' : 'transparent'}`,
                                    backgroundColor: d.id === reportId ? 'var(--accent-subtle)' : 'transparent',
                                    cursor: 'pointer', textAlign: 'left', width: '100%',
                                    fontFamily: 'var(--font-sans)', transition: 'all 100ms ease',
                                }}
                                onMouseEnter={e => { if (d.id !== reportId) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                onMouseLeave={e => { if (d.id !== reportId) e.currentTarget.style.backgroundColor = 'transparent'; }}
                            >
                                <FileText size={12} style={{ flexShrink: 0, color: d.id === reportId ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <p style={{ margin: 0, fontSize: 11, fontWeight: d.id === reportId ? 600 : 500, color: d.id === reportId ? 'var(--accent-primary)' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</p>
                                    <p style={{ margin: 0, fontSize: 9, color: 'var(--text-muted)' }}>
                                        {d.template_id.replace(/_/g, ' ')} · {d.sections.filter(s => s.enabled).length} sections
                                    </p>
                                </div>
                                <span style={{ fontSize: 8, fontWeight: 700, textTransform: 'uppercase', padding: '2px 5px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', flexShrink: 0 }}>
                                    {d.status}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
