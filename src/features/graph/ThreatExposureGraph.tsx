'use client';
// ThreatExposureGraph.tsx — Main orchestrator for Threat Exposure Graph
// Composes: GraphCanvas + GraphControls + GraphDetailPanel + GraphLegend

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Network, RefreshCw, AlertTriangle, ShieldAlert } from 'lucide-react';
import { GraphCanvas }      from './GraphCanvas';
import { GraphControls }    from './GraphControls';
import { GraphDetailPanel } from './GraphDetailPanel';
import { GraphLegend }      from './GraphLegend';
import { useGraphData, useAllTargetsGraph, fitViewport } from './useGraphData';
import type { GraphNode, Viewport, GraphFilter, GraphData, RiskLevel } from './types';
import { DEFAULT_FILTER, DEFAULT_VIEWPORT, RISK_COLORS } from './types';
import { enterIn } from '@/lib/animations';

// ── Loading / Error / Empty states ────────────────────────────────────────────

function GraphLoading() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 bg-[var(--bg-card)]">
            <div className="relative">
                <div className="size-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-md">
                    <Network size={28} className="animate-pulse" />
                </div>
                <div className="absolute -inset-1.5 rounded-2xl border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
            </div>
            <div className="text-center">
                <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                    Constructing Attack Surface Graph
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                    Correlating target hosts, open ports, and discovered flaws…
                </p>
            </div>
        </div>
    );
}

function GraphError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-[var(--bg-card)] p-6 text-center">
            <div className="size-12 rounded-2xl bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] flex items-center justify-center text-[var(--sev-high-text)] shadow-xs">
                <AlertTriangle size={24} />
            </div>
            <p className="text-xs font-medium text-[var(--sev-high-text)] max-w-sm m-0">
                {message}
            </p>
            <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--accent-primary)] text-white text-xs font-bold rounded-xl shadow-xs hover:opacity-90 transition-opacity cursor-pointer border-none"
            >
                <RefreshCw size={13} />
                <span>Retry Analysis</span>
            </button>
        </div>
    );
}

function GraphEmpty({ onScanClick }: { onScanClick: () => void }) {
    return (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 bg-[var(--bg-card)] p-6 text-center">
            <div className="size-16 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)] shadow-xs">
                <Network size={32} strokeWidth={1.75} />
            </div>
            <div className="max-w-sm">
                <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                    No Relationship Data Discovered
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed m-0">
                    Execute an automated security scan against this target to build the multi-dimensional topology graph.
                </p>
                <button
                    type="button"
                    onClick={onScanClick}
                    className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--accent-primary)] text-white text-xs font-bold rounded-xl shadow-xs hover:opacity-90 transition-opacity cursor-pointer border-none"
                >
                    Launch Security Scan
                </button>
            </div>
        </div>
    );
}

// ── Severity summary bar ──────────────────────────────────────────────────────

const SEV_ORDER: RiskLevel[] = ['critical', 'high', 'medium', 'low', 'info'];
const SEV_LABELS: Record<string, string> = {
    critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info',
};

function SeverityBar({
    graphData,
    filter,
    onFilter,
}: {
    graphData: GraphData;
    filter: GraphFilter;
    onFilter: (f: GraphFilter) => void;
}) {
    const counts = useMemo(() => {
        const c: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
        graphData.nodes.forEach(n => { if (n.type === 'finding' && c[n.risk] !== undefined) c[n.risk]++; });
        return c;
    }, [graphData]);

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (total === 0) return null;

    const toggleRisk = (r: RiskLevel) => {
        const isOnlyOne = filter.riskLevels.length === 1 && filter.riskLevels[0] === r;
        if (isOnlyOne) {
            onFilter({ ...filter, riskLevels: ['critical', 'high', 'medium', 'low', 'info', 'none'] });
        } else {
            onFilter({ ...filter, riskLevels: [r] });
        }
    };

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '7px 20px', backgroundColor: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
            <ShieldAlert size={13} color="var(--text-muted)" />
            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Open Findings</span>
            <div style={{ display: 'flex', gap: 6 }}>
                {SEV_ORDER.map(sev => {
                    const count = counts[sev] ?? 0;
                    if (!count) return null;
                    const isActive = filter.riskLevels.includes(sev);
                    return (
                        <button
                            key={sev}
                            type="button"
                            onClick={() => toggleRisk(sev)}
                            title={`Filter by ${SEV_LABELS[sev]} severity`}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 3,
                                padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                                fontSize: 10, fontWeight: 700,
                                backgroundColor: isActive ? `${RISK_COLORS[sev]}22` : 'var(--bg-card)',
                                border: `1px solid ${isActive ? RISK_COLORS[sev] : 'var(--border-default)'}`,
                                color: isActive ? RISK_COLORS[sev] : 'var(--text-muted)',
                                cursor: 'pointer',
                                transition: 'all 0.12s',
                            }}>
                            {count} {SEV_LABELS[sev]}
                        </button>
                    );
                })}
            </div>
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{total} total</span>
        </div>
    );
}

// ── SVG export helper ─────────────────────────────────────────────────────────

