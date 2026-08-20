'use client';
// src/features/scans/components/ScanForm.tsx
// Fixed: Bulk mode uses proper two-column layout (targets left, tools right)

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import {
    getTool,
    getToolDefaults,
    ToolDefinition,
    ToolOptionField,
    SelectField,
    ToggleField,
    NumberField,
} from '@/lib/config/tools';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useQuota, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { ToolPolicyBadge } from '@/features/entitlements/components/ToolPolicyBadge';
import { AlertTriangle } from 'lucide-react';
import type { EnrichedToolDefinition } from '@/types/entitlements.types';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

type ScanMode = 'single' | 'bulk';

function extractErrorMessage(err: unknown): string {
    if (!err) return 'An unknown error occurred';
    const e = err as any;
    if (e?.response?.data) {
        const d = e.response.data;
        if (Array.isArray(d?.detail))
            return d.detail.map((x: any) => {
                const f = Array.isArray(x.loc) ? x.loc.join(' → ') : '';
                return f ? `${f}: ${x.msg}` : x.msg;
            }).join('\n');
        if (typeof d?.detail === 'string') return d.detail;
        if (typeof d?.message === 'string') return d.message;
        if (typeof d === 'string') return d;
    }
    if (err instanceof Error) return err.message;
    return 'Failed to create scan';
}

// ── Field renderers ───────────────────────────────────────────────────────────

