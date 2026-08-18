'use client';
// GraphCanvas.tsx — Core SVG pan/zoom/drag canvas with minimap
// Handles pointer events for pan, zoom, node drag, and selection.
// All rendering delegates to GraphNode and GraphEdge.

import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import type { GraphData, GraphNode as GNode, Viewport, GraphFilter } from './types';
import { GraphNode } from './GraphNode';
import { GraphEdge } from './GraphEdge';
import { NODE_CONFIG } from './types';

interface Props {
    data:         GraphData;
    filter:       GraphFilter;
    selectedId:   string | null;
    onSelect:     (id: string | null) => void;
    onNodesChange: (nodes: GNode[]) => void;
    viewport:     Viewport;
    onViewport:   (vp: Viewport) => void;
    highlightedIds: Set<string>;
}

const ZOOM_MIN = 0.15;
const ZOOM_MAX = 3;
const MINIMAP_W = 140;
const MINIMAP_H = 90;

export function GraphCanvas({
    data, filter, selectedId, onSelect, onNodesChange, viewport, onViewport, highlightedIds,
}: Props) {
    const svgRef    = useRef<SVGSVGElement>(null);
    const [dims,    setDims]    = useState({ w: 960, h: 640 });
    const [panning, setPanning] = useState(false);

    // ── Resize observer ───────────────────────────────────────────────────────
    useEffect(() => {
        const el = svgRef.current?.parentElement;
        if (!el) return;
        const ro = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            if (width > 0 && height > 0) setDims({ w: width, h: height });
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // ── Pan state ─────────────────────────────────────────────────────────────
    const panRef = useRef<{ active: boolean; startX: number; startY: number; startVpX: number; startVpY: number }>({
        active: false, startX: 0, startY: 0, startVpX: 0, startVpY: 0,
    });

    // ── Drag state ────────────────────────────────────────────────────────────
    const dragRef = useRef<{ nodeId: string | null; ox: number; oy: number }>({
        nodeId: null, ox: 0, oy: 0,
    });

    // ── Node drag start ───────────────────────────────────────────────────────
    const handleNodeDragStart = useCallback((id: string, e: React.MouseEvent) => {
        e.preventDefault();
        const node = data.nodes.find(n => n.id === id);
        if (!node) return;
        // Client → SVG coordinates
        const svgPt = clientToSvg(e.clientX, e.clientY, viewport, svgRef.current);
        dragRef.current = { nodeId: id, ox: svgPt.x - node.x, oy: svgPt.y - node.y };
    }, [data.nodes, viewport]);

    // ── Pointer move ──────────────────────────────────────────────────────────
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (dragRef.current.nodeId) {
            const svgPt = clientToSvg(e.clientX, e.clientY, viewport, svgRef.current);
            const updated = data.nodes.map(n =>
                n.id === dragRef.current.nodeId
                    ? { ...n, x: svgPt.x - dragRef.current.ox, y: svgPt.y - dragRef.current.oy, pinned: true }
                    : n
            );
            onNodesChange(updated);
            return;
        }
        if (panRef.current.active) {
            const dx = e.clientX - panRef.current.startX;
            const dy = e.clientY - panRef.current.startY;
            onViewport({ ...viewport, x: panRef.current.startVpX + dx, y: panRef.current.startVpY + dy });
        }
    }, [data.nodes, viewport, onNodesChange, onViewport]);

    const handleMouseUp = useCallback(() => {
        dragRef.current.nodeId = null;
        panRef.current.active  = false;
        setPanning(false);
    }, []);

    const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
        if ((e.target as SVGElement).closest('g[role="button"]')) return;
        panRef.current = { active: true, startX: e.clientX, startY: e.clientY, startVpX: viewport.x, startVpY: viewport.y };
        setPanning(true);
    }, [viewport]);

    // ── Native non-passive Wheel zoom (prevents window/page scrolling) ─────────
    useEffect(() => {
        const el = svgRef.current;
        if (!el) return;

        const handleNativeWheel = (e: WheelEvent) => {
            e.preventDefault();
            e.stopPropagation();

            const factor = e.deltaY < 0 ? 1.12 : 0.88;
            const newScale = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, viewport.scale * factor));
            const rect = el.getBoundingClientRect();
            if (!rect) return;

            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            const newX = mx - (mx - viewport.x) * (newScale / viewport.scale);
            const newY = my - (my - viewport.y) * (newScale / viewport.scale);
            onViewport({ x: newX, y: newY, scale: newScale });
        };

        el.addEventListener('wheel', handleNativeWheel, { passive: false });
        return () => el.removeEventListener('wheel', handleNativeWheel);
    }, [viewport, onViewport]);

    // ── Keyboard nav ──────────────────────────────────────────────────────────
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
            const STEP = 40 / viewport.scale;
            if (e.key === 'ArrowLeft')  onViewport({ ...viewport, x: viewport.x + STEP });
            if (e.key === 'ArrowRight') onViewport({ ...viewport, x: viewport.x - STEP });
            if (e.key === 'ArrowUp')    onViewport({ ...viewport, y: viewport.y + STEP });
            if (e.key === 'ArrowDown')  onViewport({ ...viewport, y: viewport.y - STEP });
            if (e.key === '+' || e.key === '=') {
                const s = Math.min(ZOOM_MAX, viewport.scale * 1.15);
                onViewport({ ...viewport, scale: s });
            }
            if (e.key === '-') {
                const s = Math.max(ZOOM_MIN, viewport.scale * 0.87);
                onViewport({ ...viewport, scale: s });
            }
            if (e.key === 'Escape') onSelect(null);
            if (e.key === '0' || e.key === 'f') onViewport({ x: dims.w / 2 - 480, y: dims.h / 2 - 380, scale: 1 });
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [viewport, onViewport, onSelect, dims]);

    // ── Filter nodes and edges ────────────────────────────────────────────────
    const visibleNodes = useMemo(() => {
        return data.nodes.filter(n => {
            if (!filter.showTypes.includes(n.type)) return false;
            // Root asset node always stays visible as the anchor of the graph
            if (n.type !== 'asset' && !filter.riskLevels.includes(n.risk)) return false;
            if (filter.searchQuery) {
                const q = filter.searchQuery.toLowerCase();
                return n.label.toLowerCase().includes(q) || (n.sublabel ?? '').toLowerCase().includes(q);
            }
            return true;
        });
    }, [data.nodes, filter]);

    const visibleIds = useMemo(() => new Set(visibleNodes.map(n => n.id)), [visibleNodes]);

    const visibleEdges = useMemo(() =>
        data.edges.filter(e => visibleIds.has(e.source) && visibleIds.has(e.target)),
        [data.edges, visibleIds]
    );

    // ── Connected node ids for dimming ────────────────────────────────────────
    const connectedIds = useMemo(() => {
        if (!selectedId) return new Set<string>();
        const ids = new Set<string>([selectedId]);
        data.edges.forEach(e => {
            if (e.source === selectedId) ids.add(e.target);
            if (e.target === selectedId) ids.add(e.source);
        });
        return ids;
    }, [selectedId, data.edges]);

    const nodeMap = useMemo(() => {
        const m = new Map<string, GNode>();
        data.nodes.forEach(n => m.set(n.id, n));
        return m;
    }, [data.nodes]);

    // ── Minimap bounds ────────────────────────────────────────────────────────
    const bounds = useMemo(() => {
        if (!data.nodes.length) return { minX: 0, minY: 0, maxX: 960, maxY: 640 };
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        data.nodes.forEach(n => {
            minX = Math.min(minX, n.x - 40);
            minY = Math.min(minY, n.y - 40);
            maxX = Math.max(maxX, n.x + 40);
            maxY = Math.max(maxY, n.y + 40);
        });
        return { minX, minY, maxX, maxY };
    }, [data.nodes]);

    const transform = `translate(${viewport.x}, ${viewport.y}) scale(${viewport.scale})`;

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', overscrollBehavior: 'none', touchAction: 'none' }}>
            <svg
                ref={svgRef}
                width={dims.w}
                height={dims.h}
                style={{ display: 'block', backgroundColor: 'var(--bg-primary)', cursor: panning ? 'grabbing' : 'grab', overscrollBehavior: 'none', touchAction: 'none' }}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onClick={e => { if ((e.target as SVGElement).tagName === 'svg') onSelect(null); }}
            >
                <defs>
                    <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                        <polygon points="0 0, 8 3, 0 6" fill="rgba(148,163,184,0.4)" />
                    </marker>
                    <marker id="arrowhead-highlight" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                        <polygon points="0 0, 8 3, 0 6" fill="var(--accent-primary)" />
                    </marker>
                    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                        <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
                    </filter>
                    {/* Grid dot pattern synced with viewport */}
                    <pattern id="grid-dots" x="0" y="0" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform={transform}>
                        <circle cx="18" cy="18" r="1" fill="var(--border-default)" opacity="0.6" />
                    </pattern>
                </defs>

                {/* Background grid */}
                <rect width="100%" height="100%" fill="url(#grid-dots)" />

                {/* Main graph layer */}
                <g transform={transform}>
                    {/* Edges first (under nodes) */}
                    {visibleEdges.map(edge => {
                        const src = nodeMap.get(edge.source);
                        const tgt = nodeMap.get(edge.target);
                        if (!src || !tgt) return null;
                        const hl = highlightedIds.has(edge.id) || (selectedId !== null && (edge.source === selectedId || edge.target === selectedId));
                        const dim = selectedId !== null && !connectedIds.has(edge.source) && !connectedIds.has(edge.target);
                        return (
                            <GraphEdge
                                key={edge.id}
                                edge={edge}
                                sourceNode={src}
                                targetNode={tgt}
                                highlighted={hl}
                                dimmed={dim}
                            />
                        );
                    })}

                    {/* Nodes */}
                    {visibleNodes.map(node => {
                        const dim = selectedId !== null && !connectedIds.has(node.id);
                        return (
                            <GraphNode
                                key={node.id}
                                node={node}
                                selected={node.id === selectedId}
                                highlighted={highlightedIds.has(node.id)}
                                dimmed={dim}
                                onSelect={onSelect}
                                onDragStart={handleNodeDragStart}
                            />
                        );
                    })}
                </g>
            </svg>

            {/* Minimap */}
            <Minimap
                bounds={bounds}
                nodes={visibleNodes}
                viewport={viewport}
                canvasDims={dims}
                onViewport={onViewport}
            />
        </div>
    );
}