function exportSvg(container: HTMLElement | null, targetId: string) {
    const svgEl = container?.querySelector('svg');
    if (!svgEl) return;
    // Inline the CSS variables that SVG renderers won't resolve
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    const serializer = new XMLSerializer();
    const blob = new Blob([serializer.serializeToString(clone)], { type: 'image/svg+xml' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `threat-graph-${targetId}.svg`;
    a.click();
    URL.revokeObjectURL(url);
}

// ── Inner graph (per-target) ──────────────────────────────────────────────────

function TargetGraph({ targetId, onScanClick }: { targetId: string; onScanClick: () => void }) {
    const { data, loading, error, refetch } = useGraphData(targetId);
    const [nodes,        setNodes]        = useState<GraphNode[]>([]);
    const [filter,       setFilter]       = useState<GraphFilter>(DEFAULT_FILTER);
    const [viewport,     setViewport]     = useState<Viewport>(DEFAULT_VIEWPORT);
    const [selectedId,   setSelectedId]   = useState<string | null>(null);
    const [highlightIds, setHighlightIds] = useState<Set<string>>(new Set());
    const [fittedOnce,   setFittedOnce]   = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);

    // Sync nodes from data
    useEffect(() => {
        if (!data) return;
        queueMicrotask(() => setNodes(data.nodes));
    }, [data]);

    // Auto-fit viewport once nodes are available
    useEffect(() => {
        if (!nodes.length || fittedOnce) return;
        const el = containerRef.current;
        if (!el) return;
        const { width, height } = el.getBoundingClientRect();
        if (width > 50 && height > 50) {
            setViewport(fitViewport(nodes, width, height, 100));
            setFittedOnce(true);
        }
    }, [nodes, fittedOnce]);

    const handleFit = useCallback(() => {
        if (!nodes.length) return;
        const el = containerRef.current;
        const { width, height } = el?.getBoundingClientRect() ?? { width: 960, height: 600 };
        setViewport(fitViewport(nodes, width || 960, height || 600, 100));
    }, [nodes]);

    const handleExport = useCallback(() => {
        exportSvg(containerRef.current, targetId);
    }, [targetId]);

    const liveData = useMemo((): typeof data => {
        if (!data) return data;
        return { ...data, nodes };
    }, [data, nodes]);

    const selectedNode = useMemo(() => nodes.find(n => n.id === selectedId) ?? null, [nodes, selectedId]);

    const neighbors = useMemo(() => {
        if (!selectedId || !liveData) return [];
        const connIds = new Set<string>();
        liveData.edges.forEach(e => {
            if (e.source === selectedId) connIds.add(e.target);
            if (e.target === selectedId) connIds.add(e.source);
        });
        return nodes.filter(n => connIds.has(n.id));
    }, [selectedId, liveData, nodes]);

    if (loading) return <GraphLoading />;
    if (error || !liveData) return <GraphError message={error ?? 'Failed to load graph'} onRetry={refetch} />;
    if (liveData.nodes.length <= 1) return <GraphEmpty onScanClick={onScanClick} />;

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
            <SeverityBar graphData={liveData} filter={filter} onFilter={setFilter} />
            <div ref={containerRef} style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
                <GraphCanvas
                    data={liveData}
                    filter={filter}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    onNodesChange={setNodes}
                    viewport={viewport}
                    onViewport={setViewport}
                    highlightedIds={highlightIds}
                />
                <GraphControls
                    viewport={viewport}
                    onViewport={setViewport}
                    filter={filter}
                    onFilter={setFilter}
                    nodeCount={liveData.nodes.length}
                    edgeCount={liveData.edges.length}
                    onFit={handleFit}
                    onExport={handleExport}
                    targets={[]}
                    selectedTarget={targetId}
                    onTargetChange={() => {}}
                />
                <GraphLegend
                    data={liveData}
                    filter={filter}
                    onFilter={setFilter}
                    onHighlightNodes={setHighlightIds}
                />
                {selectedNode && (
                    <GraphDetailPanel
                        node={selectedNode}
                        onClose={() => setSelectedId(null)}
                        neighbors={neighbors}
                    />
                )}
            </div>
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    initialTargetId?: string;
}

export function ThreatExposureGraph({ initialTargetId }: Props) {
    const { targets, loading: targetsLoading } = useAllTargetsGraph();
    const [selectedTarget, setSelectedTarget] = useState<string>(initialTargetId ?? '');
    const [graphKey, setGraphKey] = useState(0);

    useEffect(() => {
        if (!selectedTarget && targets.length > 0) {
            queueMicrotask(() => setSelectedTarget(targets[0].id));
        }
    }, [targets, selectedTarget]);

    const handleTargetChange = (id: string) => {
        setSelectedTarget(id);
        setGraphKey(k => k + 1);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', ...enterIn('fade-in', 200) }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
                <Network size={18} color="var(--accent-primary)" />
                <div>
                    <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                        Threat Exposure Graph
                    </h1>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        Interactive relationship map of assets, ports, technologies, findings, and CVEs
                    </p>
                </div>

                {!targetsLoading && targets.length > 1 && (
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Asset:</span>
                        <select
                            value={selectedTarget}
                            onChange={e => handleTargetChange(e.target.value)}
                            style={{ height: 30, padding: '0 28px 0 10px', fontSize: 12, fontFamily: 'var(--font-mono)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', cursor: 'pointer', outline: 'none', maxWidth: 280 }}>
                            {targets.map(t => (
                                <option key={t.id} value={t.id}>{t.host}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {targetsLoading ? (
                <GraphLoading />
            ) : !selectedTarget ? (
                <GraphEmpty onScanClick={() => {}} />
            ) : (
                <TargetGraph
                    key={`${selectedTarget}-${graphKey}`}
                    targetId={selectedTarget}
                    onScanClick={() => window.open(`/dashboard/targets/${selectedTarget}`, '_blank')}
                />
            )}
        </div>
    );
}
