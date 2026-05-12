'use client';
// src/components/new-scan/components/ToolsStep.tsx
// 50/50 panel: left = tool selection, right = config or scan summary

import React, { useState, useMemo } from 'react';
import { Search, X, Check } from 'lucide-react';
import { getTool, getToolDefaults, type ToolDefinition, type ToolOptionField } from '@/lib/config/tools';
import { FieldView } from '../shared';
import type { ScanMode } from './ModeSwitcher';

// ─── Category helpers ─────────────────────────────────────────────────────────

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

// ─── Left panel: tool card ────────────────────────────────────────────────────

function ToolCard({ tool, selected, active, onCheckToggle, onFocus }: {
    tool:          ToolDefinition;
    selected:      boolean;
    active:        boolean;
    onCheckToggle: () => void;
    onFocus:       () => void;
}) {
    const [hovered, setHovered] = React.useState(false);

    return (
        <div
            onClick={onFocus}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                padding: '10px 10px',
                borderRadius: 'var(--radius-md)',
                border: active
                    ? '2px solid var(--accent-primary)'
                    : selected
                    ? '1px solid var(--accent-border)'
                    : hovered
                    ? '1px solid var(--border-strong)'
                    : '1px solid var(--border-default)',
                backgroundColor: active
                    ? 'var(--accent-subtle)'
                    : selected
                    ? 'var(--accent-subtle)'
                    : hovered
                    ? 'var(--bg-elevated)'
                    : 'var(--bg-card)',
                cursor: 'pointer',
                transition: 'border-color .12s, background-color .12s',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                userSelect: 'none',
            }}
        >
            {/* Checkbox — stops propagation, only toggles selection */}
            <div
                onClick={e => { e.stopPropagation(); onCheckToggle(); }}
                style={{
                    width: 14, height: 14, borderRadius: 'var(--radius-xs)', flexShrink: 0, marginTop: 1,
                    border: `1.5px solid ${selected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                    backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all .12s', cursor: 'pointer',
                }}
            >
                {selected && <Check size={8} color="var(--text-inverse)" strokeWidth={2.5} />}
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, margin: '0 0 2px 0',
                    color: (active || selected) ? 'var(--accent-primary)' : 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    transition: 'color .12s',
                }}>
                    {tool.label}
                </p>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, margin: 0, lineHeight: 1.4,
                    color: 'var(--text-muted)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {tool.desc}
                </p>
            </div>

            {/* Options dot */}
            {tool.fields.length > 0 && (
                <div style={{
                    width: 4, height: 4, borderRadius: '50%', flexShrink: 0, marginTop: 5,
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--text-muted)', opacity: 0.5,
                }} />
            )}
        </div>
    );
}

// ─── Right panel: config ──────────────────────────────────────────────────────

function ConfigPanel({ toolId, options, nonDefaults, onFieldChange, onResetDefaults, activeTools }: {
    toolId:          string;
    options:         Record<string, any>;
    nonDefaults:     number;
    onFieldChange:   (key: string, val: any) => void;
    onResetDefaults: () => void;
    activeTools:     ToolDefinition[];
}) {
    const tool = getTool(toolId, activeTools);
    if (!tool) return null;

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Tool name + badges */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 3px 0' }}>
                            {tool.label}
                        </p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                            {tool.desc}
                        </p>
                    </div>
                    {nonDefaults > 0 && (
                        <span style={{
                            fontFamily: 'var(--font-sans)', fontSize: 11, padding: '2px 8px', flexShrink: 0,
                            borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)',
                            color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
                        }}>
                            {nonDefaults} modified
                        </span>
                    )}
                </div>
            </div>

            {/* Fields */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {tool.fields.length > 0 ? (
                    <>
                        {tool.fields.map((field: ToolOptionField) => (
                            <FieldView
                                key={field.key}
                                field={field}
                                value={options[field.key] !== undefined ? options[field.key] : field.default}
                                onChange={onFieldChange}
                            />
                        ))}
                        {nonDefaults > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                                <button
                                    type="button"
                                    onClick={onResetDefaults}
                                    style={{
                                        background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                                        fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
                                        transition: 'color .1s',
                                    }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
                                >
                                    Reset to defaults
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <div style={{
                        display: 'flex', gap: 12, padding: '14px 16px',
                        borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)',
                        backgroundColor: 'var(--accent-subtle)', marginTop: 4,
                    }}>
                        <div style={{
                            width: 26, height: 26, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            backgroundColor: 'var(--accent-primary)',
                        }}>
                            <Check size={12} color="var(--text-inverse)" strokeWidth={2.5} />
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

// ─── Right panel: scan summary ────────────────────────────────────────────────

function ScanSummary({ mode, target, targets, selectedTools, activeTools, saveAsTargets, setSaveAsTargets, targetTag, setTargetTag, submitError }: {
    mode:              ScanMode;
    target:            string;
    targets:           string;
    selectedTools:     string[];
    activeTools:       ToolDefinition[];
    saveAsTargets?:    boolean;
    setSaveAsTargets?: (v: boolean) => void;
    targetTag?:        string;
    setTargetTag?:     (v: string) => void;
    submitError?:      string | null;
}) {
    const targetCount = targets.split('\n').filter(t => t.trim()).length;
    const targetVal   = mode === 'bulk'
        ? (targetCount > 0 ? `${targetCount} target${targetCount !== 1 ? 's' : ''}` : '—')
        : (target || '—');
    const targetFilled = mode === 'bulk' ? targetCount > 0 : !!target;

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px' }}>

            {/* Target */}
            <div style={{ marginBottom: 14 }}>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 4 }}>
                    {mode === 'bulk' ? 'Targets' : 'Target'}
                </p>
                <p style={{
                    fontFamily: mode === 'bulk' ? 'var(--font-sans)' : 'var(--font-mono)',
                    fontSize: 13, fontWeight: 500,
                    color: targetFilled ? 'var(--text-primary)' : 'var(--text-muted)',
                }}>
                    {targetVal}
                </p>
            </div>

            {/* Tools count */}
            <div style={{ marginBottom: 14 }}>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 4 }}>
                    Tools selected
                </p>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
                    color: selectedTools.length > 0 ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}>
                    {selectedTools.length > 0 ? `${selectedTools.length} tool${selectedTools.length !== 1 ? 's' : ''}` : 'None selected'}
                </p>
            </div>

            {/* Tool roster */}
            {selectedTools.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 16 }}>
                    {selectedTools.map(id => {
                        const t = getTool(id, activeTools);
                        return t ? (
                            <span key={id} style={{
                                fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 8px',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-default)',
                                backgroundColor: 'var(--bg-elevated)',
                                color: 'var(--text-secondary)',
                            }}>
                                {t.label}
                            </span>
                        ) : null;
                    })}
                </div>
            )}

            {/* Save as targets — bulk only */}
            {mode === 'bulk' && targetCount > 0 && setSaveAsTargets && (
                <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 14 }}>
                    <div
                        onClick={() => setSaveAsTargets(!saveAsTargets)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                            border: `1px solid ${saveAsTargets ? 'var(--accent-border)' : 'var(--border-default)'}`,
                            backgroundColor: saveAsTargets ? 'var(--accent-subtle)' : 'transparent',
                            cursor: 'pointer', transition: 'all .15s', userSelect: 'none',
                            marginBottom: saveAsTargets ? 8 : 0,
                        }}
                    >
                        <div style={{
                            width: 14, height: 14, borderRadius: 'var(--radius-xs)', flexShrink: 0,
                            border: `1.5px solid ${saveAsTargets ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                            backgroundColor: saveAsTargets ? 'var(--accent-primary)' : 'transparent',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .15s',
                        }}>
                            {saveAsTargets && <Check size={8} color="var(--text-inverse)" strokeWidth={2.5} />}
                        </div>
                        <div style={{ flex: 1 }}>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, marginBottom: 1, color: saveAsTargets ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                                Save {targetCount} host{targetCount !== 1 ? 's' : ''} as targets
                            </p>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>
                                Track findings over time
                            </p>
                        </div>
                    </div>

                    {saveAsTargets && setTargetTag && (
                        <input
                            type="text"
                            value={targetTag ?? ''}
                            onChange={e => setTargetTag(e.target.value)}
                            placeholder="Tag (optional)"
                            onClick={e => e.stopPropagation()}
                            style={{
                                width: '100%', padding: '7px 10px', boxSizing: 'border-box',
                                fontFamily: 'var(--font-sans)', fontSize: 12,
                                backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-sm)', outline: 'none',
                                color: 'var(--text-primary)',
                            }}
                            onFocus={e => (e.target.style.borderColor = 'var(--accent-primary)')}
                            onBlur={e => (e.target.style.borderColor = 'var(--border-default)')}
                        />
                    )}
                </div>
            )}

            {/* Error */}
            {submitError && (
                <div style={{
                    marginTop: 12, padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--sev-high-border)',
                    backgroundColor: 'var(--sev-high-bg)',
                }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--sev-high-text)', lineHeight: 1.6, margin: 0 }}>
                        {submitError}
                    </p>
                </div>
            )}
        </div>
    );
}

