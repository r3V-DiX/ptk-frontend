'use client';
// src/components/new-scan/components/ToolsPanel.tsx

import React, { useCallback } from 'react';
import { getTool, getToolDefaults, type ToolDefinition, type ToolOptionField } from '@/lib/config/tools';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { FieldView } from '../shared';

// ─── Category grouping (unchanged) ───────────────────────────────────────────
const CATEGORY_ORDER = ['Web Scanner', 'Network', 'Recon', 'Email Security', 'CMS'];

function groupByCategory(tools: ToolDefinition[]) {
    const map: Record<string, ToolDefinition[]> = {};
    for (const t of tools) {
        const cat = (t as any).category ?? 'Other';
        if (!map[cat]) map[cat] = [];
        map[cat].push(t);
    }
    const ordered: { cat: string; tools: ToolDefinition[] }[] = [];
    for (const cat of CATEGORY_ORDER) {
        if (map[cat]) ordered.push({ cat, tools: map[cat] });
    }
    for (const cat of Object.keys(map)) {
        if (!CATEGORY_ORDER.includes(cat)) ordered.push({ cat, tools: map[cat] });
    }
    return ordered;
}

// ─── Tool row ─────────────────────────────────────────────────────────────────
function ToolRow({ tool, selected, active, modified, onCheck, onOpen }: {
    tool: ToolDefinition;
    selected: boolean; active: boolean; modified: boolean;
    onCheck: () => void; onOpen: () => void;
}) {
    const [hovered, setHovered] = React.useState(false);

    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '8px 10px 8px 14px',
                marginBottom: 1, position: 'relative', cursor: 'pointer',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${active ? 'var(--accent-border)' : 'transparent'}`,
                backgroundColor: active
                    ? 'var(--accent-subtle)'
                    : hovered
                    ? 'var(--bg-elevated)'
                    : 'transparent',
                transition: 'background-color .1s, border-color .1s',
            }}
        >
            {/* Left accent bar — 3px indigo when selected */}
            <div style={{
                position: 'absolute', left: 0, top: 6, bottom: 6, width: 3,
                borderRadius: '0 2px 2px 0',
                backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                transition: 'background-color .15s',
            }} />

            {/* Checkbox */}
            <div
                onClick={e => { e.stopPropagation(); onCheck(); }}
                style={{
                    width: 15, height: 15, borderRadius: 'var(--radius-xs)', flexShrink: 0,
                    border: `1.5px solid ${selected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                    backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all .12s', cursor: 'pointer',
                }}
            >
                {selected && (
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <path d="M1 4l2 2 4-4" stroke="var(--text-inverse)" strokeWidth="1.8"
                            strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                )}
            </div>

            {/* Label */}
            <div style={{ flex: 1, minWidth: 0 }} onClick={onOpen}>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                    color: 'var(--text-primary)',
                    marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {tool.label}
                </p>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11,
                    color: 'var(--text-muted)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {tool.desc}
                </p>
            </div>

            {/* Indicators */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                {modified && (
                    <div style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />
                )}
                {selected && (
                    <span style={{
                        fontSize: 13, lineHeight: 1,
                        color: active ? 'var(--accent-primary)' : 'var(--border-strong)',
                        transition: 'color .12s',
                    }}>›</span>
                )}
            </div>
        </div>
    );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyConfig() {
    return (
        <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            padding: '0 32px', gap: 0,
        }}>
            <div style={{
                width: 72, height: 72, marginBottom: 20,
                display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 4, opacity: 0.2,
            }}>
                {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} style={{
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: i === 4 ? 'var(--accent-primary)' : 'var(--border-default)',
                    }} />
                ))}
            </div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6, textAlign: 'center' }}>
                No tool selected
            </p>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.6 }}>
                Check a tool on the left,<br />then click its name to configure
            </p>
        </div>
    );
}

