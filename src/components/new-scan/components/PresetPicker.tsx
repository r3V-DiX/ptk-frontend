'use client';
// src/components/new-scan/components/PresetPicker.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ptkClient } from '@/lib/api/client';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { AlertTriangle, Zap, CheckCircle } from 'lucide-react';

// ── Preset definitions (mirrors backend scan_presets.py) ──────────────────────

export interface Preset {
    id:                string;
    label:             string;
    icon:              string;
    description:       string;
    tools:             string[];
    estimated_minutes: number | null;
    tool_category:     'fast' | 'medium' | 'slow' | null;
    best_for:          string;
    max_targets:       number | null;
}

export const PRESETS: Preset[] = [
    {
        id: 'quick', label: 'Quick Check', icon: '⚡',
        description: 'Is it alive? Basic misconfigs and security headers.',
        tools: ['httpx', 'headers', 'cors', 'dmarc'],
        estimated_minutes: 2, tool_category: 'fast', best_for: 'Daily monitoring, first look at a new target', max_targets: 500,
    },
    {
        id: 'recon', label: 'Recon', icon: '🔍',
        description: 'Discover subdomains, DNS records, and attack surface.',
        tools: ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
        estimated_minutes: 8, tool_category: 'medium', best_for: 'New targets, understanding scope before deeper scans', max_targets: 100,
    },
    {
        id: 'vuln', label: 'Vulnerability Scan', icon: '⚑',
        description: 'CVEs, exposed panels, misconfigs, and known vulnerabilities.',
        tools: ['nuclei', 'nikto', 'wpscan', 'waf'],
        estimated_minutes: 20, tool_category: 'slow', best_for: 'Finding exploitable vulnerabilities on web targets', max_targets: 20,
    },
    {
        id: 'deep', label: 'Deep Assessment', icon: '◎',
        description: 'Full professional assessment — ports, services, vulns, headers.',
        tools: ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf'],
        estimated_minutes: 45, tool_category: 'slow', best_for: 'Client engagements, full security assessment', max_targets: 10,
    },
    {
        id: 'container', label: 'Container Scan', icon: '◫',
        description: 'CVE scan for Docker images and application dependencies.',
        tools: ['trivy'],
        estimated_minutes: 3, tool_category: 'fast',
        best_for: 'Docker images, CI/CD pipelines, dependency audits', max_targets: 50,
    },
    {
        id: 'adaptive', label: 'Full Assessment', icon: '◈',
        description: 'AI-guided two-phase scan. Discovers first, then targets what matters.',
        tools: [],
        estimated_minutes: 25, tool_category: 'slow',
        best_for: 'Unknown targets — AI picks the right tools for you',
        max_targets: 5,
    },
    {
        id: 'custom', label: 'Custom', icon: '⚙',
        description: 'Pick your own tools and options.',
        tools: [], estimated_minutes: null, tool_category: null,
        best_for: 'Power users who know exactly what they need', max_targets: null,
    },
];

export function getPreset(id: string): Preset | undefined {
    return PRESETS.find(p => p.id === id);
}

// ── Speed badge ───────────────────────────────────────────────────────────────

const SPEED_CFG = {
    fast:   { label: 'Fast',   color: 'var(--status-success)',   bg: 'var(--status-success-bg)' },
    medium: { label: 'Medium', color: 'var(--sev-medium-text)',  bg: 'var(--sev-medium-bg)'     },
    slow:   { label: 'Slow',   color: 'var(--sev-high-text)',    bg: 'var(--sev-high-bg)'       },
};

function SpeedBadge({ category }: { category: Preset['tool_category'] }) {
    if (!category) return null;
    const cfg = SPEED_CFG[category];
    return (
        <span style={{
            fontSize: 10, fontWeight: 600, padding: '2px 8px',
            borderRadius: 'var(--radius-pill)',
            color: cfg.color, backgroundColor: cfg.bg,
            fontFamily: 'var(--font-sans)',
        }}>
            {cfg.label}
        </span>
    );
}

