'use client';
// useGraphData.ts — builds GraphData from the intelligence API

import { useState, useEffect, useCallback } from 'react';
import { ptkClient } from '@/lib/api/client';
import { targetsAPI } from '@/features/targets/services/targets.service';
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

// Severity → risk level mapping
const SEV_TO_RISK: Record<string, RiskLevel> = {
    critical: 'critical', high: 'high', medium: 'medium', low: 'low', info: 'info',
};

// ── Build graph from intelligence profile ─────────────────────────────────────

export function buildGraphFromIntel(
    intel: AssetIntelligenceProfile,
    cx = 500, cy = 400
): GraphData {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];

    const { target, intelligence, risk, recent_scans, relationships } = intel;
    const topFindings: any[] = (intel as any).top_findings ?? [];

    // ── Root asset node ───────────────────────────────────────────────────────
    const assetId = `asset:${target.id}`;

    // Risk from worst open finding severity (not score — score is inverted)
    const openBySev = (risk as any).open_by_severity ?? {};
    const assetRisk: RiskLevel =
        (openBySev.critical ?? 0) > 0 ? 'critical'
        : (openBySev.high    ?? 0) > 0 ? 'high'
        : (openBySev.medium  ?? 0) > 0 ? 'medium'
        : (openBySev.low     ?? 0) > 0 ? 'low'
        : 'info';

    nodes.push({
        id: assetId, type: 'asset',
        label:    target.host,
        sublabel: target.name ?? target.type,
        risk:     assetRisk,
        x: cx, y: cy,
        meta: {
            kind: 'asset', targetId: target.id, host: target.host,
            type: target.type, is_group: target.is_group,
            score: risk.current_score, open_findings: risk.open_findings,
            last_scanned_at: target.last_scanned_at,
            internet_exposed: intelligence.internet_exposed,
        },
    });

    // ── Findings (inner ring — most visible, top/sides of graph) ───────────
    const findingRadius = topFindings.length > 5 ? 260 : 220;
    const findingPositions = polarLayout(cx, cy, findingRadius, topFindings.length, -Math.PI / 2);
    topFindings.forEach((f, i) => {
        const fId   = `finding:${f.id}`;
        const fRisk = SEV_TO_RISK[f.severity] ?? 'info';
        nodes.push({
            id: fId, type: 'finding',
            label:    f.title.length > 32 ? f.title.slice(0, 31) + '…' : f.title,
            sublabel: f.severity.toUpperCase(),
            risk:     fRisk,
            x: findingPositions[i].x, y: findingPositions[i].y,
            meta: {
                kind: 'finding', findingId: f.id, title: f.title,
                severity: f.severity, status: f.status, tool: f.tool,
                cvss_score: f.cvss_score, cve_id: f.cve_id, created_at: f.created_at,
            },
        });
        edges.push({
            id: `e:${assetId}-${fId}`, source: assetId, target: fId,
            type: 'has_finding', risk: fRisk,
        });

        // ── CVE child node (one ring further out, same angle) ─────────────
        if (f.cve_id) {
            const cveId  = `cve:${f.cve_id}`;
            const angle  = -Math.PI / 2 + (i / Math.max(topFindings.length, 1)) * Math.PI * 2;
            const cveX   = cx + Math.cos(angle) * (findingRadius + 110);
            const cveY   = cy + Math.sin(angle) * (findingRadius + 110);
            if (!nodes.find(n => n.id === cveId)) {
                nodes.push({
                    id: cveId, type: 'cve',
                    label:    f.cve_id,
                    sublabel: f.cvss_score != null ? `CVSS ${f.cvss_score.toFixed(1)}` : undefined,
                    risk:     fRisk,
                    x: cveX, y: cveY,
                    meta: { kind: 'cve', cve_id: f.cve_id, cvss_score: f.cvss_score },
                });
            }
            edges.push({
                id: `e:${fId}-${cveId}`, source: fId, target: cveId,
                type: 'references_cve', risk: fRisk,
            });
        }
    });

    // ── IPs + Ports (right/lower-right sector) ────────────────────────────────
    // Group ports by IP address; ports with no IP connect directly to asset
    const ipMap = new Map<string, typeof intelligence.open_ports>();
    const portsNoIp: typeof intelligence.open_ports = [];

    intelligence.open_ports.forEach(p => {
        if (p.ip) {
            if (!ipMap.has(p.ip)) ipMap.set(p.ip, []);
            ipMap.get(p.ip)!.push(p);
        } else {
            portsNoIp.push(p);
        }
    });

    const uniqueIps = Array.from(ipMap.keys()).slice(0, 6);
    const ipPositions = polarLayout(cx, cy, 235, uniqueIps.length, Math.PI * 0.1);

    uniqueIps.forEach((ip, i) => {
        const ipId    = `ip:${ip}`;
        const ipPorts = (ipMap.get(ip) ?? []).slice(0, 6);
        const hasHigh = ipPorts.some(p => p.high_risk);

        nodes.push({
            id: ipId, type: 'ip',
            label:    ip,
            sublabel: `${ipPorts.length} port${ipPorts.length !== 1 ? 's' : ''}`,
            risk:     hasHigh ? 'high' : 'info',
            x: ipPositions[i].x, y: ipPositions[i].y,
            meta: { kind: 'ip', address: ip, ports: ipPorts.map(p => p.port) },
        });
        edges.push({
            id: `e:${assetId}-${ipId}`, source: assetId, target: ipId,
            type: 'resolves_to',
        });

        // Ports orbit their parent IP node
        const portPos = polarLayout(ipPositions[i].x, ipPositions[i].y, 95, ipPorts.length, -Math.PI / 2);
        ipPorts.forEach((p, j) => {
            const portId = `port:${p.port}:${p.protocol}`;
            if (!nodes.find(n => n.id === portId)) {
                nodes.push({
                    id: portId, type: 'port',
                    label:    `${p.port}/${p.protocol}`,
                    sublabel: p.service || undefined,
                    risk:     p.high_risk ? 'high' : 'info',
                    x: portPos[j].x, y: portPos[j].y,
                    meta: {
                        kind: 'port', port: p.port, protocol: p.protocol,
                        service: p.service, ip: p.ip,
                        high_risk: p.high_risk, first_seen: p.first_seen,
                    },
                });
            }
            edges.push({
                id: `e:${ipId}-${portId}`, source: ipId, target: portId,
                type: 'exposes_port', risk: p.high_risk ? 'high' : 'info',
            });
        });
    });

    // Ports without an IP connect directly to asset
    const noIpPos = polarLayout(cx, cy, 250, portsNoIp.length, -Math.PI * 0.6);
    portsNoIp.forEach((p, i) => {
        const portId = `port:${p.port}:${p.protocol}`;
        if (!nodes.find(n => n.id === portId)) {
            nodes.push({
                id: portId, type: 'port',
                label:    `${p.port}/${p.protocol}`,
                sublabel: p.service || undefined,
                risk:     p.high_risk ? 'high' : 'info',
                x: noIpPos[i].x, y: noIpPos[i].y,
                meta: {
                    kind: 'port', port: p.port, protocol: p.protocol,
                    service: p.service, ip: p.ip,
                    high_risk: p.high_risk, first_seen: p.first_seen,
                },
            });
        }
        edges.push({
            id: `e:${assetId}-${portId}`, source: assetId, target: portId,
            type: 'exposes_port', risk: p.high_risk ? 'high' : 'info',
        });
    });

    // ── Technologies (bottom-right sector) ───────────────────────────────────
    const techPositions = polarLayout(cx, cy, 340, intelligence.tech_stack.length, Math.PI * 0.55);
    intelligence.tech_stack.forEach((t, i) => {
        const techId = `tech:${t.name.toLowerCase().replace(/\s+/g, '_')}`;
        if (nodes.find(n => n.id === techId)) return;
        nodes.push({
            id: techId, type: 'technology',
            label:    t.name,
            sublabel: t.version || undefined,
            risk:     'info',
            x: techPositions[i]?.x ?? cx + 340, y: techPositions[i]?.y ?? cy + i * 40,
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

    // ── Subdomains (left/upper-left sector) ──────────────────────────────────
    const subPositions = polarLayout(cx, cy, 420, Math.min(intelligence.subdomains.length, 12), -Math.PI * 0.85);
    intelligence.subdomains.slice(0, 12).forEach((s, i) => {
        const subId = `subdomain:${s.host}`;
        nodes.push({
            id: subId, type: 'subdomain',
            label: s.host, risk: 'none',
            x: subPositions[i].x, y: subPositions[i].y,
            meta: { kind: 'subdomain', host: s.host, first_seen: s.first_seen, targetId: target.id },
        });
        edges.push({
            id: `e:${assetId}-${subId}`, source: assetId, target: subId,
            type: 'has_subdomain',
        });
    });

    // ── Parent relationship ───────────────────────────────────────────────────
    if (relationships.parent) {
        const parentId = `asset:${relationships.parent.id}`;
        if (!nodes.find(n => n.id === parentId)) {
            nodes.push({
                id: parentId, type: 'asset',
                label: relationships.parent.name ?? relationships.parent.host,
                risk: 'none', x: cx, y: cy - 520,
                meta: {
                    kind: 'asset', targetId: relationships.parent.id,
                    host: relationships.parent.host, type: '', is_group: true,
                    score: 0, open_findings: 0, last_scanned_at: null, internet_exposed: false,
                },
            });
        }
        edges.push({
            id: `e:${parentId}-${assetId}`, source: parentId, target: assetId,
            type: 'child_of',
        });
    }

    // ── Latest scan node ──────────────────────────────────────────────────────
    if (recent_scans.length > 0) {
        const latestScan = recent_scans[0];
        const scanId = `scan:${latestScan.id}`;
        nodes.push({
            id: scanId, type: 'scan',
            label:    `Scan (${latestScan.status})`,
            sublabel: `${latestScan.findings_count} findings`,
            risk:     'none',
            x: cx - 200, y: cy + 500,
            meta: {
                kind: 'scan', scanId: latestScan.id, status: latestScan.status,
                tools: latestScan.tools, findings_count: latestScan.findings_count,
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

// ── Fit viewport to node bounds ───────────────────────────────────────────────

export function fitViewport(
    nodes: GraphNode[],
    canvasW: number,
    canvasH: number,
    padding = 80
): { x: number; y: number; scale: number } {
    if (!nodes.length) return { x: 0, y: 0, scale: 1 };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(n => {
        minX = Math.min(minX, n.x - 50);
        minY = Math.min(minY, n.y - 50);
        maxX = Math.max(maxX, n.x + 50);
        maxY = Math.max(maxY, n.y + 50);
    });
    const bw = maxX - minX + padding * 2;
    const bh = maxY - minY + padding * 2;
    const scale = Math.min(
        canvasW / bw,
        canvasH / bh,
        1.2  // never zoom in past 120%
    );
    const x = (canvasW - (maxX + minX) * scale) / 2;
    const y = (canvasH - (maxY + minY) * scale) / 2;
    return { x, y, scale };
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
        targetsAPI.getIntelligence(targetId)
            .then(intel => {
                if (cancelled) return;
                const data = buildGraphFromIntel(intel);
                setState({ data, loading: false, error: null, intel });
            })
            .catch((err: any) => {
                if (cancelled) return;
                const status = err?.error?.status_code ?? err?.response?.status ?? 0;
                const msg = status === 403
                    ? 'Threat Graph is not enabled on your plan.'
                    : 'Failed to load graph data';
                setState({ data: null, loading: false, error: msg, intel: null });
            });
        return () => { cancelled = true; };
    }, [targetId]);

    useEffect(() => load(), [load]);

    return { ...state, refetch: load };
}

// Re-export multi-target hook so callers can import from one place
export { useAllTargetsGraph, type TargetSummary } from './useTargetsGraph';