function SelectFieldView({ field, value, onChange }: { field: SelectField; value: string; onChange: (v: string) => void }) {
    return (
        <div>
            <p className="text-xs uppercase tracking-wider mb-3" style={{ color: 'var(--text-faint)', ...mono }}>{field.label}</p>
            <div className="flex flex-col gap-2">
                {field.choices.map(choice => {
                    const on = value === choice.value;
                    return (
                        <div key={choice.value} onClick={() => onChange(choice.value)}
                            className="flex items-start gap-3 p-3 rounded-sm cursor-pointer transition-all"
                            style={{ border: `1px solid ${on ? 'var(--accent-border)' : 'var(--border-default)'}`, backgroundColor: on ? 'var(--accent-dim)' : 'var(--bg-hover)' }}
                            onMouseEnter={e => { if (!on) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; }}
                            onMouseLeave={e => { if (!on) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                            <div className="flex-shrink-0 mt-0.5" style={{ width: 13, height: 13, borderRadius: '50%', border: `1.5px solid ${on ? 'var(--accent)' : 'var(--border-strong)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {on && <div style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--accent)' }} />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-semibold" style={{ color: on ? 'var(--accent)' : 'var(--text-secondary)', ...mono }}>{choice.label}</span>
                                    {choice.requiresNote && (
                                        <span className="text-xs px-1.5 py-0.5 rounded-sm" style={{ color: 'var(--warn)', backgroundColor: 'var(--warn-dim)', border: '1px solid rgba(255,170,0,.15)', ...mono, fontSize: 9 }}>{choice.requiresNote}</span>
                                    )}
                                    <span className="ml-auto text-xs px-1.5 py-0.5 rounded-sm flex-shrink-0"
                                        style={{ color: 'var(--text-faint)', backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-default)', ...mono, fontSize: 9 }}>{choice.time}</span>
                                </div>
                                <p className="text-xs mt-1" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>{choice.desc}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ToggleFieldView({ field, value, onChange }: { field: ToggleField; value: boolean; onChange: (v: boolean) => void }) {
    return (
        <div className="flex items-center justify-between gap-6 p-3 rounded-sm"
            style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
            <div>
                <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)', ...mono }}>{field.label}</p>
                <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>{field.desc}</p>
            </div>
            <button type="button" onClick={() => onChange(!value)} className="flex-shrink-0"
                style={{ position: 'relative', width: 38, height: 20, borderRadius: 10, background: value ? 'var(--accent-dim)' : 'var(--bg-base)', border: `1px solid ${value ? 'var(--accent-border)' : 'var(--border-strong)'}`, cursor: 'pointer', transition: 'all .2s' }}>
                <span style={{ position: 'absolute', top: 2, left: value ? 'calc(100% - 17px)' : 2, width: 14, height: 14, borderRadius: '50%', background: value ? 'var(--accent)' : 'var(--border-strong)', transition: 'all .2s' }} />
            </button>
        </div>
    );
}

function NumberFieldView({ field, value, onChange }: { field: NumberField; value: number; onChange: (v: number) => void }) {
    return (
        <div className="p-3 rounded-sm" style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
            <div className="flex items-baseline justify-between mb-1">
                <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)', ...mono }}>{field.label}</p>
                <span className="text-base font-bold" style={{ color: 'var(--accent)', ...mono }}>{value}</span>
            </div>
            <p className="text-xs mb-3" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>{field.desc}</p>
            <input type="range" min={field.min} max={field.max} value={value}
                onChange={e => onChange(parseInt(e.target.value, 10))}
                style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }} />
            <div className="flex justify-between mt-1 text-xs" style={{ color: 'var(--text-faint)', ...mono, fontSize: 9 }}>
                <span>{field.min}</span><span>{field.max}</span>
            </div>
        </div>
    );
}

function FieldView({ field, value, onChange }: { field: ToolOptionField; value: any; onChange: (k: string, v: any) => void }) {
    if (field.type === 'select') return <SelectFieldView field={field} value={value} onChange={v => onChange(field.key, v)} />;
    if (field.type === 'toggle') return <ToggleFieldView field={field} value={value} onChange={v => onChange(field.key, v)} />;
    if (field.type === 'number') return <NumberFieldView field={field} value={value} onChange={v => onChange(field.key, v)} />;
    return null;
}

// ── Tool row ──────────────────────────────────────────────────────────────────

function ToolRow({ tool, selected, active, modified, onCheck, onOpen }: {
    tool: EnrichedToolDefinition | ToolDefinition; selected: boolean; active: boolean; modified: boolean;
    onCheck: () => void; onOpen: () => void;
}) {
    const [hov, setHov] = useState(false);
    const enriched = 'allowed' in tool ? (tool as EnrichedToolDefinition) : null;
    const isAllowed = enriched ? enriched.allowed : true;
    const presentationState = enriched?.presentationState ?? 'AVAILABLE';

    return (
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-sm transition-all ${isAllowed ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}
            onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
            style={{
                border: `1px solid ${active ? 'var(--border-default)' : 'transparent'}`,
                backgroundColor: active ? 'var(--bg-card)' : hov ? 'var(--bg-hover)' : 'transparent',
                position: 'relative'
            }}>
            {active && <div style={{ position: 'absolute', left: 0, top: 6, bottom: 6, width: 2, borderRadius: 1, backgroundColor: tool.color }} />}
            <div
                onClick={e => {
                    e.stopPropagation();
                    if (isAllowed) onCheck();
                }}
                className={`flex-shrink-0 ${isAllowed ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                style={{
                    width: 14,
                    height: 14,
                    borderRadius: 2,
                    border: `1.5px solid ${selected ? tool.color : isAllowed ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                    backgroundColor: selected ? tool.color : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all .12s'
                }}>
                {selected && <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1 4l2 2 4-4" stroke="var(--bg-base)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </div>
            <div className="flex-1 min-w-0" onClick={onOpen}>
                <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold truncate" style={{ color: selected ? tool.color : hov ? 'var(--text-secondary)' : 'var(--text-muted)', ...mono }}>
                        {tool.label}
                    </p>
                    {presentationState !== 'AVAILABLE' && (
                        <ToolPolicyBadge state={presentationState} showIcon={false} className="text-[9px] px-1 py-0" />
                    )}
                </div>
                <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-faint)', ...mono, fontSize: 10 }} title={enriched?.stateDescription ?? tool.desc}>
                    {enriched && !isAllowed ? enriched.stateDescription : tool.desc}
                </p>
            </div>
            {modified && <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--accent)' }} title="Customised" />}
            {selected && <span className="flex-shrink-0 text-xs" style={{ color: active ? 'var(--accent)' : 'var(--text-faint)', ...mono }}>›</span>}
        </div>
    );
}

// ── Config panel ──────────────────────────────────────────────────────────────

function ConfigPanel({ tool, options, nonDefaultCount, onFieldChange }: {
    tool: ToolDefinition | null; options: Record<string, any>; nonDefaultCount: number;
    onFieldChange: (k: string, v: any) => void;
}) {
    if (!tool) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center gap-3" style={{ color: 'var(--text-faint)' }}>
                <div className="w-10 h-10 rounded-sm flex items-center justify-center"
                    style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 2l1.5 3h3l-2.5 2 1 3L8 8.5 5 10l1-3L3.5 5h3z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                </div>
                <div className="text-center">
                    <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)', ...mono }}>No tool selected</p>
                    <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono }}>Select a tool to configure it</p>
                </div>
            </div>
        );
    }
    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
                <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: tool.color, boxShadow: `0 0 6px ${tool.color}66` }} />
                    <h2 className="text-sm font-bold" style={{ color: tool.color, ...mono }}>{tool.label}</h2>
                    {nonDefaultCount > 0 && (
                        <span className="text-xs px-1.5 py-0.5 rounded-sm ml-auto" style={{ color: 'var(--accent)', backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)', ...mono }}>
                            ✦ {nonDefaultCount} modified
                        </span>
                    )}
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)', ...mono }}>{tool.desc}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {tool.fields.length > 0 ? (
                    tool.fields.map(field => (
                        <FieldView key={field.key} field={field}
                            value={options[field.key] !== undefined ? options[field.key] : field.default}
                            onChange={onFieldChange} />
                    ))
                ) : (
                    <div className="flex items-start gap-3 p-3 rounded-sm" style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
                        <div className="w-7 h-7 rounded-sm flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)', color: 'var(--accent)' }}>
                            <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </div>
                        <div>
                            <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--text-secondary)', ...mono }}>Runs with optimal defaults</p>
                            <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.5 }}>No configuration needed.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Shared Tools Panel (used in both modes) ───────────────────────────────────

function ToolsPanel({ tools, selected, activeTab, options, onCheck, onOpen, onSelectAll, onClearAll, getNonDefaults, onFieldChange }: {
    tools: (ToolDefinition | EnrichedToolDefinition)[];
    selected: string[];
    activeTab: string | null;
    options: Record<string, Record<string, any>>;
    onCheck: (id: string) => void;
    onOpen: (id: string) => void;
    onSelectAll: () => void;
    onClearAll: () => void;
    getNonDefaults: (id: string) => number;
    onFieldChange: (toolId: string, k: string, v: any) => void;
}) {
    const isSelected = (id: string) => selected.includes(id);
    const activeToolDef = activeTab ? (tools.find(t => t.id === activeTab) ?? null) : null;
    const activeOpts = activeTab ? (options[activeTab] ?? {}) : {};
    const showConfig = activeToolDef && isSelected(activeToolDef.id);

    return (
        <div className="flex h-full overflow-hidden" style={{ border: '1px solid var(--border-default)', borderRadius: '2px' }}>
            {/* Tool list */}
            <div className="flex flex-col flex-shrink-0" style={{ width: 200, borderRight: '1px solid var(--border-default)', backgroundColor: 'var(--bg-base)' }}>
                <div className="flex items-center justify-between px-3 py-2.5 flex-shrink-0"
                    style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
                    <div className="flex items-center gap-1.5">
                        <span className="text-xs" style={{ color: 'var(--accent)' }}>$</span>
                        <span className="text-xs tracking-wider uppercase" style={{ color: 'var(--text-muted)', ...mono }}>Tools</span>
                    </div>
                    <span className="text-xs px-1.5 py-0.5 rounded-sm font-bold"
                        style={{ color: selected.length > 0 ? 'var(--accent)' : 'var(--text-ghost)', backgroundColor: selected.length > 0 ? 'var(--accent-dim)' : 'transparent', border: `1px solid ${selected.length > 0 ? 'var(--accent-border)' : 'var(--border-default)'}`, ...mono }}>
                        {selected.length}
                    </span>
                </div>
                <div className="flex-1 overflow-y-auto p-1.5">
                    {tools.map(tool => (
                        <ToolRow key={tool.id} tool={tool} selected={isSelected(tool.id)} active={activeTab === tool.id}
                            modified={getNonDefaults(tool.id) > 0} onCheck={() => onCheck(tool.id)} onOpen={() => onOpen(tool.id)} />
                    ))}
                </div>
                <div className="flex items-center gap-2 px-3 py-2 flex-shrink-0" style={{ borderTop: '1px solid var(--border-default)' }}>
                    <button type="button" onClick={onSelectAll} className="text-xs transition-colors" style={{ color: 'var(--text-faint)', ...mono }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent)')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-faint)')}>All</button>
                    <span style={{ color: 'var(--text-ghost)', fontSize: 10 }}>·</span>
                    <button type="button" onClick={onClearAll} className="text-xs transition-colors" style={{ color: 'var(--text-faint)', ...mono }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--danger)')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-faint)')}>Clear</button>
                </div>
            </div>
            {/* Config panel */}
            <div className="flex flex-col flex-1 overflow-hidden" style={{ backgroundColor: 'var(--bg-card)' }}>
                <ConfigPanel
                    tool={showConfig ? activeToolDef : null}
                    options={activeOpts}
                    nonDefaultCount={activeTab ? getNonDefaults(activeTab) : 0}
                    onFieldChange={(k, v) => activeTab && onFieldChange(activeTab, k, v)}
                />
            </div>
        </div>
    );
}

// ── Main ScanForm ─────────────────────────────────────────────────────────────

export default function ScanForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { tools: activeTools, allowedToolIds } = useActiveTools();
    const { quota: scanQuota } = useQuota('scans_per_month');
    const { quota: dailyQuota } = useQuota('scans_per_day');
    const { data: policy } = useOrganizationPolicy();

    const isDailyExceeded = Boolean(
        dailyQuota &&
        !dailyQuota.unlimited &&
        dailyQuota.remaining !== null &&
        dailyQuota.remaining <= 0
    );
    const isMonthlyExceeded = Boolean(
        scanQuota &&
        !scanQuota.unlimited &&
        scanQuota.remaining !== null &&
        scanQuota.remaining <= 0
    );
    const isScanExceeded = isDailyExceeded || isMonthlyExceeded;
    const planName = policy?.plan?.name ?? (policy?.plan?.tier ? policy.plan.tier.toUpperCase() : 'Starter');

    const [mode, setMode]               = useState<ScanMode>('single');
    const [target, setTarget]           = useState('');
    const [bulkTargets, setBulkTargets] = useState<string[]>([]);
    const [bulkText, setBulkText]       = useState('');
    const [bulkInputMode, setBulkInputMode] = useState<'paste' | 'file'>('paste');
    const fileRef = useRef<HTMLInputElement>(null);
    const [dragOver, setDragOver]       = useState(false);

    const [selected, setSelected]   = useState<string[]>([]);
    const [options, setOptions]     = useState<Record<string, Record<string, any>>>({});
    const [activeTab, setActiveTab] = useState<string | null>(null);
    const [loading, setLoading]     = useState(false);
    const [error, setError]         = useState<string | null>(null);
    const [isRescan, setIsRescan]   = useState(false);

    // Pre-populate from ?target=&tools= (re-scan)
    useEffect(() => {
        const t = searchParams.get('target');
        const tparam = searchParams.get('tools');
        const m      = searchParams.get('mode');
        if (m === 'bulk') setMode('bulk');
        if (!t && !tparam && m !== 'bulk') return;
        if (t) setTarget(t);
        if (tparam) {
            const ids = tparam.split(',').map(s => s.trim()).filter(Boolean);
            if (ids.length > 0) { setSelected(ids); setActiveTab(ids[0]); }
        }
        if (t || tparam) setIsRescan(true);
    }, []);

    const parseLines = (text: string) =>
        [...new Set(text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')))];

    const handleFileUpload = (file: File) => {
        if (!file.name.endsWith('.txt')) return;
        const reader = new FileReader();
        reader.onload = e => {
            const text = e.target?.result as string;
            setBulkText(text);
            setBulkTargets(parseLines(text));
        };
        reader.readAsText(file);
    };

    const handleBulkTextChange = (val: string) => {
        setBulkText(val);
        setBulkTargets(parseLines(val));
    };

    const canLaunchSingle = !loading && !isScanExceeded && !!target.trim() && selected.length > 0;
    const canLaunchBulk   = !loading && !isScanExceeded && bulkTargets.length > 0 && selected.length > 0;
    const canLaunch = mode === 'single' ? canLaunchSingle : canLaunchBulk;

    const getNonDefaults = useCallback((id: string) => {
        const tool = getTool(id);
        const opts = options[id] ?? {};
        if (!tool) return 0;
        return tool.fields.filter(f => opts[f.key] !== undefined && opts[f.key] !== f.default).length;
    }, [options]);

    const handleCheck = useCallback((id: string) => {
        const toolDef = activeTools.find(t => t.id === id);
        if (toolDef && !toolDef.allowed) {
            setError(`${toolDef.label} is not available on your plan: ${toolDef.stateDescription}`);
            return;
        }
        setSelected(prev => {
            if (prev.includes(id)) {
                const next = prev.filter(t => t !== id);
                setOptions(o => { const c = { ...o }; delete c[id]; return c; });
                setActiveTab(at => at === id ? (next[next.length - 1] ?? null) : at);
                return next;
            }
            setActiveTab(id);
            return [...prev, id];
        });
    }, [activeTools]);

    const handleOpen = useCallback((id: string) => {
        if (!selected.includes(id)) setSelected(p => [...p, id]);
        setActiveTab(id);
    }, [selected]);

    const handleFieldChange = useCallback((toolId: string, key: string, val: any) => {
        setOptions(prev => ({
            ...prev,
            [toolId]: { ...(prev[toolId] ?? getToolDefaults(toolId)), [key]: val },
        }));
    }, []);

    const buildOptions = () => {
        const filtered: Record<string, any> = {};
        for (const id of selected) {
            const o = options[id];
            if (o && Object.keys(o).length) filtered[id] = o;
        }
        return Object.keys(filtered).length ? filtered : undefined;
    };

    const handleSubmitSingle = async () => {
        setError(null);
        if (isScanExceeded) {
            setError(
                isDailyExceeded
                    ? `Personal daily scan quota exceeded (${dailyQuota?.used}/${dailyQuota?.limit}). Resets daily at 00:00 UTC.`
                    : `Monthly scan quota exceeded (${scanQuota?.used}/${scanQuota?.limit}). Please upgrade your plan.`
            );
            return;
        }
        if (!target.trim()) { setError('Enter a target domain or IP address.'); return; }
        if (!selected.length) { setError('Select at least one tool.'); return; }
        setLoading(true);
        try {
            const res = await ptkClient.post('/api/v2/scans', {
                target: target.trim(), tools: selected,
                ...(buildOptions() ? { options: buildOptions() } : {}),
            });
            const data = res.data?.data ?? res.data;
            const sid = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
            router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
        } catch (e) { setError(extractErrorMessage(e)); }
        finally { setLoading(false); }
    };

    const handleSubmitBulk = async () => {
        setError(null);
        if (isScanExceeded) {
            setError(
                isDailyExceeded
                    ? `Personal daily scan quota exceeded (${dailyQuota?.used}/${dailyQuota?.limit}). Resets daily at 00:00 UTC.`
                    : `Monthly scan quota exceeded (${scanQuota?.used}/${scanQuota?.limit}). Please upgrade your plan.`
            );
            return;
        }
        if (!bulkTargets.length) { setError('Add at least one target.'); return; }
        if (!selected.length) { setError('Select at least one tool.'); return; }
        setLoading(true);
        try {
            const res = await bulkScansAPI.create({
                targets: bulkTargets,
                tools: selected,
                ...(buildOptions() ? { options: buildOptions() } : {}),
            });
            const id = res.bulk_scan_id ?? res.id;
            router.push(id ? `/dashboard/scans/bulk/${id}` : '/dashboard/scans');
        } catch (e) { setError(extractErrorMessage(e)); }
        finally { setLoading(false); }
    };

    const handleSubmit = () => mode === 'single' ? handleSubmitSingle() : handleSubmitBulk();

    return (
        <div className="flex flex-col h-full" style={{ ...mono, overflow: 'hidden' }}>

            {/* ── Header ── */}
            <div className="px-6 py-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}>
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs" style={{ color: 'var(--accent)' }}>$</span>
                            <span className="text-xs tracking-wider" style={{ color: 'var(--text-faint)' }}>
                                {isRescan ? 'scan --rescan' : mode === 'bulk' ? 'scan --bulk' : 'scan --new'}
                            </span>
                            {isRescan && (
                                <span className="text-xs px-2 py-0.5 rounded-sm font-bold ml-2"
                                    style={{ color: 'var(--warn)', backgroundColor: 'var(--warn-dim)', border: '1px solid rgba(255,170,0,0.3)' }}>
                                    ↻ Pre-filled from previous scan
                                </span>
                            )}
                        </div>
                        <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                            {isRescan ? 'Re-scan' : mode === 'bulk' ? 'Bulk Scan' : 'New Scan'}
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Mode toggle */}
                        <div className="flex items-center gap-1 p-1 rounded-sm"
                            style={{ backgroundColor: 'var(--bg-hover)', border: '1px solid var(--border-default)' }}>
                            {(['single', 'bulk'] as ScanMode[]).map(m => (
                                <button key={m} type="button" onClick={() => { setMode(m); setError(null); setIsRescan(false); }}
                                    className="px-3 py-1.5 text-xs rounded-sm transition-all"
                                    style={{ color: mode === m ? 'var(--accent)' : 'var(--text-faint)', backgroundColor: mode === m ? 'var(--accent-dim)' : 'transparent', border: `1px solid ${mode === m ? 'var(--accent-border)' : 'transparent'}`, ...mono }}>
                                    {m === 'single' ? '⊙ Single' : '⊞ Bulk'}
                                </button>
                            ))}
                        </div>
                        <Link href="/dashboard/scans"
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm transition-colors"
                            style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-hover)', border: '1px solid var(--border-default)' }}>
                            <svg width="10" height="10" viewBox="0 0 11 11" fill="none"><path d="M7 2L4 5.5 7 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            Back
                        </Link>
                    </div>
                </div>
            </div>

            {/* Quota Exceeded Alert Banner */}
            {isScanExceeded && (
                <div
                    className="mx-6 mt-4 p-3.5 rounded-sm flex items-center justify-between gap-4 flex-shrink-0"
                    style={{
                        backgroundColor: 'rgba(239,68,68,0.08)',
                        border: '1px solid rgba(239,68,68,0.35)',
                    }}
                >
                    <div className="flex items-center gap-3">
                        <div
                            style={{
                                width: 30,
                                height: 30,
                                borderRadius: '50%',
                                backgroundColor: 'rgba(239,68,68,0.15)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                        >
                            <AlertTriangle size={15} color="#ef4444" />
                        </div>
                        <div>
                            <p className="text-xs font-bold" style={{ color: '#ef4444', margin: 0 }}>
                                {isDailyExceeded
                                    ? `Daily Scan Limit Reached (${dailyQuota?.used} / ${dailyQuota?.limit} scans used today)`
                                    : `Monthly Scan Limit Reached (${scanQuota?.used} / ${scanQuota?.limit} scans used)`}
                            </p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)', margin: 0 }}>
                                {isDailyExceeded
                                    ? `Your personal account on the ${planName} plan has reached the daily quota of ${dailyQuota?.limit} scans. Quotas reset daily at 00:00 UTC, or upgrade your plan.`
                                    : `Your workspace on the ${planName} plan has utilized 100% of allocated monthly scans. Upgrade your plan to increase scan capacity.`}
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/dashboard/settings?tab=plan"
                        className="px-3 py-1.5 text-xs font-semibold rounded-sm transition-opacity flex-shrink-0"
                        style={{
                            backgroundColor: 'rgba(239,68,68,0.2)',
                            color: '#fca5a5',
                            border: '1px solid rgba(239,68,68,0.4)',
                        }}
                    >
                        Upgrade Plan
                    </Link>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                SINGLE MODE — compact target bar on top, tools panel fills rest
            ══════════════════════════════════════════════════════════════════ */}
            {mode === 'single' && (
                <>
                    {/* Target input row */}
                    <div className="px-6 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-base)' }}>
                        <div className="flex items-center gap-3">
                            <div className="flex-1 flex items-center rounded-sm overflow-hidden"
                                style={{ border: `1px solid ${isRescan ? 'var(--accent-border)' : 'var(--border-strong)'}`, backgroundColor: 'var(--bg-hover)', maxWidth: 600 }}
                                onFocusCapture={e => (e.currentTarget.style.borderColor = 'var(--accent-border)')}
                                onBlurCapture={e => (e.currentTarget.style.borderColor = isRescan ? 'var(--accent-border)' : 'var(--border-strong)')}>
                                <span className="px-3 text-sm select-none" style={{ color: 'var(--accent)' }}>▸</span>
                                <input type="text" value={target} autoFocus disabled={loading}
                                    onChange={e => { setTarget(e.target.value); setError(null); }}
                                    onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                                    placeholder="· Enter a domain or IP address to scan (e.g. scanme.nmap.org)"
                                    className="flex-1 py-2.5 pr-3 text-xs bg-transparent outline-none"
                                    style={{ color: 'var(--text-primary)', ...mono }} />
                            </div>
                            <button type="button" onClick={handleSubmit} disabled={!canLaunch}
                                className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold tracking-wider uppercase rounded-sm transition-all flex-shrink-0"
                                style={{
                                    color: isScanExceeded ? '#ef4444' : 'var(--accent)',
                                    backgroundColor: isScanExceeded ? 'rgba(239,68,68,0.1)' : 'var(--accent-dim)',
                                    border: `1px solid ${isScanExceeded ? 'rgba(239,68,68,0.3)' : 'var(--accent-border)'}`,
                                    opacity: canLaunch ? 1 : 0.45,
                                    cursor: canLaunch ? 'pointer' : 'not-allowed',
                                }}>
                                {loading
                                    ? <><span className="w-3 h-3 rounded-full animate-spin" style={{ borderWidth: 1.5, borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor: 'var(--accent)', borderBottomColor: 'var(--accent)', borderLeftColor: 'var(--accent)' }} />Launching...</>
                                    : isScanExceeded
                                    ? <><AlertTriangle size={12} color="#ef4444" /> Quota Exceeded ({scanQuota?.used}/{scanQuota?.limit})</>
                                    : <><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="5 3 19 12 5 21 5 3" /></svg>{isRescan ? 'Re-launch' : 'Launch Scan'}</>}
                            </button>
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                            {!isRescan && (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs" style={{ color: 'var(--text-faint)' }}>Try:</span>
                                    {['scanme.nmap.org', 'example.com'].map(q => (
                                        <button key={q} type="button" onClick={() => { setTarget(q); setError(null); }}
                                            className="text-xs px-2 py-0.5 rounded-sm transition-colors"
                                            style={{ color: 'var(--text-muted)', border: '1px solid var(--border-default)', ...mono }}
                                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; }}
                                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {error && (
                                <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-sm"
                                    style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)', ...mono }}>
                                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" /><path d="M6 4v2.2M6 7.8h.01" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
                                    {error}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Tools panel fills remaining height */}
                    <div className="flex-1 overflow-hidden p-4">
                        <ToolsPanel
                            tools={activeTools}
                            selected={selected} activeTab={activeTab} options={options}
                            onCheck={handleCheck} onOpen={handleOpen}
                            onSelectAll={() => {
                                setSelected(allowedToolIds);
                                if (!activeTab && allowedToolIds.length > 0) setActiveTab(allowedToolIds[0]);
                            }}
                            onClearAll={() => { setSelected([]); setOptions({}); setActiveTab(null); }}
                            getNonDefaults={getNonDefaults} onFieldChange={handleFieldChange}
                        />
                    </div>
                </>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                BULK MODE — two-column layout: targets LEFT, tools RIGHT
                Both columns are equal height, fully scrollable independently
            ══════════════════════════════════════════════════════════════════ */}
            {mode === 'bulk' && (
                <div className="flex-1 flex overflow-hidden">

                    {/* LEFT COLUMN — Targets */}
                    <div className="flex flex-col flex-shrink-0 overflow-hidden"
                        style={{ width: '40%', maxWidth: 480, borderRight: '1px solid var(--border-default)', backgroundColor: 'var(--bg-base)' }}>

                        {/* Column header */}
                        <div className="flex items-center justify-between px-5 py-3 flex-shrink-0"
                            style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
                            <div className="flex items-center gap-2">
                                <span className="text-xs" style={{ color: 'var(--accent)' }}>$</span>
                                <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)', ...mono }}>Targets</span>
                            </div>
                            <div className="flex items-center gap-2">
                                {bulkTargets.length > 0 && (
                                    <span className="text-xs px-2 py-0.5 rounded-sm font-bold"
                                        style={{ color: 'var(--accent)', backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)', ...mono }}>
                                        {bulkTargets.length} targets
                                    </span>
                                )}
                                {/* Input mode toggle */}
                                <div className="flex items-center gap-0.5 p-0.5 rounded-sm"
                                    style={{ backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-default)' }}>
                                    {(['paste', 'file'] as const).map(m => (
                                        <button key={m} type="button" onClick={() => setBulkInputMode(m)}
                                            className="px-2 py-0.5 text-xs rounded-sm transition-all"
                                            style={{ ...mono, color: bulkInputMode === m ? 'var(--accent)' : 'var(--text-faint)', backgroundColor: bulkInputMode === m ? 'var(--accent-dim)' : 'transparent', fontSize: 10 }}>
                                            {m === 'paste' ? '⌨ Paste' : '↑ Upload'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Target input area — fills remaining height */}
                        <div className="flex-1 overflow-hidden flex flex-col p-4 gap-3">
                            {bulkInputMode === 'paste' ? (
                                <>
                                    <textarea
                                        value={bulkText}
                                        onChange={e => handleBulkTextChange(e.target.value)}
                                        placeholder={'# One target per line\napi.example.com\nadmin.example.com'}
                                        className="flex-1 w-full rounded-sm p-3 text-xs outline-none resize-none"
                                        style={{ backgroundColor: 'var(--bg-hover)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', ...mono, lineHeight: 1.9 }}
                                        onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-border)')}
                                        onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-strong)')}
                                    />
                                    <p className="text-xs flex-shrink-0" style={{ color: 'var(--text-faint)', ...mono }}>
                                        {bulkTargets.length > 0
                                            ? <span style={{ color: 'var(--accent)' }}>✓ {bulkTargets.length} valid target{bulkTargets.length !== 1 ? 's' : ''} · Lines starting with # ignored</span>
                                            : 'Lines starting with # are ignored · max 500 targets'}
                                    </p>
                                </>
                            ) : (
                                <div
                                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                                    onDragLeave={() => setDragOver(false)}
                                    onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFileUpload(f); }}
                                    onClick={() => fileRef.current?.click()}
                                    className="flex-1 flex flex-col items-center justify-center gap-3 rounded-sm cursor-pointer"
                                    style={{ border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border-strong)'}`, backgroundColor: dragOver ? 'var(--accent-dim)' : 'var(--bg-hover)' }}>
                                    <input ref={fileRef} type="file" accept=".txt" className="hidden"
                                        onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }} />
                                    <div className="w-12 h-12 rounded-sm flex items-center justify-center"
                                        style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)', color: 'var(--text-faint)' }}>
                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                            <path d="M10 13V4M7 7l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                            <path d="M4 14v1.5A1.5 1.5 0 005.5 17h9a1.5 1.5 0 001.5-1.5V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                        </svg>
                                    </div>
                                    <div className="text-center px-4">
                                        <p className="text-xs font-semibold mb-1" style={{ color: dragOver ? 'var(--accent)' : 'var(--text-secondary)', ...mono }}>
                                            {dragOver ? 'Drop to upload' : 'Drop .txt file or click to browse'}
                                        </p>
                                        <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono }}>One subdomain / IP per line · max 500</p>
                                    </div>
                                    {bulkTargets.length > 0 && (
                                        <span className="text-xs px-2 py-0.5 rounded-sm"
                                            style={{ color: 'var(--accent)', backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)', ...mono }}>
                                            ✓ {bulkTargets.length} targets loaded
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Launch button at bottom of left column */}
                        <div className="px-4 py-3 flex-shrink-0" style={{ borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
                            {error && (
                                <p className="text-xs mb-2 flex items-center gap-1.5" style={{ color: 'var(--danger)' }}>
                                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" /><path d="M6 4v2.2M6 7.8h.01" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
                                    {error}
                                </p>
                            )}
                            <button type="button" onClick={handleSubmit} disabled={!canLaunch}
                                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold tracking-wider uppercase rounded-sm transition-all"
                                style={{
                                    color: isScanExceeded ? '#ef4444' : 'var(--accent)',
                                    backgroundColor: isScanExceeded ? 'rgba(239,68,68,0.1)' : 'var(--accent-dim)',
                                    border: `1px solid ${isScanExceeded ? 'rgba(239,68,68,0.3)' : 'var(--accent-border)'}`,
                                    opacity: canLaunch ? 1 : 0.45,
                                    cursor: canLaunch ? 'pointer' : 'not-allowed',
                                }}>
                                {loading
                                    ? <><span className="w-3 h-3 rounded-full animate-spin" style={{ borderWidth: 1.5, borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor: 'var(--accent)', borderBottomColor: 'var(--accent)', borderLeftColor: 'var(--accent)' }} />Launching...</>
                                    : isScanExceeded
                                    ? <><AlertTriangle size={12} color="#ef4444" /> Quota Exceeded ({scanQuota?.used}/{scanQuota?.limit})</>
                                    : <><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                                    Launch {bulkTargets.length > 0 ? `${bulkTargets.length} ` : ''}Bulk Scan{bulkTargets.length !== 1 ? 's' : ''}</>}
                            </button>
                        </div>
                    </div>

                    {/* RIGHT COLUMN — Tools picker + config */}
                    <div className="flex-1 overflow-hidden p-4">
                        <ToolsPanel
                            tools={activeTools}
                            selected={selected} activeTab={activeTab} options={options}
                            onCheck={handleCheck} onOpen={handleOpen}
                            onSelectAll={() => {
                                setSelected(allowedToolIds);
                                if (!activeTab && allowedToolIds.length > 0) setActiveTab(allowedToolIds[0]);
                            }}
                            onClearAll={() => { setSelected([]); setOptions({}); setActiveTab(null); }}
                            getNonDefaults={getNonDefaults} onFieldChange={handleFieldChange}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}