// ── Tool display names ────────────────────────────────────────────────────────

const TOOL_DISPLAY_NAMES: Record<string, string> = {
    httpx:      'Web Prober',
    headers:    'Headers Analyzer',
    cors:       'CORS Checker',
    dmarc:      'DMARC Checker',
    subfinder:  'Subdomain Mapper',
    dns:        'DNS Recon',
    takeover:   'Subdomain Takeover',
    nmap:       'Port Scanner',
    nuclei:     'Vulnerability Scanner',
    nikto:      'Web Auditor',
    wpscan:     'CMS Scanner',
    waf:        'WAF Detector',
    tlsinfo:    'TLS Analyzer',
    trivy:      'Container Scanner',
};

export function toolLabel(key: string): string {
    return TOOL_DISPLAY_NAMES[key] ?? key;
}

// ── Tool chip ─────────────────────────────────────────────────────────────────

function ToolChip({ name, inactive }: { name: string; inactive?: boolean }) {
    return (
        <span style={{
            fontSize: 11, padding: '3px 8px', borderRadius: 'var(--radius-sm)',
            fontFamily: 'var(--font-mono)',
            color:           inactive ? 'var(--text-muted)'    : 'var(--text-secondary)',
            backgroundColor: inactive ? 'transparent'          : 'var(--bg-elevated)',
            border:          `1px solid ${inactive ? 'var(--border-subtle)' : 'var(--border-default)'}`,
            textDecoration:  inactive ? 'line-through'         : 'none',
            opacity:         inactive ? 0.5                    : 1,
        }}>
            {toolLabel(name)}
        </span>
    );
}

// ── AI Preset Suggestion ──────────────────────────────────────────────────────

interface PresetSuggestion {
    preset:     string;
    reason:     string;
    confidence: 'high' | 'medium' | 'low';
}

const CONFIDENCE_CFG = {
    high:   { color: 'var(--accent-primary)',  label: 'High confidence'   },
    medium: { color: 'var(--sev-medium-text)', label: 'Medium confidence' },
    low:    { color: 'var(--text-muted)',      label: 'Low confidence'    },
};

const PRESET_LABELS: Record<string, string> = {
    quick: 'Quick Check', recon: 'Recon', vuln: 'Vulnerability Scan', deep: 'Deep Assessment',
};

export function AIPresetSuggestion({ targetId, onAccept }: { targetId: string; onAccept: (preset: string) => void }) {
    const [suggestion, setSuggestion] = useState<PresetSuggestion | null>(null);
    const [dismissed,  setDismissed]  = useState(false);
    const fetchedRef = useRef(false);

    const fetchSuggestion = useCallback(async () => {
        if (fetchedRef.current) return;
        fetchedRef.current = true;
        try {
            const res  = await ptkClient.post(`/api/v1/targets/${targetId}/suggest-preset`);
            const data = res.data;
            if (data?.status === 'ready' && data.suggestion) setSuggestion(data.suggestion as PresetSuggestion);
        } catch { /* silent */ }
    }, [targetId]);

    useEffect(() => {
        fetchedRef.current = false;
        setSuggestion(null);
        fetchSuggestion();
    }, [targetId]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!suggestion || dismissed) return null;

    const cfg         = CONFIDENCE_CFG[suggestion.confidence] ?? CONFIDENCE_CFG.medium;
    const presetLabel = PRESET_LABELS[suggestion.preset] ?? suggestion.preset;

    return (
        <div style={{
            marginBottom: 16,
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--accent-border)',
            backgroundColor: 'var(--accent-subtle)',
            overflow: 'hidden',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid var(--accent-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Zap size={12} color="var(--accent-primary)" />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>AI Recommendation</span>
                    <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 'var(--radius-pill)', color: cfg.color, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)' }}>{cfg.label}</span>
                </div>
                <button onClick={() => setDismissed(true)} style={{ fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>✕</button>
            </div>
            <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3, fontFamily: 'var(--font-sans)' }}>{presetLabel}</div>
                    {suggestion.reason && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{suggestion.reason}</div>
                    )}
                </div>
                <button
                    onClick={() => { onAccept(suggestion.preset); setDismissed(true); }}
                    style={{ fontSize: 12, fontWeight: 600, flexShrink: 0, padding: '6px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--accent-primary)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--accent-border)', fontFamily: 'var(--font-sans)' }}
                >
                    Use this →
                </button>
            </div>
        </div>
    );
}

