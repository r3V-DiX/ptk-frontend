// Shared types for Asset Intelligence Platform — Sprint 6.0

export interface IntelOpenPort {
    port:      number;
    protocol:  string;
    service:   string;
    ip:        string;
    severity:  string;
    high_risk: boolean;
    first_seen: string;
}

export interface IntelTech {
    name:       string;
    version:    string;
    source:     string;
    first_seen: string;
}

export interface IntelSubdomain {
    host:       string;
    first_seen: string;
}

export interface IntelligenceData {
    open_ports:       IntelOpenPort[];
    tech_stack:       IntelTech[];
    subdomains:       IntelSubdomain[];
    has_web:          boolean;
    internet_exposed: boolean;
    high_risk_ports:  IntelOpenPort[];
}

export interface AssetRisk {
    current_score:      number | null;
    score_trend:        number | null;
    score_history:      { score: number; recorded_at: string }[];
    open_findings:      number;
    total_findings:     number;
    fixed_findings:     number;
    accepted_findings:  number;
    verified_findings:  number;
    by_severity:        Record<string, number>;
    open_by_severity:   Record<string, number>;
}

export interface AssetRelationship {
    id:   string;
    host: string;
    name: string | null;
    type: string;
    is_active?: boolean;
}

export interface AssetRelationships {
    parent:   AssetRelationship | null;
    children: AssetRelationship[];
    siblings: AssetRelationship[];
}

export interface AssetRecentScan {
    id:               string;
    status:           string;
    tools:            string[];
    findings_count:   number;
    started_at:       string | null;
    completed_at:     string | null;
    duration_seconds: number | null;
    tool_statuses?:   Record<string, string> | null;
}

export interface IntelTopFinding {
    id:         string;
    title:      string;
    severity:   string;
    status:     string;
    tool:       string | null;
    created_at: string | null;
}

export interface AssetIntelligenceProfile {
    target: {
        id:              string;
        host:            string;
        name:            string | null;
        type:            string;
        tags:            string[];
        notes:           string | null;
        is_group:        boolean;
        is_active:       boolean;
        created_at:      string | null;
        last_scanned_at: string | null;
    };
    risk:          AssetRisk;
    intelligence:  IntelligenceData;
    recent_scans:  AssetRecentScan[];
    tools_used:    string[];
    relationships: AssetRelationships;
    total_scans:   number;
    /** Open findings only, already sorted by severity (backend caps the list). */
    top_findings?: IntelTopFinding[];
}

export interface AssetAISummary {
    executive_summary:       string;
    technical_summary:       string;
    top_risks:               string[];
    attack_surface_summary:  string;
    prioritized_remediation: string[];
    next_actions:            string[];
}