// ─── Main ToolsStep ───────────────────────────────────────────────────────────

export interface ToolsStepProps {
    selectedTools:     string[];
    onCheck:           (id: string) => void;
    onSelectAll:       (tools: ToolDefinition[]) => void;
    onClearAll:        () => void;
    activeTools:       ToolDefinition[];
    options:           Record<string, Record<string, any>>;
    onFieldChange:     (toolId: string, key: string, val: any) => void;
    getNonDefaults:    (id: string) => number;
    mode:              ScanMode;
    target:            string;
    targets:           string;
    saveAsTargets?:    boolean;
    setSaveAsTargets?: (v: boolean) => void;
    targetTag?:        string;
    setTargetTag?:     (v: string) => void;
    submitError?:      string | null;
}

export default function ToolsStep(props: ToolsStepProps) {
    const {
        selectedTools, onCheck, onSelectAll, onClearAll, activeTools,
        options, onFieldChange, getNonDefaults,
        mode, target, targets,
        saveAsTargets, setSaveAsTargets, targetTag, setTargetTag, submitError,
    } = props;

    const [search,        setSearch]       = useState('');
    const [activeToolId,  setActiveToolId] = useState<string | null>(null);

    const searchTrimmed = search.trim().toLowerCase();

    const filtered = useMemo(() => {
        if (!searchTrimmed) return null;
        return activeTools.filter(t =>
            t.label.toLowerCase().includes(searchTrimmed) ||
            t.desc.toLowerCase().includes(searchTrimmed)
        );
    }, [activeTools, searchTrimmed]);

    const grouped = useMemo(() => groupByCategory(activeTools), [activeTools]);

    const handleCheckToggle = (id: string) => {
        const wasSelected = selectedTools.includes(id);
        onCheck(id);
        if (!wasSelected) {
            setActiveToolId(id);
        } else if (activeToolId === id) {
            setActiveToolId(null);
        }
    };

    const handleFocus = (id: string) => {
        if (!selectedTools.includes(id)) {
            onCheck(id);
        }
        setActiveToolId(id);
    };

    const activeToolSelected = activeToolId !== null && selectedTools.includes(activeToolId);

    const handleReset = () => {
        if (!activeToolId) return;
        const tool = getTool(activeToolId, activeTools);
        if (!tool) return;
        const defaults = getToolDefaults(activeToolId, activeTools);
        tool.fields.forEach(f => onFieldChange(activeToolId!, f.key, defaults[f.key] ?? f.default));
    };

    const renderGrid = (tools: ToolDefinition[]) => (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
            {tools.map(tool => (
                <ToolCard
                    key={tool.id}
                    tool={tool}
                    selected={selectedTools.includes(tool.id)}
                    active={activeToolId === tool.id}
                    onCheckToggle={() => handleCheckToggle(tool.id)}
                    onFocus={() => handleFocus(tool.id)}
                />
            ))}
        </div>
    );

    return (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

            {/* ── Left: tool selection ── */}
            <div style={{
                width: '50%', display: 'flex', flexDirection: 'column',
                borderRight: '1px solid var(--border-default)', overflow: 'hidden',
            }}>
                {/* Search */}
                <div style={{
                    height: 40, flexShrink: 0,
                    display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px',
                    borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)',
                }}>
                    <Search size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search tools..."
                        style={{
                            flex: 1, border: 'none', outline: 'none', background: 'transparent',
                            fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)',
                        }}
                    />
                    {search && (
                        <button type="button" onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                            <X size={12} />
                        </button>
                    )}
                </div>

                {/* Tool list */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px' }}>
                    {filtered !== null ? (
                        filtered.length === 0 ? (
                            <div style={{ padding: '20px 0', textAlign: 'center' }}>
                                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)' }}>No match for &quot;{search}&quot;</p>
                            </div>
                        ) : renderGrid(filtered)
                    ) : (
                        grouped.map(({ cat, tools }) => (
                            <div key={cat} style={{ marginBottom: 14 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
                                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', flexShrink: 0 }}>
                                        {cat}
                                    </span>
                                    <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-subtle)' }} />
                                </div>
                                {renderGrid(tools)}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    height: 40, flexShrink: 0,
                    display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px',
                    borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)',
                }}>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>Select</span>
                    {(['All', 'None'] as const).map(label => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => label === 'All' ? onSelectAll(activeTools) : onClearAll()}
                            style={{
                                background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                                fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                                color: 'var(--accent-primary)', transition: 'opacity .1s',
                            }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.65')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                        >
                            {label}
                        </button>
                    ))}
                    {selectedTools.length > 0 && (
                        <span style={{
                            marginLeft: 'auto',
                            fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
                            padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
                        }}>
                            {selectedTools.length}
                        </span>
                    )}
                </div>
            </div>

            {/* ── Right: config or summary ── */}
            <div style={{
                width: '50%', display: 'flex', flexDirection: 'column',
                overflow: 'hidden', backgroundColor: 'var(--bg-primary)',
            }}>
                {/* Right header */}
                <div style={{
                    height: 40, flexShrink: 0,
                    display: 'flex', alignItems: 'center', padding: '0 16px',
                    borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)',
                }}>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {activeToolSelected && getTool(activeToolId!, activeTools)
                            ? `Configure: ${getTool(activeToolId!, activeTools)!.label}`
                            : 'Scan Summary'}
                    </span>
                    {activeToolSelected && (
                        <button
                            type="button"
                            onClick={() => setActiveToolId(null)}
                            style={{
                                marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                                fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', transition: 'color .1s',
                            }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
                        >
                            ← Summary
                        </button>
                    )}
                </div>

                {activeToolSelected ? (
                    <ConfigPanel
                        toolId={activeToolId!}
                        options={options[activeToolId!] ?? {}}
                        nonDefaults={getNonDefaults(activeToolId!)}
                        onFieldChange={(k, v) => onFieldChange(activeToolId!, k, v)}
                        onResetDefaults={handleReset}
                        activeTools={activeTools}
                    />
                ) : (
                    <ScanSummary
                        mode={mode}
                        target={target}
                        targets={targets}
                        selectedTools={selectedTools}
                        activeTools={activeTools}
                        saveAsTargets={saveAsTargets}
                        setSaveAsTargets={setSaveAsTargets}
                        targetTag={targetTag}
                        setTargetTag={setTargetTag}
                        submitError={submitError}
                    />
                )}
            </div>
        </div>
    );
}