// ── Preset detail panel ───────────────────────────────────────────────────────

function PresetDetail({ preset, targetCount, activeToolIds, totalActiveTools }: {
    preset: Preset;
    targetCount: number;
    activeToolIds: Set<string>;
    totalActiveTools: number;
}) {
    const isCustom   = preset.id === 'custom';
    const isAdaptive = preset.id === 'adaptive';

    const availableTools = preset.tools.filter(t => activeToolIds.has(t));
    const inactiveTools  = preset.tools.filter(t => !activeToolIds.has(t));
    const hasInactive    = inactiveTools.length > 0;

    const overLimit = preset.max_targets !== null && targetCount > preset.max_targets;
    const estTotal  = preset.estimated_minutes && preset.max_targets
        ? Math.round(preset.estimated_minutes * targetCount)
        : null;

    return (
        <div style={{
            borderRadius:    'var(--radius-md)',
            border:          '1px solid var(--accent-border)',
            backgroundColor: 'var(--accent-subtle)',
            overflow:        'hidden',
            animation:       'ns-fadein 0.15s ease',
        }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid var(--accent-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 18 }}>{preset.icon}</span>
                    <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)', marginBottom: 2 }}>{preset.label}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{preset.description}</div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {preset.estimated_minutes && (
                        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                            ~{targetCount > 1 && estTotal ? `${estTotal}m total` : `${preset.estimated_minutes}m`}
                        </span>
                    )}
                    <SpeedBadge category={preset.tool_category} />
                </div>
            </div>

            {/* Body */}
            <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>

                {/* Tools */}
                {!isCustom && !isAdaptive && preset.tools.length > 0 && (
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            Tools ({availableTools.length}/{preset.tools.length} active)
                            {hasInactive && (
                                <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 'var(--radius-pill)', color: 'var(--sev-medium-text)', backgroundColor: 'var(--sev-medium-bg)', fontFamily: 'var(--font-sans)' }}>
                                    {inactiveTools.length} disabled
                                </span>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {availableTools.map(t => <ToolChip key={t} name={t} />)}
                            {inactiveTools.map(t => <ToolChip key={t} name={t} inactive />)}
                        </div>
                    </div>
                )}

                {/* Adaptive phases */}
                {isAdaptive && (
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, fontFamily: 'var(--font-sans)' }}>How it works</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {[
                                { num: '1', label: 'Phase 1',   desc: 'Web Prober · Headers Analyzer · DNS Recon · WAF Detector (~5 min)', color: 'var(--text-primary)' },
                                { num: '✦', label: 'AI decides', desc: 'reads Phase 1 results, picks targeted tools',             color: 'var(--accent-primary)' },
                                { num: '2', label: 'Phase 2',   desc: 'runs only relevant tools for this target',                color: 'var(--text-primary)' },
                            ].map(row => (
                                <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <span style={{ fontSize: 11, fontWeight: 700, color: row.color, flexShrink: 0, minWidth: 20, textAlign: 'center', fontFamily: 'var(--font-sans)' }}>{row.num}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: row.color, flexShrink: 0, minWidth: 72, fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                                    <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{row.desc}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Custom */}
                {isCustom && (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, fontFamily: 'var(--font-sans)' }}>
                        You'll select tools in the next step.{' '}
                        {totalActiveTools} active tool{totalActiveTools !== 1 ? 's' : ''} available with per-tool configuration.
                    </div>
                )}

                {/* Best for + max targets */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>Best for</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{preset.best_for}</div>
                    </div>
                    {preset.max_targets && (
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>Max targets</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{preset.max_targets.toLocaleString()}</div>
                        </div>
                    )}
                </div>

                {/* Over-limit warning */}
                {overLimit && !isCustom && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)' }}>
                        <AlertTriangle size={14} color="var(--sev-high-text)" style={{ flexShrink: 0, marginTop: 1 }} />
                        <div>
                            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--sev-high-text)', marginBottom: 2, fontFamily: 'var(--font-sans)' }}>
                                {targetCount} targets exceeds recommended maximum of {preset.max_targets}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                                Estimated runtime: ~{estTotal}m. Consider Quick Check for large groups.
                            </div>
                        </div>
                    </div>
                )}

                {/* Action hint */}
                <div style={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: 10, borderTop: '1px solid var(--accent-border)', fontFamily: 'var(--font-sans)' }}>
                    {isCustom && 'Continue to select your tools →'}
                    {isAdaptive && `AI chooses Phase 2 tools after Phase 1 completes · max ${preset.max_targets} targets`}
                    {!isCustom && !isAdaptive && (
                        <>
                            {targetCount > 1 ? 'Click Continue to launch scan across all targets' : 'Click Continue to launch scan immediately'}
                            {availableTools.length < preset.tools.length && (
                                <span style={{ color: 'var(--sev-medium-text)', marginLeft: 8 }}>
                                    · will run with {availableTools.length} of {preset.tools.length} tools
                                </span>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── Main PresetPicker ─────────────────────────────────────────────────────────

interface PresetPickerProps {
    selectedPreset: string;
    onSelect:       (presetId: string) => void;
    targetCount?:   number;
    stepLabel?:     string;
    targetId?:      string;
}

export function PresetPicker({ selectedPreset, onSelect, targetCount = 1, stepLabel, targetId }: PresetPickerProps) {
    const selected = PRESETS.find(p => p.id === selectedPreset) ?? PRESETS[0];

    const { tools: activeTools } = useActiveTools();
    const activeToolIds = new Set(activeTools.map(t => t.id));

    return (
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 'clamp(24px,5vw,48px) clamp(16px,6vw,48px)', overflowY: 'auto' }}>
            <div style={{ width: '100%', maxWidth: 1040 }}>

                {/* Heading */}
                <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px 0', fontFamily: 'var(--font-sans)' }}>
                    Choose a scan preset
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px 0', fontFamily: 'var(--font-sans)' }}>
                    Pick a preset — it selects the right tools automatically.
                </p>

                {/* Two-column layout on desktop, stacked on mobile */}
                <div className="preset-picker-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 400px)', gap: 20, alignItems: 'start' }}>

                    {/* Left: AI suggestion + preset grid */}
                    <div>
                        {targetId ? (
                            <AIPresetSuggestion targetId={targetId} onAccept={onSelect} />
                        ) : (
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14, fontFamily: 'var(--font-sans)' }}>
                                Select a saved target to get AI recommendations
                            </div>
                        )}

                        {/* 2-column preset grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                            {PRESETS.map(preset => {
                                const isSelected = selectedPreset === preset.id;
                                const activeCount = preset.id === 'custom'
                                    ? activeTools.length
                                    : preset.tools.filter(t => activeToolIds.has(t)).length;
                                const hasDisabled = preset.id !== 'custom' && activeCount < preset.tools.length;

                                return (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => onSelect(preset.id)}
                                        style={{
                                            display:         'flex',
                                            alignItems:      'flex-start',
                                            gap:             10,
                                            padding:         '12px 14px',
                                            borderRadius:    'var(--radius-md)',
                                            cursor:          'pointer',
                                            border:          `2px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                            backgroundColor: isSelected ? 'var(--accent-subtle)' : 'var(--bg-card)',
                                            transition:      'all .12s',
                                            textAlign:       'left',
                                        }}
                                        onMouseEnter={e => {
                                            if (!isSelected) {
                                                (e.currentTarget as HTMLElement).style.borderColor     = 'var(--border-strong)';
                                                (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
                                            }
                                        }}
                                        onMouseLeave={e => {
                                            if (!isSelected) {
                                                (e.currentTarget as HTMLElement).style.borderColor     = 'var(--border-default)';
                                                (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-card)';
                                            }
                                        }}
                                    >
                                        <span style={{ fontSize: 18, lineHeight: 1.2, flexShrink: 0 }}>{preset.icon}</span>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                                                <span style={{ fontSize: 13, fontWeight: 600, color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                                                    {preset.label}
                                                </span>
                                                {preset.estimated_minutes && (
                                                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>~{preset.estimated_minutes}m</span>
                                                )}
                                                {preset.tool_category && <SpeedBadge category={preset.tool_category} />}
                                                {hasDisabled && (
                                                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--sev-medium-dot)', flexShrink: 0 }} title={`${preset.tools.length - activeCount} tool(s) disabled`} />
                                                )}
                                            </div>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4, fontFamily: 'var(--font-sans)' }}>{preset.description}</div>
                                        </div>
                                        {isSelected && (
                                            <CheckCircle size={16} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: 1 }} />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: sticky detail panel */}
                    <div style={{ position: 'sticky', top: 20 }}>
                        <PresetDetail
                            preset={selected}
                            targetCount={targetCount}
                            activeToolIds={activeToolIds}
                            totalActiveTools={activeTools.length}
                        />
                    </div>

                </div>
            </div>

            <style>{`
                @keyframes ns-fadein {
                    from { opacity: 0; transform: translateY(6px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @media (max-width: 767px) {
                    .preset-picker-layout {
                        grid-template-columns: 1fr !important;
                    }
                }
            `}</style>
        </div>
    );
}