// ─── Config panel ─────────────────────────────────────────────────────────────
function ConfigPanel({ tool, options, nonDefaults, onFieldChange }: {
    tool: ToolDefinition | null;
    options: Record<string, any>;
    nonDefaults: number;
    onFieldChange: (k: string, v: any) => void;
}) {
    if (!tool) return <EmptyConfig />;

    const category = (tool as any).category ?? 'Tool';

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', flexShrink: 0, borderBottom: '1px solid var(--border-default)' }}>
                {/* Breadcrumb */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 10 }}>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>
                        {category}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--border-strong)' }}>›</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-secondary)' }}>
                        {tool.label}
                    </span>
                </div>

                {/* Tool name + badges */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 6 }}>
                            {tool.label}
                        </p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                            {tool.desc}
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: 5, flexShrink: 0, paddingTop: 2 }}>
                        <span style={{
                            fontFamily: 'var(--font-sans)', fontSize: 11, padding: '3px 8px',
                            borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)',
                            color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)',
                        }}>
                            {tool.fields.length} options
                        </span>
                        {nonDefaults > 0 && (
                            <span style={{
                                fontFamily: 'var(--font-sans)', fontSize: 11, padding: '3px 8px',
                                borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)',
                                color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
                            }}>
                                {nonDefaults} modified
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {tool.fields.length > 0 ? (
                    tool.fields.map((field: ToolOptionField) => (
                        <FieldView
                            key={field.key}
                            field={field}
                            value={options[field.key] !== undefined ? options[field.key] : field.default}
                            onChange={onFieldChange}
                        />
                    ))
                ) : (
                    <div style={{
                        display: 'flex', gap: 12, padding: '14px 16px',
                        borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)',
                        backgroundColor: 'var(--accent-subtle)', marginTop: 4,
                    }}>
                        <div style={{
                            width: 28, height: 28, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            backgroundColor: 'var(--accent-primary)',
                        }}>
                            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                                <path d="M2 6l3 3 5-5" stroke="var(--text-inverse)" strokeWidth="2"
                                    strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                        <div>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 4 }}>
                                No configuration needed
                            </p>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                                {tool.label} runs with optimised built-in defaults.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Loading skeleton (unchanged) ─────────────────────────────────────────────
function ToolListSkeleton() {
    return (
        <div style={{ padding: '8px 6px' }}>
            {[5, 3, 2].map((count, gi) => (
                <div key={gi} style={{ marginBottom: 12 }}>
                    <div style={{ height: 10, width: 60, borderRadius: 2, marginBottom: 8, marginLeft: 8, backgroundColor: 'var(--border-default)', opacity: 0.5 }} />
                    {Array.from({ length: count }).map((_, i) => (
                        <div key={i} style={{ height: 42, borderRadius: 2, marginBottom: 1, backgroundColor: 'var(--border-subtle)', opacity: 0.4 }} />
                    ))}
                </div>
            ))}
        </div>
    );
}

// ─── Interfaces (unchanged) ───────────────────────────────────────────────────
export interface ToolsPanelState {
    selectedTools: string[];
    options: Record<string, Record<string, any>>;
    activeTab: string | null;
}

export interface ToolsPanelHandlers {
    onCheck: (id: string) => void;
    onOpen: (id: string) => void;
    onFieldChange: (toolId: string, key: string, val: any) => void;
    onSelectAll: (availableTools: ToolDefinition[]) => void;
    onClearAll: () => void;
    getNonDefaults: (id: string) => number;
}

