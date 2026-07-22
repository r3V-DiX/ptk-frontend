// src/features/reports/types.ts
// All types for the Enterprise Report Builder — Sprint 8.0

// ── Section types ─────────────────────────────────────────────────────────────

export type SectionId =
    | 'cover'
    | 'executive_summary'
    | 'scope'
    | 'methodology'
    | 'assessment_summary'
    | 'risk_overview'
    | 'asset_summary'
    | 'threat_exposure'
    | 'findings'
    | 'evidence'
    | 'compliance_mapping'
    | 'recommendations'
    | 'conclusion'
    | 'appendix';

export interface ReportSection {
    id:       SectionId;
    label:    string;
    enabled:  boolean;
    order:    number;
    content?: string;    // freetext override for AI or manual content
}

// ── Branding ──────────────────────────────────────────────────────────────────

export interface ReportBranding {
    company_name:       string;
    company_logo_url:   string;
    client_name:        string;
    client_logo_url:    string;
    primary_color:      string;
    accent_color:       string;
    header_text:        string;
    footer_text:        string;
    watermark:          string;
    confidentiality:    'confidential' | 'restricted' | 'internal' | 'public' | '';
    cover_bg_color:     string;
}

export const DEFAULT_BRANDING: ReportBranding = {
    company_name:     'Pentoolkit',
    company_logo_url: '',
    client_name:      '',
    client_logo_url:  '',
    primary_color:    '#6366F1',
    accent_color:     '#06B6D4',
    header_text:      '',
    footer_text:      'Confidential — prepared by Pentoolkit',
    watermark:        '',
    confidentiality:  'confidential',
    cover_bg_color:   '#0F172A',
};

// ── Report document ───────────────────────────────────────────────────────────

export type ReportStatus = 'draft' | 'in_progress' | 'ready' | 'exported' | 'archived';

export type ReportTemplateId =
    | 'executive'
    | 'technical'
    | 'vapt'
    | 'web_application'
    | 'network'
    | 'api'
    | 'mobile'
    | 'cloud'
    | 'internal_audit';

export interface ReportDocument {
    id:           string;
    name:         string;
    template_id:  ReportTemplateId;
    status:       ReportStatus;
    sections:     ReportSection[];
    branding:     ReportBranding;
    scan_ids:     string[];           // linked scan IDs
    target_ids:   string[];           // linked target IDs
    engagement_id: string | null;
    ai_summary:   ReportAISummary | null;
    created_at:   string;
    updated_at:   string;
    generated_at: string | null;
    generated_by: string;
}

// ── AI content ────────────────────────────────────────────────────────────────

export interface ReportAISummary {
    executive_summary:         string;
    technical_summary:         string;
    business_impact:           string;
    overall_risk:              'critical' | 'high' | 'medium' | 'low' | 'info';
    prioritized_recommendations: string[];
    management_summary:        string;
    generated_at:              string;
}

// ── Template definition ───────────────────────────────────────────────────────

export interface ReportTemplate {
    id:          ReportTemplateId;
    label:       string;
    description: string;
    icon:        string;
    audience:    string;
    sections:    SectionId[];         // ordered, enabled sections
    color:       string;
    bg:          string;
    border:      string;
}

// ── Builder state ─────────────────────────────────────────────────────────────

export type BuilderTab = 'structure' | 'branding' | 'preview' | 'export';

export interface BuilderState {
    doc:         ReportDocument;
    activeTab:   BuilderTab;
    dirty:       boolean;
    saving:      boolean;
    generating:  boolean;
    previewMode: 'desktop' | 'mobile' | 'print';
}

// ── Chart data ────────────────────────────────────────────────────────────────

export interface SeverityCount {
    critical: number;
    high:     number;
    medium:   number;
    low:      number;
    info:     number;
}

export interface ChartSeries {
    label: string;
    value: number;
    color: string;
}