// ── Target input with dropdown ────────────────────────────────────────────────

interface SavedTarget {
    id:               string;
    host:             string;
    name?:            string;
    is_group?:        boolean;
    last_scanned_at?: string | null;
    score?:           number | null;
}

interface TargetInputWithDropdownProps {
    value:           string;
    onChange:        (v: string) => void;
    error:           string | null;
    onClear:         () => void;
    onTargetSelect?: (host: string, id: string) => void;
    placeholder?:    string;
}

export function TargetInputWithDropdown({ value, onChange, error, onClear, onTargetSelect, placeholder }: TargetInputWithDropdownProps) {
    const [targets,        setTargets]        = useState<SavedTarget[]>([]);
    const [open,           setOpen]           = useState(false);
    const [loadingTargets, setLoadingTargets] = useState(false);
    const inputRef     = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => { inputRef.current?.focus(); }, []);

    useEffect(() => {
        setLoadingTargets(true);
        ptkClient.get('/api/v1/targets', { params: { limit: 100 } })
            .then(res => {
                const data = res.data;
                const list: SavedTarget[] = Array.isArray(data) ? data : data?.items ?? [];
                setTargets(list.filter(t => !t.is_group));
            })
            .catch(() => setTargets([]))
            .finally(() => setLoadingTargets(false));
    }, []);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const filtered = value.trim()
        ? targets.filter(t =>
            t.host.toLowerCase().includes(value.toLowerCase()) ||
            (t.name ?? '').toLowerCase().includes(value.toLowerCase()))
        : targets;

    const typeLabel = value.includes('/')
        ? 'CIDR'
        : /^\d{1,3}(\.\d{1,3}){3}$/.test(value.trim()) ? 'IP'
        : value.trim() ? 'HOST' : null;

    function relativeTime(iso: string | null | undefined): string {
        if (!iso) return 'never';
        const diff  = Date.now() - new Date(iso).getTime();
        const hours = Math.floor(diff / 3600000);
        const days  = Math.floor(hours / 24);
        if (hours < 1)  return 'just now';
        if (hours < 24) return `${hours}h ago`;
        if (days  < 30) return `${days}d ago`;
        return `${Math.floor(days / 30)}mo ago`;
    }

    const [focused, setFocused] = useState(false);

    return (
        <div ref={containerRef} style={{ width: '100%', position: 'relative' }}>
            {/* Input box */}
            <div style={{
                display:         'flex',
                alignItems:      'center',
                height:          44,
                border:          `1.5px solid ${error ? 'var(--sev-high-border)' : focused ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                borderRadius:    'var(--radius-sm)',
                backgroundColor: 'var(--bg-input)',
                transition:      'border-color .15s',
            }}>
                <input
                    ref={inputRef}
                    type="text"
                    value={value}
                    onChange={e => { onChange(e.target.value); onClear(); setOpen(true); }}
                    onFocus={() => { setFocused(true); setOpen(true); }}
                    onBlur={() => setFocused(false)}
                    onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); } }}
                    placeholder={placeholder ?? "example.com"}
                    style={{
                        flex:            1,
                        padding:         '0 14px',
                        fontSize:        15,
                        fontFamily:      'var(--font-mono)',
                        color:           'var(--text-primary)',
                        backgroundColor: 'transparent',
                        border:          'none',
                        outline:         'none',
                    }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 12, flexShrink: 0 }}>
                    {typeLabel && (
                        <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                            {typeLabel}
                        </span>
                    )}
                    {targets.length > 0 && (
                        <button type="button" onClick={() => setOpen(o => !o)}
                            style={{ fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px', lineHeight: 1 }}
                            onMouseEnter={e => (e.currentTarget.style.color = 'var(--accent-primary)')}
                            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}>
                            {open ? '▴' : '▾'}
                        </button>
                    )}
                </div>
            </div>

            {error && <p style={{ fontSize: 11, color: 'var(--sev-high-text)', marginTop: 6, fontFamily: 'var(--font-sans)' }}>{error}</p>}

            {/* Saved targets dropdown / list */}
            {open && (
                <div style={{
                    position:        'absolute',
                    top:             'calc(100% + 4px)',
                    left:            0,
                    right:           0,
                    zIndex:          50,
                    backgroundColor: 'var(--bg-card)',
                    border:          '1px solid var(--border-strong)',
                    borderRadius:    'var(--radius-md)',
                    boxShadow:       'var(--shadow-dropdown)',
                    maxHeight:       280,
                    overflowY:       'auto',
                }}>
                    {loadingTargets ? (
                        <div style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Loading saved targets…</div>
                    ) : filtered.length === 0 ? (
                        <div style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            {value.trim() ? `No saved targets matching "${value}"` : 'No saved targets yet'}
                        </div>
                    ) : (
                        <>
                            <div style={{ padding: '8px 14px 4px', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                Saved targets ({filtered.length})
                            </div>
                            {filtered.map((t, idx) => (
                                <div
                                    key={t.id}
                                    onMouseDown={e => {
                                        e.preventDefault();
                                        if (onTargetSelect) onTargetSelect(t.host, t.id);
                                        else onChange(t.host);
                                        onClear();
                                        setOpen(false);
                                    }}
                                    style={{
                                        display:         'flex',
                                        alignItems:      'center',
                                        justifyContent:  'space-between',
                                        padding:         '10px 14px',
                                        cursor:          'pointer',
                                        borderTop:       idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                                        transition:      'background-color 0.1s',
                                    }}
                                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                                >
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{t.host}</span>
                                            {t.name && <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{t.name}</span>}
                                        </div>
                                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Last scanned: {relativeTime(t.last_scanned_at)}</span>
                                    </div>
                                    {t.score != null && (
                                        <span style={{
                                            fontSize: 12, fontWeight: 700,
                                            color: t.score >= 80 ? 'var(--status-success)' : t.score >= 60 ? 'var(--sev-medium-text)' : 'var(--sev-critical-text)',
                                            fontFamily: 'var(--font-sans)',
                                        }}>{t.score}</span>
                                    )}
                                </div>
                            ))}
                            <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border-subtle)' }}>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Or type a new host above</span>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
