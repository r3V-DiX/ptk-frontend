'use client';
// useGraphData.ts — builds GraphData from the intelligence API
// Derives nodes and edges from AssetIntelligenceProfile for a given target.
// Also fetches all targets for multi-asset graphs.

import { useState, useEffect, useCallback } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { GraphData, GraphNode, GraphEdge, RiskLevel } from './types';
import type { AssetIntelligenceProfile } from '@/features/targets/intelligence/types';

// ── Layout helpers ────────────────────────────────────────────────────────────

function polarLayout(
    cx: number, cy: number, radius: number, count: number, startAngle = 0
): { x: number; y: number }[] {
    if (count === 0) return [];
    return Array.from({ length: count }, (_, i) => {
        const angle = startAngle + (i / count) * Math.PI * 2;
        return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
    });
}

// ── Build graph from intelligence profile ─────────────────────────────────────

export function buildGraphFromIntel(
    intel: AssetIntelligenceProfile,
    cx = 480, cy = 380
): GraphData {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];

    const { target, intelligence, risk, recent_scans, relationships } = intel;

    // ── Root asset node ───────────────────────────────────────────────────────
    const assetId = `asset:${target.id}`;
    const assetRisk: RiskLevel =
        risk.current_score >= 65 ? 'low'
        : risk.current_score >= 45 ? 'medium'
        : risk.current_score >= 20 ? 'high'
        : 'critical';

    nodes.push({
        id:       assetId,
        type:     'asset',
        label:    target.host,
        sublabel: target.name ?? target.type,
        risk:     assetRisk,
        x: cx, y: cy,
        meta: {
            kind:             'asset',
            targetId:         target.id,
            host:             target.host,
            type:             target.type,
            is_group:         target.is_group,
            score:            risk.current_score,
            open_findings:    risk.open_findings,
            last_scanned_at:  target.last_scanned_at,
            internet_exposed: intelligence.internet_exposed,
        },
    });

    // ── Ports ─────────────────────────────────────────────────────────────────
    const portPositions = polarLayout(cx, cy, 220, intelligence.open_ports.length, -Math.PI / 2);
    intelligence.open_ports.forEach((p, i) => {
        const portId = `port:${p.port}:${p.protocol}`;
        nodes.push({
            id: portId, type: 'port',
            label:    `${p.port}/${p.protocol}`,
            sublabel: p.service || undefined,
            risk:     p.high_risk ? 'high' : 'info',
            x: portPositions[i].x, y: portPositions[i].y,
            meta: {
                kind: 'port', port: p.port, protocol: p.protocol,
                service: p.service, ip: p.ip,
                high_risk: p.high_risk, first_seen: p.first_seen,
            },
        });
        edges.push({
            id: `e:${assetId}-${portId}`, source: assetId, target: portId,
            type: 'exposes_port', risk: p.high_risk ? 'high' : 'info',
        });
    });

    // ── Technologies ──────────────────────────────────────────────────────────
    // Classify into unique category buckets to avoid clutter
    const techPositions = polarLayout(cx, cy, 310, intelligence.tech_stack.length, Math.PI / 4);
    intelligence.tech_stack.forEach((t, i) => {
        const techId = `tech:${t.name.toLowerCase().replace(/\s+/g, '_')}`;
        if (nodes.find(n => n.id === techId)) return; // dedup
        nodes.push({
            id: techId, type: 'technology',
            label:    t.name,
            sublabel: t.version || undefined,
            risk:     'info',
            x: techPositions[i]?.x ?? cx + 310, y: techPositions[i]?.y ?? cy + i * 40,
            meta: {
                kind: 'technology', name: t.name, version: t.version,
                source: t.source, category: '', first_seen: t.first_seen,
            },
        });
        edges.push({
            id: `e:${assetId}-${techId}`, source: assetId, target: techId,
            type: 'uses_technology',
        });
    });

    // ── Subdomains ────────────────────────────────────────────────────────────
    const subPositions = polarLayout(cx, cy, 400, Math.min(intelligence.subdomains.length, 12), Math.PI);
    intelligence.subdomains.slice(0, 12).forEach((s, i) => {
        const subId = `subdomain:${s.host}`;
        nodes.push({
            id: subId, type: 'subdomain',
            label: s.host, risk: 'none',
            x: subPositions[i].x, y: subPositions[i].y,
            meta: {
                kind: 'subdomain', host: s.host, first_seen: s.first_seen,
                targetId: target.id,
            },
        });
        edges.push({
            id: `e:${assetId}-${subId}`, source: assetId, target: subId,
            type: 'has_subdomain',
        });
    });

    // ── Relationships (parent / children / siblings) ──────────────────────────
    if (relationships.parent) {
        const parentId = `asset:${relationships.parent.id}`;
        if (!nodes.find(n => n.id === parentId)) {
            nodes.push({
                id: parentId, type: 'asset',
                label: relationships.parent.name ?? relationships.parent.host,
                risk: 'none', x: cx, y: cy - 460,
                meta: {
                    kind: 'asset', targetId: relationships.parent.id,
                    host: relationships.parent.host,
                    type: '', is_group: true,
                    score: 0, open_findings: 0,
                    last_scanned_at: null, internet_exposed: false,
                },
            });
        }
        edges.push({
            id: `e:${parentId}-${assetId}`, source: parentId, target: assetId,
            type: 'child_of',
        });
    }

    // ── Recent scan node (most recent only, for context) ──────────────────────
    if (recent_scans.length > 0) {
        const latestScan = recent_scans[0];
        const scanId = `scan:${latestScan.id}`;
        nodes.push({
            id: scanId, type: 'scan',
            label: `Scan (${latestScan.status})`,
            sublabel: `${latestScan.findings_count} findings`,
            risk: 'none',
            x: cx + 120, y: cy + 460,
            meta: {
                kind: 'scan', scanId: latestScan.id,
                status: latestScan.status, tools: latestScan.tools,
                findings_count: latestScan.findings_count,
                started_at: latestScan.started_at,
            },
        });
        edges.push({
            id: `e:${assetId}-${scanId}`, source: assetId, target: scanId,
            type: 'scanned_by',
        });
    }

    return { nodes, edges };
}

