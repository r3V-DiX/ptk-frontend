'use client';
// ThreatExposureGraph.tsx — Main orchestrator for Sprint 7.0
// Composes: GraphCanvas + GraphControls + GraphDetailPanel + GraphLegend
// Fetches intelligence data per selected target and builds the relationship graph.

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Network, RefreshCw, AlertTriangle } from 'lucide-react';
import { GraphCanvas }      from './GraphCanvas';
import { GraphControls }    from './GraphControls';
import { GraphDetailPanel } from './GraphDetailPanel';
import { GraphLegend }      from './GraphLegend';
import { useGraphData, useAllTargetsGraph } from './useGraphData';
import type { GraphNode, Viewport, GraphFilter, GraphData } from './types';
import { DEFAULT_FILTER, DEFAULT_VIEWPORT } from './types';
import { enterIn } from '@/lib/animations';

// ── Loading state ─────────────────────────────────────────────────────────────

function GraphLoading() {
    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ position: 'relative' }}>
                <Network size={40} color="var(--accent-primary)" style={{ opacity: 0.8 }} />
                <div style={{ position: 'absolute', inset: -8, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'ptk-spin 1s linear infinite' }} />
            </div>
            <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', margin: '0 0 4px' }}>Building Threat Exposure Graph</p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>Analyzing relationships…</p>
            </div>
        </div>
    );
}

// ── Error state ───────────────────────────────────────────────────────────────

function GraphError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: 'var(--bg-primary)' }}>
            <AlertTriangle size={32} color="var(--sev-high-text)" />
            <p style={{ fontSize: 12, color: 'var(--sev-high-text)', margin: 0 }}>{message}</p>
            <button
                onClick={onRetry}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 14px', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                <RefreshCw size={12} /> Retry
            </button>
        </div>
    );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function GraphEmpty({ onScanClick }: { onScanClick: () => void }) {
    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: 'var(--bg-primary)' }}>
            <Network size={48} color="var(--border-strong)" />
            <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', margin: '0 0 6px' }}>No relationship data yet</p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 16px', maxWidth: 300, lineHeight: 1.6 }}>
                    Run a scan to populate the graph. Use nmap, httpx, and subfinder for the richest view.
                </p>
                <button
                    onClick={onScanClick}
                    style={{ height: 32, padding: '0 20px', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    Launch Scan
                </button>
            </div>
        </div>
    );
}

// ── Risk paths panel ──────────────────────────────────────────────────────────