// ─── Main ToolsPanel ──────────────────────────────────────────────────────────
export function ToolsPanel({ state, handlers }: {
    state: ToolsPanelState;
    handlers: ToolsPanelHandlers;
}) {
    const { selectedTools, options, activeTab } = state;
    const { onCheck, onOpen, onFieldChange, onSelectAll, onClearAll, getNonDefaults } = handlers;

    const { tools: activeTools, loading, error } = useActiveTools();

    const isSelected = (id: string) => selectedTools.includes(id);
    const activeToolDef = activeTab ? (getTool(activeTab, activeTools) ?? null) : null;
    const showConfig = activeToolDef && isSelected(activeToolDef.id);
    const activeOpts = activeTab ? (options[activeTab] ?? {}) : {};
    const grouped = groupByCategory(activeTools);

    return (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

            {/* Left — tool list */}
            <div style={{
                width: 234, flexShrink: 0, display: 'flex', flexDirection: 'column',
                borderRight: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)',
            }}>
                {/* Header */}
                <div style={{
                    padding: '10px 14px', borderBottom: '1px solid var(--border-subtle)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
                }}>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                        Tools
                    </span>
                    {selectedTools.length > 0 && (
                        <span style={{
                            fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
                            padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                            color: 'var(--accent-primary)',
                        }}>
                            {selectedTools.length} selected
                        </span>
                    )}
                </div>

                {/* Tool list body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '6px 6px 4px' }}>
                    {loading ? (
                        <ToolListSkeleton />
                    ) : error ? (
                        <div style={{ padding: '12px', fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--status-error)' }}>
                            Failed to load tools
                        </div>
                    ) : grouped.length === 0 ? (
                        <div style={{ padding: '12px', fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>
                            No active tools available
                        </div>
                    ) : (
                        grouped.map(({ cat, tools }, gi) => (
                            <div key={cat} style={{ marginBottom: gi < grouped.length - 1 ? 8 : 0 }}>
                                <div style={{ padding: '6px 8px 4px', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                                        {cat}
                                    </span>
                                    <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-subtle)' }} />
                                </div>
                                {tools.map(tool => (
                                    <ToolRow
                                        key={tool.id}
                                        tool={tool}
                                        selected={isSelected(tool.id)}
                                        active={activeTab === tool.id}
                                        modified={getNonDefaults(tool.id) > 0}
                                        onCheck={() => onCheck(tool.id)}
                                        onOpen={() => onOpen(tool.id)}
                                    />
                                ))}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer — select controls */}
                <div style={{
                    padding: '7px 14px', borderTop: '1px solid var(--border-subtle)',
                    display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
                }}>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Select
                    </span>
                    {[
                        { label: 'All',  action: () => onSelectAll(activeTools) },
                        { label: 'None', action: onClearAll },
                    ].map(b => (
                        <button
                            key={b.label}
                            type="button"
                            onClick={b.action}
                            style={{
                                fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                                color: 'var(--accent-primary)',
                                background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                                transition: 'opacity .1s',
                            }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.65')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                        >
                            {b.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Right — config panel */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', backgroundColor: 'var(--bg-primary)' }}>
                <ConfigPanel
                    tool={showConfig ? activeToolDef : null}
                    options={activeOpts}
                    nonDefaults={activeTab ? getNonDefaults(activeTab) : 0}
                    onFieldChange={(k, v) => activeTab && onFieldChange(activeTab, k, v)}
                />
            </div>
        </div>
    );
}

// ─── Hook: tools state management (logic unchanged) ───────────────────────────
export function useToolsState(initialTools: string[] = [], activeTools: ToolDefinition[] = []) {
    const [selectedTools, setSelectedTools] = React.useState<string[]>(initialTools);
    const [options, setOptions] = React.useState<Record<string, Record<string, any>>>({});
    const [activeTab, setActiveTab] = React.useState<string | null>(initialTools[0] ?? null);

    const getNonDefaults = useCallback((id: string) => {
        const tool = getTool(id, activeTools);
        const opts = options[id] ?? {};
        if (!tool) return 0;
        return tool.fields.filter(f => opts[f.key] !== undefined && opts[f.key] !== f.default).length;
    }, [options, activeTools]);

    const onCheck = useCallback((id: string) => {
        setSelectedTools(prev => {
            if (prev.includes(id)) {
                const next = prev.filter(t => t !== id);
                setOptions(o => { const c = { ...o }; delete c[id]; return c; });
                setActiveTab(at => at === id ? (next[next.length - 1] ?? null) : at);
                return next;
            }
            setActiveTab(id);
            return [...prev, id];
        });
    }, []);

    const onOpen = useCallback((id: string) => {
        if (!selectedTools.includes(id)) setSelectedTools(p => [...p, id]);
        setActiveTab(id);
    }, [selectedTools]);

    const onFieldChange = useCallback((toolId: string, key: string, val: any) => {
        setOptions(prev => ({
            ...prev,
            [toolId]: { ...(prev[toolId] ?? getToolDefaults(toolId, activeTools)), [key]: val },
        }));
    }, [activeTools]);

    const onSelectAll = useCallback((activeTools: ToolDefinition[]) => {
        const ids = activeTools.map(t => t.id);
        setSelectedTools(ids);
        setActiveTab(ids[0] ?? null);
    }, []);

    const onClearAll = useCallback(() => {
        setSelectedTools([]);
        setOptions({});
        setActiveTab(null);
    }, []);

    const getFilteredOptions = useCallback(() => {
        const filtered: Record<string, any> = {};
        for (const id of selectedTools) {
            const o = options[id];
            if (o && Object.keys(o).length) filtered[id] = o;
        }
        return Object.keys(filtered).length ? filtered : undefined;
    }, [selectedTools, options]);

    return {
        state:    { selectedTools, options, activeTab },
        handlers: { onCheck, onOpen, onFieldChange, onSelectAll, onClearAll, getNonDefaults },
        getFilteredOptions,
    };
}
