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
    score:          number | null;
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
    showTypes:          ['asset', 'subdomain', 'ip', 'port', 'technology', 'finding', 'cve'],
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
    asset:       { color: '#6366F1', bg: 'rgba(99,102,241,0.15)',  border: 'rgba(99,102,241,0.50)',  radius: 32, icon: 'server'      },
    subdomain:   { color: '#3B82F6', bg: 'rgba(59,130,246,0.12)',  border: 'rgba(59,130,246,0.40)',  radius: 24, icon: 'globe'       },
    ip:          { color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)',  border: 'rgba(139,92,246,0.40)',  radius: 20, icon: 'network'     },
    port:        { color: '#EA580C', bg: 'rgba(234,88,12,0.12)',   border: 'rgba(234,88,12,0.40)',   radius: 18, icon: 'plug'        },
    technology:  { color: '#06B6D4', bg: 'rgba(6,182,212,0.12)',   border: 'rgba(6,182,212,0.40)',   radius: 20, icon: 'layers'      },
    finding:     { color: '#F59E0B', bg: 'rgba(245,158,11,0.14)',  border: 'rgba(245,158,11,0.45)',  radius: 18, icon: 'bug'         },
    cve:         { color: '#DC2626', bg: 'rgba(220,38,38,0.14)',   border: 'rgba(220,38,38,0.45)',   radius: 16, icon: 'shield-alert' },
    service:     { color: '#10B981', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.40)',  radius: 18, icon: 'box'         },
    scan:        { color: '#6B7280', bg: 'rgba(107,114,128,0.10)', border: 'rgba(107,114,128,0.30)', radius: 16, icon: 'scan-line'   },
};

// Lucide SVG path data — viewBox 0 0 24 24, strokeWidth 2, stroke currentColor, fill none
// Hardcoded so they render correctly inside SVG without foreignObject
export const NODE_ICON_PATHS: Record<string, string> = {
    // Server (asset)
    'server': 'M2 9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9zm0 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1zm14-8.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1zm0 8a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z',
    // Globe (subdomain)
    'globe': 'M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    // Network (ip)
    'network': 'M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18',
    // Plug (port)
    'plug': 'M12 22v-5m-4-7V4m8 6V4M5 12h14M9 22h6',
    // Layers (technology)
    'layers': 'M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    // Bug (finding)
    'bug': 'M8 2l1.88 1.88M14.12 3.88 16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6zM6 13H2m4 4H2m16-4h4m-4 4h4',
    // ShieldAlert (cve)
    'shield-alert': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM12 8v4m0 4h.01',
    // Box (service)
    'box': 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96 12 12.01l8.73-5.05M12 22.08V12',
    // ScanLine (scan)
    'scan-line': 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10',
};

export const RISK_COLORS: Record<RiskLevel, string> = {
    critical: '#DC2626',
    high:     '#EA580C',
    medium:   '#F59E0B',
    low:      '#3B82F6',
    info:     '#6B7280',
    none:     '#374151',
};
