'use client';
// GraphDetailPanel.tsx — Modern slide-over drawer for selected node intelligence

import React from 'react';
import Link from 'next/link';
import { X, ExternalLink, ChevronRight, AlertTriangle, Wifi, Layers, Globe, ScanLine, ArrowRight } from 'lucide-react';
import type { GraphNode, AssetMeta, PortMeta, TechMeta, FindingMeta, SubdomainMeta, ScanMeta } from './types';
import { RISK_COLORS, NODE_CONFIG } from './types';
import { timeAgo } from '@/lib/utils/time';
import { getToolDisplayName } from '@/lib/config/tools';

interface Props {
    node:     GraphNode | null;
    onClose:  () => void;
    neighbors: GraphNode[];
}

function PanelRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
    return (
        <div className="flex items-start justify-between gap-3 py-2 border-b border-[var(--border-subtle)] text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0 mt-0.5">{label}</span>
            <span className={`text-right text-[var(--text-secondary)] font-medium break-all ${mono ? 'font-mono text-[11px]' : ''}`}>{value}</span>
        </div>
    );
}

function SectionHdr({ label }: { label: string }) {
    return (
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mt-4 mb-2">
            {label}
        </span>
    );
}

function AssetContent({ meta }: { meta: AssetMeta }) {
    return (
        <div className="flex flex-col">
            <PanelRow label="Host" value={meta.host} mono />
            <PanelRow label="Type" value={meta.type || 'host'} />
            <PanelRow label="Risk Score" value={meta.score !== null ? `${Math.round(meta.score)}/100` : '—'} />
            <PanelRow label="Open Findings" value={meta.open_findings} />
            <PanelRow label="Last Scanned" value={meta.last_scanned_at ? timeAgo(meta.last_scanned_at) : 'Never'} />
            <PanelRow label="Exposed" value={meta.internet_exposed ? '⚠ Yes' : 'No'} />
            
            <SectionHdr label="Quick Actions" />
            <div className="flex flex-col gap-2 mt-1">
                <Link
                    href={`/dashboard/targets/${meta.targetId}`}
                    className="inline-flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] transition-all no-underline shadow-2xs"
                >
                    <span>Asset Intelligence</span>
                    <ExternalLink size={12} className="text-[var(--accent-primary)]" />
                </Link>
                <Link
                    href={`/dashboard/targets/${meta.targetId}?tab=findings`}
                    className="inline-flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all no-underline shadow-2xs"
                >
                    <span>View All Findings</span>
                    <ChevronRight size={12} />
                </Link>
            </div>
        </div>
    );
}

function PortContent({ meta }: { meta: PortMeta }) {
    return (
        <div className="flex flex-col">
            <PanelRow label="Port" value={`${meta.port}/${meta.protocol}`} mono />
            <PanelRow label="Service" value={meta.service || '—'} />
            <PanelRow label="IP Address" value={meta.ip || '—'} mono />
            <PanelRow label="High Risk" value={meta.high_risk ? '⚠ Yes' : 'No'} />
            <PanelRow label="First Seen" value={timeAgo(meta.first_seen)} />
            {meta.high_risk && (
                <div className="mt-3 p-3 rounded-xl bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] text-xs text-[var(--sev-high-text)] flex items-start gap-2 shadow-2xs font-medium">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <span>This port is commonly exposed. Ensure access is gated behind a VPN or firewall.</span>
                </div>
            )}
        </div>
    );
}

function TechContent({ meta }: { meta: TechMeta }) {
    return (
        <div className="flex flex-col">
            <PanelRow label="Technology" value={meta.name} />
            <PanelRow label="Version" value={meta.version || 'Unknown'} mono />
            <PanelRow label="Detected by" value={getToolDisplayName(meta.source)} mono />
            <PanelRow label="First Seen" value={timeAgo(meta.first_seen)} />
        </div>
    );
}

function FindingContent({ meta }: { meta: FindingMeta }) {
    const sevColor = RISK_COLORS[meta.severity as keyof typeof RISK_COLORS] ?? 'var(--text-muted)';
    return (
        <div className="flex flex-col">
            <div className="py-2.5 border-b border-[var(--border-subtle)]">
                <span
                    className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                    style={{
                        backgroundColor: `${sevColor}15`,
                        border: `1px solid ${sevColor}35`,
                        color: sevColor,
                    }}
                >
                    {meta.severity}
                </span>
            </div>
            <PanelRow label="Status" value={meta.status} />
            <PanelRow label="Tool" value={getToolDisplayName(meta.tool)} mono />
            {meta.cvss_score != null && <PanelRow label="CVSS Score" value={meta.cvss_score.toFixed(1)} mono />}
            {meta.cve_id && <PanelRow label="CVE Identifier" value={meta.cve_id} mono />}
            <PanelRow label="Detected" value={timeAgo(meta.created_at)} />
            
            <SectionHdr label="Actions" />
            <Link
                href={`/dashboard/findings/${meta.findingId}`}
                className="inline-flex items-center justify-between p-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs mt-1"
            >
                <span>Investigate Flaw</span>
                <ArrowRight size={12} />
            </Link>
        </div>
    );
}

