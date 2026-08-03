'use client';
// GraphDetailPanel.tsx — Right drawer showing selected node metadata
// Reuses FindingInvestigation for finding nodes. Shows structured data for all others.

import React from 'react';
import Link from 'next/link';
import { X, ExternalLink, ChevronRight, AlertTriangle, Wifi, Layers, Globe, ScanLine } from 'lucide-react';
import type { GraphNode, AssetMeta, PortMeta, TechMeta, FindingMeta, SubdomainMeta, ScanMeta } from './types';
import { RISK_COLORS, NODE_CONFIG } from './types';
import { timeAgo } from '@/lib/utils/time';

interface Props {
    node:     GraphNode | null;
    onClose:  () => void;
    neighbors: GraphNode[];
}

// ── Section helpers ───────────────────────────────────────────────────────────

function PanelRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>{label}</span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'right', fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)', wordBreak: 'break-all' }}>{value}</span>
        </div>
    );
}

function SectionHdr({ label }: { label: string }) {
    return (
        <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '14px 0 6px' }}>{label}</p>
    );
}

// ── Per-type content ──────────────────────────────────────────────────────────

function AssetContent({ meta }: { meta: AssetMeta }) {
    return (
        <>
            <PanelRow label="Host" value={meta.host} mono />
            <PanelRow label="Type" value={meta.type || 'host'} />
            <PanelRow label="Risk Score" value={meta.score !== null ? `${Math.round(meta.score)}/100` : '—'} />
            <PanelRow label="Open Findings" value={meta.open_findings} />
            <PanelRow label="Last Scanned" value={meta.last_scanned_at ? timeAgo(meta.last_scanned_at) : 'Never'} />
            <PanelRow label="Internet Exposed" value={meta.internet_exposed ? '⚠ Yes' : 'No'} />
            <SectionHdr label="Actions" />
            <Link
                href={`/dashboard/targets/${meta.targetId}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>
                Asset Intelligence <ExternalLink size={10} />
            </Link>
            &nbsp;&nbsp;
            <Link
                href={`/dashboard/targets/${meta.targetId}?tab=findings`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)', textDecoration: 'none' }}>
                View Findings <ChevronRight size={10} />
            </Link>
        </>
    );
}

function PortContent({ meta }: { meta: PortMeta }) {
    return (
        <>
            <PanelRow label="Port" value={`${meta.port}/${meta.protocol}`} mono />
            <PanelRow label="Service" value={meta.service || '—'} />
            <PanelRow label="IP Address" value={meta.ip || '—'} mono />
            <PanelRow label="High Risk" value={meta.high_risk ? '⚠ Yes' : 'No'} />
            <PanelRow label="First Seen" value={timeAgo(meta.first_seen)} />
            {meta.high_risk && (
                <div style={{ marginTop: 10, padding: '8px 10px', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--sev-high-text)' }}>
                    <AlertTriangle size={10} style={{ display: 'inline', marginRight: 4 }} />
                    This port is commonly exploited. Ensure service is patched and access is restricted.
                </div>
            )}
        </>
    );
}

function TechContent({ meta }: { meta: TechMeta }) {
    return (
        <>
            <PanelRow label="Technology" value={meta.name} />
            <PanelRow label="Version" value={meta.version || 'Unknown'} mono />
            <PanelRow label="Detected by" value={meta.source} mono />
            <PanelRow label="First Seen" value={timeAgo(meta.first_seen)} />
        </>
    );
}

function FindingContent({ meta }: { meta: FindingMeta }) {
    const sevColor = RISK_COLORS[meta.severity as keyof typeof RISK_COLORS] ?? 'var(--text-muted)';
    return (
        <>
            <div style={{ padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, backgroundColor: `${sevColor}18`, border: `1px solid ${sevColor}40`, color: sevColor, fontWeight: 700, textTransform: 'uppercase' as const }}>
                    {meta.severity}
                </span>
            </div>
            <PanelRow label="Status" value={meta.status} />
            <PanelRow label="Tool" value={meta.tool} mono />
            {meta.cvss_score != null && <PanelRow label="CVSS" value={meta.cvss_score.toFixed(1)} mono />}
            {meta.cve_id && <PanelRow label="CVE" value={meta.cve_id} mono />}
            <PanelRow label="Detected" value={timeAgo(meta.created_at)} />
            <SectionHdr label="Actions" />
            <Link
                href={`/dashboard/findings/${meta.findingId}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>
                Investigate <ExternalLink size={10} />
            </Link>
        </>
    );
}

function SubdomainContent({ meta }: { meta: SubdomainMeta }) {
    return (
        <>
            <PanelRow label="Host" value={meta.host} mono />
            <PanelRow label="First Seen" value={timeAgo(meta.first_seen)} />
            {meta.targetId && (
                <>
                    <SectionHdr label="Actions" />
                    <Link
                        href={`/dashboard/scans/new?target=${encodeURIComponent(meta.host)}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>
                        Scan this subdomain <ExternalLink size={10} />
                    </Link>
                </>
            )}
        </>
    );
}

function ScanContent({ meta }: { meta: ScanMeta }) {
    const STATUS_COLOR: Record<string, string> = {
        completed: 'var(--status-success)', failed: 'var(--sev-critical-text)',
        running: 'var(--accent-primary)', queued: 'var(--text-muted)',
    };
    return (
        <>
            <PanelRow label="Status" value={<span style={{ color: STATUS_COLOR[meta.status] ?? 'var(--text-muted)', fontWeight: 600 }}>{meta.status}</span>} />
            <PanelRow label="Findings" value={meta.findings_count} />
            <PanelRow label="Tools" value={meta.tools.join(', ')} mono />
            <PanelRow label="Started" value={meta.started_at ? timeAgo(meta.started_at) : '—'} />
            <SectionHdr label="Actions" />
            <Link
                href={`/dashboard/scans/${meta.scanId}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>
                Open Scan Center <ExternalLink size={10} />
            </Link>
        </>
    );
}

// ── Neighbors list ────────────────────────────────────────────────────────────

const TYPE_ICONS: Record<string, React.ReactNode> = {
    asset:      <ScanLine size={10} />,
    port:       <Wifi size={10} />,
    technology: <Layers size={10} />,
    subdomain:  <Globe size={10} />,
    finding:    <AlertTriangle size={10} />,
};

function NeighborList({ nodes }: { nodes: GraphNode[] }) {
    if (!nodes.length) return null;
    return (
        <div style={{ marginTop: 6 }}>
            {nodes.slice(0, 8).map(n => {
                const cfg = NODE_CONFIG[n.type];
                return (
                    <div key={n.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                        <span style={{ color: cfg.color, flexShrink: 0 }}>{TYPE_ICONS[n.type] ?? cfg.icon}</span>
                        <span style={{ flex: 1, fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.label}</span>
                        <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{n.type}</span>
                    </div>
                );
            })}
            {nodes.length > 8 && <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '4px 0 0', textAlign: 'right' }}>+{nodes.length - 8} more</p>}
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function GraphDetailPanel({ node, onClose, neighbors }: Props) {
    if (!node) return null;

    const cfg = NODE_CONFIG[node.type];

    return (
        <div style={{
            position: 'absolute', top: 0, right: 0, bottom: 0, width: 300,
            backgroundColor: 'var(--bg-card)',
            borderLeft: '1px solid var(--border-default)',
            display: 'flex', flexDirection: 'column',
            boxShadow: '-4px 0 16px rgba(0,0,0,0.12)',
            animation: 'ptk-slide-up 200ms ease-out both',
            zIndex: 20,
        }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <span style={{ fontSize: 16, color: cfg.color, flexShrink: 0 }}>{cfg.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {node.label}
                    </div>
                    <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginTop: 1 }}>
                        {node.type}
                    </div>
                </div>
                {node.risk !== 'none' && node.risk !== 'info' && (
                    <span style={{ fontSize: 8, fontWeight: 700, padding: '2px 5px', borderRadius: 3, backgroundColor: `${RISK_COLORS[node.risk]}18`, border: `1px solid ${RISK_COLORS[node.risk]}40`, color: RISK_COLORS[node.risk], textTransform: 'uppercase' as const }}>
                        {node.risk}
                    </span>
                )}
                <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex', flexShrink: 0 }}>
                    <X size={14} />
                </button>
            </div>

            {/* Scrollable content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
                {node.meta.kind === 'asset'      && <AssetContent    meta={node.meta} />}
                {node.meta.kind === 'port'       && <PortContent     meta={node.meta} />}
                {node.meta.kind === 'technology' && <TechContent     meta={node.meta} />}
                {node.meta.kind === 'finding'    && <FindingContent  meta={node.meta} />}
                {node.meta.kind === 'subdomain'  && <SubdomainContent meta={node.meta} />}
                {node.meta.kind === 'scan'       && <ScanContent     meta={node.meta} />}

                {/* Connections */}
                {neighbors.length > 0 && (
                    <>
                        <SectionHdr label={`Connected (${neighbors.length})`} />
                        <NeighborList nodes={neighbors} />
                    </>
                )}
            </div>
        </div>
    );
}