// ── Minimap ───────────────────────────────────────────────────────────────────

function Minimap({
    bounds, nodes, viewport, canvasDims, onViewport,
}: {
    bounds: { minX: number; minY: number; maxX: number; maxY: number };
    nodes: GNode[];
    viewport: Viewport;
    canvasDims: { w: number; h: number };
    onViewport: (vp: Viewport) => void;
}) {
    const [minimized, setMinimized] = useState(false);
    const W = 150;
    const H = 95;
    const bw = bounds.maxX - bounds.minX || 1;
    const bh = bounds.maxY - bounds.minY || 1;
    const scaleX = W / bw;
    const scaleY = H / bh;

    // Viewport rectangle in minimap space
    const vpX = (-viewport.x / viewport.scale - bounds.minX) * scaleX;
    const vpY = (-viewport.y / viewport.scale - bounds.minY) * scaleY;
    const vpW = (canvasDims.w / viewport.scale) * scaleX;
    const vpH = (canvasDims.h / viewport.scale) * scaleY;

    const handleMinimapClick = (e: React.MouseEvent<SVGSVGElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        // Convert click to world coords
        const wx = (mx / scaleX) + bounds.minX;
        const wy = (my / scaleY) + bounds.minY;
        onViewport({
            ...viewport,
            x: canvasDims.w / 2 - wx * viewport.scale,
            y: canvasDims.h / 2 - wy * viewport.scale,
        });
    };

    return (
        <div style={{
            position: 'absolute',
            bottom: 84, // Positioned safely above the Ask Copilot floating button
            right: 16,
            zIndex: 15,
            backgroundColor: 'var(--bg-card)',
            backdropFilter: 'blur(12px)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.18)',
            transition: 'all 0.15s ease',
        }}>
            {/* Header */}
            <div
                onClick={() => setMinimized(m => !m)}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    backgroundColor: 'var(--bg-elevated)',
                    borderBottom: minimized ? 'none' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    userSelect: 'none',
                }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />
                    <span style={{ fontSize: 8.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
                        Radar Nav
                    </span>
                </div>
                <span style={{ fontSize: 8.5, color: 'var(--text-muted)' }}>
                    {minimized ? '▸' : '▾'}
                </span>
            </div>

            {!minimized && (
                <svg width={W} height={H} style={{ display: 'block', cursor: 'crosshair' }} onClick={handleMinimapClick}>
                    <rect width={W} height={H} fill="var(--bg-primary)" />
                    {nodes.map(n => {
                        const cfg = NODE_CONFIG[n.type] ?? NODE_CONFIG.asset;
                        const mx = (n.x - bounds.minX) * scaleX;
                        const my = (n.y - bounds.minY) * scaleY;
                        return (
                            <circle
                                key={n.id}
                                cx={mx}
                                cy={my}
                                r={Math.max(2.5, cfg.radius * scaleX * 0.4)}
                                fill={cfg.color}
                                opacity={0.8}
                            />
                        );
                    })}
                    {/* Viewport rect */}
                    <rect
                        x={Math.max(0, vpX)}
                        y={Math.max(0, vpY)}
                        width={Math.max(10, Math.min(W, vpW))}
                        height={Math.max(8, Math.min(H, vpH))}
                        fill="rgba(124, 58, 237, 0.12)"
                        stroke="var(--accent-primary)"
                        strokeWidth={1.2}
                        rx={2}
                    />
                </svg>
            )}
        </div>
    );
}

// ── Coordinate helper ─────────────────────────────────────────────────────────

function clientToSvg(clientX: number, clientY: number, viewport: Viewport, svg: SVGSVGElement | null) {
    const rect = svg?.getBoundingClientRect();
    if (!rect) return { x: clientX, y: clientY };
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    return {
        x: (cx - viewport.x) / viewport.scale,
        y: (cy - viewport.y) / viewport.scale,
    };
}