function SubdomainContent({ meta }: { meta: SubdomainMeta }) {
    return (
        <div className="flex flex-col">
            <PanelRow label="Host" value={meta.host} mono />
            <PanelRow label="First Seen" value={timeAgo(meta.first_seen)} />
            {meta.targetId && (
                <div className="mt-3">
                    <SectionHdr label="Actions" />
                    <Link
                        href={`/dashboard/scans/new?target=${encodeURIComponent(meta.host)}`}
                        className="inline-flex items-center justify-between w-full p-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                    >
                        <span>Scan This Subdomain</span>
                        <ExternalLink size={12} />
                    </Link>
                </div>
            )}
        </div>
    );
}

function ScanContent({ meta }: { meta: ScanMeta }) {
    const STATUS_COLOR: Record<string, string> = {
        completed: 'var(--status-success)', failed: 'var(--sev-critical-text)',
        running: 'var(--accent-primary)', queued: 'var(--text-muted)',
    };
    return (
        <div className="flex flex-col">
            <PanelRow label="Status" value={<span style={{ color: STATUS_COLOR[meta.status] ?? 'var(--text-muted)', fontWeight: 700 }}>{meta.status}</span>} />
            <PanelRow label="Findings" value={meta.findings_count} />
            <PanelRow label="Modules" value={meta.tools.map(t => getToolDisplayName(t)).join(', ')} mono />
            <PanelRow label="Started" value={meta.started_at ? timeAgo(meta.started_at) : '—'} />
            <SectionHdr label="Actions" />
            <Link
                href={`/dashboard/scans/${meta.scanId}`}
                className="inline-flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all no-underline shadow-2xs mt-1"
            >
                <span>Open Scan Details</span>
                <ChevronRight size={12} />
            </Link>
        </div>
    );
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
    asset:      <ScanLine size={12} />,
    port:       <Wifi size={12} />,
    technology: <Layers size={12} />,
    subdomain:  <Globe size={12} />,
    finding:    <AlertTriangle size={12} />,
};

function NeighborList({ nodes }: { nodes: GraphNode[] }) {
    if (!nodes.length) return null;
    return (
        <div className="flex flex-col gap-1.5 mt-2">
            {nodes.slice(0, 8).map(n => {
                const cfg = NODE_CONFIG[n.type];
                return (
                    <div key={n.id} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] text-xs">
                        <span style={{ color: cfg.color }} className="shrink-0">{TYPE_ICONS[n.type] ?? cfg.icon}</span>
                        <span className="flex-1 font-mono text-[11px] text-[var(--text-primary)] truncate">{n.label}</span>
                        <span className="text-[10px] uppercase font-mono font-bold text-[var(--text-muted)]">{n.type}</span>
                    </div>
                );
            })}
            {nodes.length > 8 && (
                <span className="text-[11px] text-[var(--text-muted)] font-mono text-right mt-1 block">
                    +{nodes.length - 8} additional links
                </span>
            )}
        </div>
    );
}

export function GraphDetailPanel({ node, onClose, neighbors }: Props) {
    if (!node) return null;

    const cfg = NODE_CONFIG[node.type];

    return (
        <div className="absolute top-0 right-0 bottom-0 w-80 bg-[var(--bg-card)] border-l border-[var(--border-default)] flex flex-col shadow-xl z-20 animate-slideLeft">
            {/* Header */}
            <div className="flex items-center gap-3 p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50">
                <span className="text-lg shrink-0" style={{ color: cfg.color }}>{cfg.icon}</span>
                <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-mono font-bold text-[var(--text-primary)] truncate m-0">
                        {node.label}
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mt-0.5 block">
                        {node.type}
                    </span>
                </div>
                {node.risk !== 'none' && node.risk !== 'info' && (
                    <span
                        className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded"
                        style={{
                            backgroundColor: `${RISK_COLORS[node.risk]}15`,
                            border: `1px solid ${RISK_COLORS[node.risk]}40`,
                            color: RISK_COLORS[node.risk],
                        }}
                    >
                        {node.risk}
                    </span>
                )}
                <button
                    type="button"
                    onClick={onClose}
                    className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition-colors cursor-pointer"
                >
                    <X size={15} />
                </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                {node.meta.kind === 'asset'      && <AssetContent     meta={node.meta} />}
                {node.meta.kind === 'port'       && <PortContent      meta={node.meta} />}
                {node.meta.kind === 'technology' && <TechContent      meta={node.meta} />}
                {node.meta.kind === 'finding'    && <FindingContent   meta={node.meta} />}
                {node.meta.kind === 'subdomain'  && <SubdomainContent meta={node.meta} />}
                {node.meta.kind === 'scan'       && <ScanContent      meta={node.meta} />}

                {/* Connections */}
                {neighbors.length > 0 && (
                    <div className="mt-2">
                        <SectionHdr label={`Connected Nodes (${neighbors.length})`} />
                        <NeighborList nodes={neighbors} />
                    </div>
                )}
            </div>
        </div>
    );
}
