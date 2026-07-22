'use client';
// src/features/reports/components/SectionSidebar.tsx
// Draggable section list panel for the builder's structure tab.

import React, { useState, useCallback } from 'react';
import { GripVertical, Eye, EyeOff } from 'lucide-react';
import type { ReportSection } from '../types';

interface Props {
    sections:       ReportSection[];
    activeSection:  string | null;
    onSelect:       (id: string) => void;
    onToggle:       (id: string) => void;
    onReorder:      (sections: ReportSection[]) => void;
}

export function SectionSidebar({ sections, activeSection, onSelect, onToggle, onReorder }: Props) {
    const [dragIdx, setDragIdx]   = useState<number | null>(null);
    const [overIdx, setOverIdx]   = useState<number | null>(null);
    const sorted = [...sections].sort((a, b) => a.order - b.order);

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
        if (dragIdx === null || dragIdx === dropIdx) {
            setDragIdx(null); setOverIdx(null); return;
        }
        const next = [...sorted];
        const [moved] = next.splice(dragIdx, 1);
        next.splice(dropIdx, 0, moved);
        onReorder(next.map((s, i) => ({ ...s, order: i })));
        setDragIdx(null); setOverIdx(null);
    }, [dragIdx, sorted, onReorder]);

    const handleDragEnd = useCallback(() => {
        setDragIdx(null); setOverIdx(null);
    }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 8px', padding: '0 4px' }}>
                Sections ({sorted.filter(s => s.enabled).length}/{sorted.length} enabled)
            </p>
            {sorted.map((section, idx) => {
                const isActive  = section.id === activeSection;
                const isDragged = dragIdx === idx;
                const isOver    = overIdx === idx && dragIdx !== idx;

                return (
                    <div
                        key={section.id}
                        draggable
                        onDragStart={e => handleDragStart(e, idx)}
                        onDragOver={e  => handleDragOver(e, idx)}
                        onDrop={e      => handleDrop(e, idx)}
                        onDragEnd={handleDragEnd}
                        onClick={() => section.enabled && onSelect(section.id)}
                        style={{
                            display:         'flex',
                            alignItems:      'center',
                            gap:             6,
                            padding:         '7px 8px',
                            borderRadius:    'var(--radius-sm)',
                            border:          isOver ? '1px dashed var(--accent-primary)' : isActive ? '1px solid var(--accent-border)' : '1px solid transparent',
                            backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
                            cursor:          section.enabled ? 'pointer' : 'default',
                            opacity:         isDragged ? 0.4 : section.enabled ? 1 : 0.45,
                            transition:      'all 120ms ease',
                            userSelect:      'none',
                            marginBottom:    isOver ? 2 : 0,
                        }}
                    >
                        {/* Drag handle */}
                        <span style={{ color: 'var(--text-muted)', cursor: 'grab', flexShrink: 0 }}>
                            <GripVertical size={13} />
                        </span>

                        {/* Order number */}
                        <span style={{
                            flexShrink: 0, width: 16, height: 16, borderRadius: '50%',
                            backgroundColor: section.enabled ? isActive ? 'var(--accent-primary)' : 'var(--bg-elevated)' : 'var(--bg-elevated)',
                            border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                            fontSize: 8, fontWeight: 700,
                            color: isActive ? 'white' : 'var(--text-muted)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontFamily: 'var(--font-mono)',
                        }}>
                            {idx + 1}
                        </span>

                        {/* Label */}
                        <span style={{
                            flex: 1, fontSize: 11, fontWeight: isActive ? 600 : 500,
                            color: section.enabled ? isActive ? 'var(--accent-primary)' : 'var(--text-primary)' : 'var(--text-muted)',
                            fontFamily: 'var(--font-sans)',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                            {section.label}
                        </span>

                        {/* Toggle visibility */}
                        <button
                            onClick={e => { e.stopPropagation(); onToggle(section.id); }}
                            title={section.enabled ? 'Disable section' : 'Enable section'}
                            style={{
                                flexShrink: 0, background: 'none', border: 'none',
                                cursor: 'pointer', padding: 2,
                                color: section.enabled ? 'var(--text-muted)' : 'var(--border-strong)',
                                display: 'flex', alignItems: 'center',
                            }}
                        >
                            {section.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
