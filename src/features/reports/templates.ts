// src/features/reports/templates.ts
// Built-in report templates — only configure sections. No duplicate layouts.

import type { ReportTemplate, ReportTemplateId, ReportSection, SectionId } from './types';

// ── All sections catalog ──────────────────────────────────────────────────────

export const ALL_SECTIONS: Omit<ReportSection, 'enabled' | 'order'>[] = [
    { id: 'cover',              label: 'Cover Page'         },
    { id: 'executive_summary',  label: 'Executive Summary'  },
    { id: 'scope',              label: 'Scope'              },
    { id: 'methodology',        label: 'Methodology'        },
    { id: 'assessment_summary', label: 'Assessment Summary' },
    { id: 'risk_overview',      label: 'Risk Overview'      },
    { id: 'asset_summary',      label: 'Asset Summary'      },
    { id: 'threat_exposure',    label: 'Threat Exposure'    },
    { id: 'findings',           label: 'Findings'           },
    { id: 'evidence',           label: 'Evidence'           },
    { id: 'compliance_mapping', label: 'Compliance Mapping' },
    { id: 'recommendations',    label: 'Recommendations'    },
    { id: 'conclusion',         label: 'Conclusion'         },
    { id: 'appendix',           label: 'Appendix'           },
];

export function buildSections(enabled: SectionId[]): ReportSection[] {
    return ALL_SECTIONS.map((s, i) => ({
        ...s,
        enabled: enabled.includes(s.id),
        order:   enabled.indexOf(s.id) >= 0 ? enabled.indexOf(s.id) : i + enabled.length,
    })).sort((a, b) => a.order - b.order);
}

// ── Templates ─────────────────────────────────────────────────────────────────

export const REPORT_TEMPLATES: ReportTemplate[] = [
    {
        id:          'executive',
        label:       'Executive Report',
        description: 'High-level summary for C-suite and board audiences',
        icon:        '🏢',
        audience:    'C-Suite / Board',
        color:       'var(--sev-info-text)',
        bg:          'var(--sev-info-bg)',
        border:      'var(--sev-info-border)',
        sections:    ['cover', 'executive_summary', 'risk_overview', 'assessment_summary', 'recommendations', 'conclusion'],
    },
    {
        id:          'technical',
        label:       'Technical Report',
        description: 'Full technical detail for security and engineering teams',
        icon:        '⚙️',
        audience:    'Security Engineers',
        color:       'var(--accent-primary)',
        bg:          'var(--accent-subtle)',
        border:      'var(--accent-border)',
        sections:    ['cover', 'scope', 'methodology', 'assessment_summary', 'risk_overview', 'findings', 'evidence', 'recommendations', 'appendix'],
    },
    {
        id:          'vapt',
        label:       'VAPT Report',
        description: 'Vulnerability Assessment and Penetration Testing report',
        icon:        '🔍',
        audience:    'Security Team / Compliance',
        color:       'var(--sev-high-text)',
        bg:          'var(--sev-high-bg)',
        border:      'var(--sev-high-border)',
        sections:    ['cover', 'executive_summary', 'scope', 'methodology', 'risk_overview', 'asset_summary', 'findings', 'evidence', 'compliance_mapping', 'recommendations', 'conclusion', 'appendix'],
    },
    {
        id:          'web_application',
        label:       'Web Application Assessment',
        description: 'Web app security assessment with OWASP coverage',
        icon:        '🌐',
        audience:    'Dev / Security Teams',
        color:       'var(--sev-medium-text)',
        bg:          'var(--sev-medium-bg)',
        border:      'var(--sev-medium-border)',
        sections:    ['cover', 'executive_summary', 'scope', 'methodology', 'assessment_summary', 'risk_overview', 'findings', 'evidence', 'compliance_mapping', 'recommendations', 'conclusion'],
    },
    {
        id:          'network',
        label:       'Network Assessment',
        description: 'Network infrastructure and port exposure assessment',
        icon:        '🔌',
        audience:    'Network / Infrastructure Teams',
        color:       '#0EA5E9',
        bg:          'rgba(14,165,233,0.08)',
        border:      'rgba(14,165,233,0.2)',
        sections:    ['cover', 'executive_summary', 'scope', 'methodology', 'asset_summary', 'threat_exposure', 'findings', 'evidence', 'recommendations', 'appendix'],
    },
    {
        id:          'api',
        label:       'API Assessment',
        description: 'REST/GraphQL API security review',
        icon:        '🔗',
        audience:    'Backend Engineers',
        color:       '#8B5CF6',
        bg:          'rgba(139,92,246,0.08)',
        border:      'rgba(139,92,246,0.2)',
        sections:    ['cover', 'scope', 'methodology', 'findings', 'evidence', 'compliance_mapping', 'recommendations'],
    },
    {
        id:          'mobile',
        label:       'Mobile Assessment',
        description: 'iOS / Android mobile application security assessment',
        icon:        '📱',
        audience:    'Mobile Dev / Security',
        color:       '#10B981',
        bg:          'rgba(16,185,129,0.08)',
        border:      'rgba(16,185,129,0.2)',
        sections:    ['cover', 'scope', 'methodology', 'assessment_summary', 'findings', 'evidence', 'recommendations', 'conclusion'],
    },
    {
        id:          'cloud',
        label:       'Cloud Security Assessment',
        description: 'AWS / Azure / GCP security posture review',
        icon:        '☁️',
        audience:    'Cloud / DevSecOps',
        color:       '#F59E0B',
        bg:          'rgba(245,158,11,0.08)',
        border:      'rgba(245,158,11,0.2)',
        sections:    ['cover', 'executive_summary', 'scope', 'methodology', 'asset_summary', 'risk_overview', 'findings', 'compliance_mapping', 'recommendations', 'conclusion'],
    },
    {
        id:          'internal_audit',
        label:       'Internal Audit',
        description: 'Internal security audit with compliance mapping',
        icon:        '📋',
        audience:    'Compliance / Audit Teams',
        color:       '#64748B',
        bg:          'rgba(100,116,139,0.08)',
        border:      'rgba(100,116,139,0.2)',
        sections:    ['cover', 'executive_summary', 'scope', 'assessment_summary', 'risk_overview', 'compliance_mapping', 'recommendations', 'conclusion', 'appendix'],
    },
];

export function getTemplate(id: ReportTemplateId): ReportTemplate {
    return REPORT_TEMPLATES.find(t => t.id === id) ?? REPORT_TEMPLATES[0];
}

export function templateToSections(id: ReportTemplateId): ReportSection[] {
    return buildSections(getTemplate(id).sections);
}
