// src/features/graph/types.ts
// Core relationship model for the Threat Exposure Graph.
// Nodes represent all security entities; edges represent their relationships.
// Future modules (attack surface, compliance, threat intel) extend NodeType/EdgeType.

// ── Node types ────────────────────────────────────────────────────────────────

export type NodeType =
    | 'asset'
    | 'subdomain'
    | 'ip'
    | 'port'
    | 'technology'
    | 'finding'
    | 'cve'
    | 'service'
    | 'scan';

// ── Edge types ────────────────────────────────────────────────────────────────

export type EdgeType =
    | 'has_subdomain'
    | 'resolves_to'
    | 'exposes_port'
    | 'runs_service'
    | 'uses_technology'
    | 'has_finding'
    | 'references_cve'
    | 'child_of'
    | 'scanned_by'
    | 'related_to';

// ── Risk levels ───────────────────────────────────────────────────────────────

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'none';

// ── Graph node ────────────────────────────────────────────────────────────────

export interface GraphNode {
    id:          string;
    type:        NodeType;
    label:       string;
    sublabel?:   string;
    risk:        RiskLevel;
    // Layout position (set by layout engine, updated on drag)
    x:           number;
    y:           number;
    // Metadata for detail panel and linking
    meta:        NodeMeta;
    // UI state
    collapsed?:  boolean;
    highlighted?: boolean;
    pinned?:     boolean;
}

// ── Node metadata union ───────────────────────────────────────────────────────

export type NodeMeta =
    | AssetMeta
    | PortMeta
    | TechMeta
    | FindingMeta
    | CveMeta
    | ServiceMeta
    | SubdomainMeta
    | IpMeta
    | ScanMeta
    | GenericMeta;

export interface AssetMeta {
    kind:           'asset';
    targetId:       string;
    host:           string;
    type:           string;
    is_group:       boolean;
    score:          number;
    open_findings:  number;
    last_scanned_at: string | null;
    internet_exposed: boolean;
}

export interface PortMeta {
    kind:      'port';
    port:      number;
    protocol:  string;
    service:   string;
    ip:        string;
    high_risk: boolean;
    first_seen: string;
}

export interface TechMeta {
    kind:      'technology';
    name:      string;
    version:   string;
    source:    string;
    category:  string;
    first_seen: string;
}

export interface FindingMeta {
    kind:        'finding';
    findingId:   string;
    title:       string;
    severity:    string;
    status:      string;
    tool:        string;
    cvss_score:  number | null;
    cve_id:      string | null;
    created_at:  string;
}

export interface CveMeta {
    kind:       'cve';
    cve_id:     string;
    cvss_score: number | null;
    description?: string;
}

export interface ServiceMeta {
    kind:    'service';
    name:    string;
    version?: string;
    port:    number;
}

export interface SubdomainMeta {
    kind:       'subdomain';
    host:       string;
    first_seen: string;
    targetId?:  string;
}

export interface IpMeta {
    kind: 'ip';
    address: string;
    ports: number[];
}

export interface ScanMeta {
    kind:           'scan';
    scanId:         string;
    status:         string;
    tools:          string[];
    findings_count: number;
    started_at:     string | null;
}

export interface GenericMeta {
    kind:  'generic';
    [key: string]: unknown;
}

// ── Graph edge ────────────────────────────────────────────────────────────────

export interface GraphEdge {
    id:         string;
    source:     string;   // node id
    target:     string;   // node id
    type:       EdgeType;
    label?:     string;
    risk?:      RiskLevel;
    highlighted?: boolean;
}

// ── Graph state ───────────────────────────────────────────────────────────────

export interface GraphData {
    nodes: GraphNode[];
    edges: GraphEdge[];
}

// ── Filter state ──────────────────────────────────────────────────────────────

export interface GraphFilter {
    showTypes:   NodeType[];
    riskLevels:  RiskLevel[];
    searchQuery: string;
    highlightRiskPaths: boolean;
}

export const DEFAULT_FILTER: GraphFilter = {
    showTypes:          ['asset', 'subdomain', 'ip', 'port', 'technology', 'finding'],
    riskLevels:         ['critical', 'high', 'medium', 'low', 'info', 'none'],
    searchQuery:        '',
    highlightRiskPaths: false,
};

// ── Viewport state ────────────────────────────────────────────────────────────

export interface Viewport {
    x:     number;  // pan offset x
    y:     number;  // pan offset y
    scale: number;  // zoom scale (0.1 – 3)
}

export const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, scale: 1 };

// ── Risk path ─────────────────────────────────────────────────────────────────

export interface RiskPath {
    id:           string;
    label:        string;
    nodeIds:      string[];
    cumulativeRisk: RiskLevel;
    findingCount: number;
}

// ── Node type visual config ───────────────────────────────────────────────────

export const NODE_CONFIG: Record<NodeType, {
    color: string; bg: string; border: string; radius: number; icon: string;
}> = {
    asset:       { color: '#6366F1', bg: 'rgba(99,102,241,0.15)',  border: 'rgba(99,102,241,0.50)',  radius: 32, icon: '⬡' },
    subdomain:   { color: '#3B82F6', bg: 'rgba(59,130,246,0.12)',  border: 'rgba(59,130,246,0.40)',  radius: 24, icon: '◈' },
    ip:          { color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)',  border: 'rgba(139,92,246,0.40)',  radius: 20, icon: '⬢' },
    port:        { color: '#EA580C', bg: 'rgba(234,88,12,0.12)',   border: 'rgba(234,88,12,0.40)',   radius: 18, icon: '◌' },
    technology:  { color: '#06B6D4', bg: 'rgba(6,182,212,0.12)',   border: 'rgba(6,182,212,0.40)',   radius: 20, icon: '◎' },
    finding:     { color: '#F59E0B', bg: 'rgba(245,158,11,0.14)',  border: 'rgba(245,158,11,0.45)',  radius: 18, icon: '◆' },
    cve:         { color: '#DC2626', bg: 'rgba(220,38,38,0.14)',   border: 'rgba(220,38,38,0.45)',   radius: 16, icon: '⚠' },
    service:     { color: '#10B981', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.40)',  radius: 18, icon: '▣' },
    scan:        { color: '#6B7280', bg: 'rgba(107,114,128,0.10)', border: 'rgba(107,114,128,0.30)', radius: 16, icon: '◉' },
};

export const RISK_COLORS: Record<RiskLevel, string> = {
    critical: '#DC2626',
    high:     '#EA580C',
    medium:   '#F59E0B',
    low:      '#3B82F6',
    info:     '#6B7280',
    none:     '#374151',
};