function RiskPathsPanel({
    graphData,
    onHighlight,
}: {
    graphData: GraphData;
    onHighlight: (ids: Set<string>) => void;
}) {
    const paths = useMemo(() => {
        const riskyPortNodes = graphData.nodes.filter(n => n.type === 'port' && n.risk === 'high');
        const assetNodes = graphData.nodes.filter(n => n.type === 'asset');

        return riskyPortNodes.slice(0, 5).map(portNode => {
            const asset = assetNodes[0];
            if (!asset) return null;
            const portEdge = graphData.edges.find(e =>
                (e.source === asset.id && e.target === portNode.id) ||
                (e.target === asset.id && e.source === portNode.id)
            );
            return {
                label: `${asset.label} → ${portNode.label}`,
                nodeIds: [asset.id, portNode.id],
                edgeIds: portEdge ? [portEdge.id] : [],
                risk: portNode.risk,
            };
        }).filter(Boolean);
    }, [graphData]);

    if (!paths.length) return null;

    return (
        <div style={{
            backgroundColor: 'var(--bg-card)', borderTop: '1px solid var(--border-default)',
            padding: '10px 14px',
        }}>
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 6px' }}>
                Risk Paths ({paths.length})
            </p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {paths.map((path, i) => {
                    if (!path) return null;
                    return (
                        <button
                            key={i}
                            onClick={() => onHighlight(new Set([...path.nodeIds, ...path.edgeIds]))}
                            onMouseLeave={() => onHighlight(new Set())}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                padding: '3px 8px', height: 24,
                                borderRadius: 'var(--radius-pill)', fontSize: 10,
                                border: '1px solid rgba(234,88,12,0.35)',
                                backgroundColor: 'rgba(234,88,12,0.08)',
                                color: '#EA580C', cursor: 'pointer',
                                fontFamily: 'var(--font-sans)', fontWeight: 600,
                            }}>
                            ⚡ {path.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ── Inner graph (per-target) ──────────────────────────────────────────────────

function TargetGraph({ targetId, onScanClick }: { targetId: string; onScanClick: () => void }) {
    const { data, loading, error, refetch, intel } = useGraphData(targetId);
    const [nodes,        setNodes]        = useState<GraphNode[]>([]);
    const [filter,       setFilter]       = useState<GraphFilter>(DEFAULT_FILTER);
    const [viewport,     setViewport]     = useState<Viewport>(DEFAULT_VIEWPORT);
    const [selectedId,   setSelectedId]   = useState<string | null>(null);
    const [highlightIds, setHighlightIds] = useState<Set<string>>(new Set());

    // Sync nodes from data — use queueMicrotask to avoid sync setState-in-effect
    useEffect(() => {
        if (!data) return;
        const nodes = data.nodes;
        queueMicrotask(() => setNodes(nodes));
    }, [data]);

    const handleFit = useCallback(() => {
        if (!nodes.length) return;
        setViewport({ x: 0, y: 0, scale: 1 });
    }, [nodes]);

    const liveData = useMemo((): typeof data => {
        if (!data) return data;
        return { ...data, nodes };
    }, [data, nodes]);

    const selectedNode = useMemo(() =>
        nodes.find(n => n.id === selectedId) ?? null,
        [nodes, selectedId]
    );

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

    const hasData = liveData.nodes.length > 1;
    if (!hasData) return <GraphEmpty onScanClick={onScanClick} />;

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
            {/* Canvas area */}
            <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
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
                    targets={[]}
                    selectedTarget={targetId}
                    onTargetChange={() => {}}
                />
                <GraphLegend />
                {selectedNode && (
                    <GraphDetailPanel
                        node={selectedNode}
                        onClose={() => setSelectedId(null)}
                        neighbors={neighbors}
                    />
                )}
            </div>

            {/* Risk paths bar */}
            {intel && (
                <RiskPathsPanel
                    graphData={liveData}
                    onHighlight={setHighlightIds}
                />
            )}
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

    // Set first target once loaded — use queueMicrotask to avoid sync setState-in-effect
    useEffect(() => {
        if (!selectedTarget && targets.length > 0) {
            const id = targets[0].id;
            queueMicrotask(() => setSelectedTarget(id));
        }
    }, [targets, selectedTarget]);

    const handleTargetChange = (id: string) => {
        setSelectedTarget(id);
        setGraphKey(k => k + 1); // remount TargetGraph to reset state
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', ...enterIn('fade-in', 200) }}>
            {/* Header */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
                backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)', flexShrink: 0,
            }}>
                <Network size={18} color="var(--accent-primary)" />
                <div>
                    <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                        Threat Exposure Graph
                    </h1>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        Interactive relationship map of assets, ports, technologies, and findings
                    </p>
                </div>

                {/* Target picker in header when many targets */}
                {!targetsLoading && targets.length > 1 && (
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Asset:</span>
                        <select
                            value={selectedTarget}
                            onChange={e => handleTargetChange(e.target.value)}
                            style={{
                                height: 30, padding: '0 28px 0 10px', fontSize: 12,
                                fontFamily: 'var(--font-mono)',
                                backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', cursor: 'pointer', outline: 'none',
                                maxWidth: 280,
                            }}>
                            {targets.map(t => (
                                <option key={t.id} value={t.id}>{t.host}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Graph canvas area */}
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