// ── State ─────────────────────────────────────────────────────────────────────

interface State {
    data:    GraphData | null;
    loading: boolean;
    error:   string | null;
    intel:   AssetIntelligenceProfile | null;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useGraphData(targetId: string) {
    const [state, setState] = useState<State>({ data: null, loading: true, error: null, intel: null });

    const load = useCallback(() => {
        let cancelled = false;
        ptkClient.get(`/api/v1/targets/${targetId}/intelligence`)
            .then(r => {
                if (cancelled) return;
                const intel: AssetIntelligenceProfile = r.data?.data ?? r.data;
                const data = buildGraphFromIntel(intel);
                setState({ data, loading: false, error: null, intel });
            })
            .catch(() => {
                if (!cancelled) setState({ data: null, loading: false, error: 'Failed to load graph data', intel: null });
            });
        return () => { cancelled = true; };
    }, [targetId]);

    useEffect(() => load(), [load]);

    return { ...state, refetch: load };
}

// ── Multi-target graph hook ───────────────────────────────────────────────────

export interface TargetSummary {
    id:   string;
    host: string;
    name: string | null;
    stats?: { score: number; open_findings: number };
}

export function useAllTargetsGraph() {
    const [targets,  setTargets]  = useState<TargetSummary[]>([]);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        ptkClient.get('/api/v1/targets/', { params: { limit: 200 } })
            .then(r => {
                if (cancelled) return;
                const items: TargetSummary[] = r.data?.items ?? r.data ?? [];
                setTargets(items);
                setLoading(false);
            })
            .catch(() => {
                if (!cancelled) { setError('Failed to load targets'); setLoading(false); }
            });
        return () => { cancelled = true; };
    }, []);

    return { targets, loading, error };
}
