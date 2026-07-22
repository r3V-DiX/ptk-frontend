'use client';
// src/features/reports/components/studio/InspectorPanel.tsx
// Right panel — context-aware inspector with properties, branding, export, versions, validation.

import React, { useMemo } from 'react';
import {
    Settings, Palette, Download, History, ShieldCheck,
    CheckCircle, AlertCircle, Info, Clock,
} from 'lucide-react';
import type { ReportDocument, ReportSection } from '../../types';
import type { InspectorTab } from '../../hooks/useStudio';
import { BrandingPanel } from '../BrandingPanel';
import { ReportExportPanel } from '../ReportExportPanel';
import { REPORT_TEMPLATES } from '../../templates';

// ── Tab config ────────────────────────────────────────────────────────────────

const TABS: { id: InspectorTab; icon: React.ReactNode; label: string }[] = [
    { id: 'properties', icon: <Settings   size={12} />, label: 'Properties' },
    { id: 'branding',   icon: <Palette    size={12} />, label: 'Branding'   },
    { id: 'export',     icon: <Download   size={12} />, label: 'Export'     },
    { id: 'versions',   icon: <History    size={12} />, label: 'History'    },
    { id: 'validation', icon: <ShieldCheck size={12} />, label: 'Validation' },
];

interface Props {
    doc: ReportDocument;
    activeSection: ReportSection | null;
    activeTab: InspectorTab;
    onTabChange: (tab: InspectorTab) => void;
    onBrandingChange: (patch: Partial<import('../../types').ReportBranding>) => void;
}

export function InspectorPanel({
    doc, activeSection, activeTab, onTabChange, onBrandingChange,
}: Props) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', fontFamily: 'var(--font-sans)' }}>
            {/* Tab bar */}
            <div style={{
                display: 'flex', padding: '8px 8px 0', gap: 2,
                borderBottom: '1px solid var(--border-subtle)', flexShrink: 0,
                overflowX: 'auto', flexWrap: 'nowrap',
            }}>
                {TABS.map(t => (
                    <button
                        key={t.id}
                        onClick={() => onTabChange(t.id)}
                        title={t.label}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 4,
                            height: 28, padding: '0 8px', flexShrink: 0,
                            fontSize: 10, fontWeight: activeTab === t.id ? 700 : 500,
                            textTransform: 'uppercase', letterSpacing: '0.06em',
                            color: activeTab === t.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                            backgroundColor: activeTab === t.id ? 'var(--accent-subtle)' : 'transparent',
                            border: `1px solid ${activeTab === t.id ? 'var(--accent-border)' : 'transparent'}`,
                            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                            cursor: 'pointer', fontFamily: 'var(--font-sans)',
                        }}
                    >
                        {t.icon}
                        <span style={{ display: 'none' }}>{t.label}</span>
                    </button>
                ))}
                {/* Show active tab label */}
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', paddingLeft: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {TABS.find(t => t.id === activeTab)?.label}
                    </span>
                </div>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
                {activeTab === 'properties' && <PropertiesTab doc={doc} activeSection={activeSection} />}
                {activeTab === 'branding'   && (
                    <div style={{ padding: 14 }}>
                        <BrandingPanel branding={doc.branding} onChange={onBrandingChange} />
                    </div>
                )}
                {activeTab === 'export'     && (
                    <div style={{ padding: 14 }}>
                        <ReportExportPanel doc={doc} />
                    </div>
                )}
                {activeTab === 'versions'   && <VersionsTab doc={doc} />}
                {activeTab === 'validation' && <ValidationTab doc={doc} />}
            </div>
        </div>
    );
}

// ── Properties tab ────────────────────────────────────────────────────────────

function PropertiesTab({ doc, activeSection }: { doc: ReportDocument; activeSection: ReportSection | null }) {
    const template = REPORT_TEMPLATES.find(t => t.id === doc.template_id);
    const enabledCount = doc.sections.filter(s => s.enabled).length;

    return (
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Document metadata */}
            <Section title="Document">
                <Row label="Template">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontSize: 12 }}>{template?.icon}</span>
                        <span>{template?.label ?? doc.template_id}</span>
                    </span>
                </Row>
                <Row label="Status">
                    <StatusBadge status={doc.status} />
                </Row>
                <Row label="Sections">{enabledCount} / {doc.sections.length} enabled</Row>
                <Row label="Created">{new Date(doc.created_at).toLocaleDateString()}</Row>
                <Row label="Updated">{new Date(doc.updated_at).toLocaleDateString()}</Row>
            </Section>

            {/* Active section info */}
            {activeSection && (
                <Section title="Active Section">
                    <Row label="Name">{activeSection.label}</Row>
                    <Row label="Order">{activeSection.order + 1}</Row>
                    <Row label="Enabled">
                        <span style={{ color: activeSection.enabled ? 'var(--status-success)' : 'var(--text-muted)' }}>
                            {activeSection.enabled ? '✓ Yes' : '✗ No'}
                        </span>
                    </Row>
                    <Row label="Content">
                        {activeSection.content
                            ? `${activeSection.content.length} chars`
                            : <span style={{ color: 'var(--text-muted)' }}>Auto-generated</span>}
                    </Row>
                </Section>
            )}

            {/* Linked data */}
            <Section title="Linked Data">
                <Row label="Scans">{doc.scan_ids.length > 0 ? doc.scan_ids.length : <span style={{ color: 'var(--text-muted)' }}>None</span>}</Row>
                <Row label="Targets">{doc.target_ids.length > 0 ? doc.target_ids.length : <span style={{ color: 'var(--text-muted)' }}>None</span>}</Row>
                <Row label="Engagement">{doc.engagement_id ?? <span style={{ color: 'var(--text-muted)' }}>None</span>}</Row>
            </Section>

            {/* Branding preview */}
            <Section title="Branding">
                <Row label="Company">{doc.branding.company_name || <span style={{ color: 'var(--text-muted)' }}>Not set</span>}</Row>
                <Row label="Client">{doc.branding.client_name || <span style={{ color: 'var(--text-muted)' }}>Not set</span>}</Row>
                <Row label="Colors">
                    <div style={{ display: 'flex', gap: 4 }}>
                        <span style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: doc.branding.primary_color, border: '1px solid var(--border-default)', display: 'inline-block' }} />
                        <span style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: doc.branding.accent_color, border: '1px solid var(--border-default)', display: 'inline-block' }} />
                    </div>
                </Row>
                <Row label="Confidentiality">
                    {doc.branding.confidentiality
                        ? <ConfBadge level={doc.branding.confidentiality} />
                        : <span style={{ color: 'var(--text-muted)' }}>None</span>}
                </Row>
            </Section>
        </div>
    );
}

// ── Versions tab ──────────────────────────────────────────────────────────────

function VersionsTab({ doc }: { doc: ReportDocument }) {
    const versions = [
        { label: 'Current draft', date: doc.updated_at, active: true },
        { label: 'Initial draft',  date: doc.created_at, active: false },
    ];

    return (
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Section title="Version History">
                {doc.generated_at && (
                    <div style={{ padding: '8px 10px', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', marginBottom: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <CheckCircle size={12} color="var(--accent-primary)" />
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)' }}>Generated</span>
                        </div>
                        <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                            {new Date(doc.generated_at).toLocaleString()}
                        </p>
                    </div>
                )}
                {versions.map((v, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '7px 0', borderBottom: idx < versions.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: v.active ? 'var(--accent-primary)' : 'var(--border-strong)', marginTop: 4, flexShrink: 0 }} />
                        <div>
                            <p style={{ margin: 0, fontSize: 11, fontWeight: v.active ? 600 : 400, color: v.active ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{v.label}</p>
                            <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
                                <Clock size={9} style={{ display: 'inline', marginRight: 3 }} />
                                {new Date(v.date).toLocaleString()}
                            </p>
                        </div>
                    </div>
                ))}
            </Section>
        </div>
    );
}

// ── Validation tab ────────────────────────────────────────────────────────────

function ValidationTab({ doc }: { doc: ReportDocument }) {
    const issues = useMemo(() => {
        const list: { level: 'error' | 'warning' | 'info'; message: string }[] = [];
        if (!doc.branding.company_name) list.push({ level: 'warning', message: 'Company name not set in branding' });
        if (!doc.branding.client_name)  list.push({ level: 'info',    message: 'Client name not set — will show blank on cover' });
        const enabled = doc.sections.filter(s => s.enabled);
        if (enabled.length === 0) list.push({ level: 'error', message: 'No sections are enabled' });
        if (!enabled.find(s => s.id === 'cover')) list.push({ level: 'warning', message: 'Cover page is disabled' });
        if (!enabled.find(s => s.id === 'findings')) list.push({ level: 'info', message: 'Findings section is disabled' });
        const emptyTextSections = enabled.filter(s =>
            ['executive_summary', 'scope', 'methodology'].includes(s.id) && !s.content
        );
        emptyTextSections.forEach(s =>
            list.push({ level: 'info', message: `${s.label} has no custom content (will use auto-generated)` })
        );
        if (list.length === 0) list.push({ level: 'info', message: 'No issues found — report looks good!' });
        return list;
    }, [doc]);

    const errors   = issues.filter(i => i.level === 'error').length;
    const warnings = issues.filter(i => i.level === 'warning').length;

    return (
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Summary strip */}
            <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, padding: '8px 10px', backgroundColor: errors > 0 ? 'var(--sev-high-bg)' : 'var(--bg-elevated)', border: `1px solid ${errors > 0 ? 'var(--sev-high-border)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: errors > 0 ? 'var(--sev-high-text)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{errors}</p>
                    <p style={{ margin: 0, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Errors</p>
                </div>
                <div style={{ flex: 1, padding: '8px 10px', backgroundColor: warnings > 0 ? 'var(--sev-medium-bg)' : 'var(--bg-elevated)', border: `1px solid ${warnings > 0 ? 'var(--sev-medium-border)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: warnings > 0 ? 'var(--sev-medium-text)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{warnings}</p>
                    <p style={{ margin: 0, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Warnings</p>
                </div>
            </div>

            {/* Issue list */}
            <Section title="Issues">
                {issues.map((issue, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 7, padding: '6px 0', borderBottom: idx < issues.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        {issue.level === 'error'   && <AlertCircle  size={12} style={{ color: 'var(--sev-high-text)',    flexShrink: 0, marginTop: 1 }} />}
                        {issue.level === 'warning' && <AlertCircle  size={12} style={{ color: 'var(--sev-medium-text)', flexShrink: 0, marginTop: 1 }} />}
                        {issue.level === 'info'    && <Info         size={12} style={{ color: 'var(--sev-info-text)',   flexShrink: 0, marginTop: 1 }} />}
                        <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>{issue.message}</p>
                    </div>
                ))}
            </Section>
        </div>
    );
}

// ── Shared primitives ─────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div>
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 8px' }}>{title}</p>
            <div style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                {children}
            </div>
        </div>
    );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', width: 70, flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
            <span style={{ fontSize: 11, color: 'var(--text-primary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{children}</span>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors: Record<string, string> = {
        draft: 'var(--text-muted)',
        in_progress: 'var(--accent-primary)',
        ready: 'var(--status-success)',
        exported: 'var(--sev-info-text)',
        archived: 'var(--text-muted)',
    };
    return (
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: colors[status] ?? 'var(--text-muted)', padding: '2px 6px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
            {status.replace('_', ' ')}
        </span>
    );
}

function ConfBadge({ level }: { level: string }) {
    const colors: Record<string, string> = {
        confidential: 'var(--sev-high-text)',
        restricted:   'var(--sev-critical-text)',
        internal:     'var(--sev-medium-text)',
        public:       'var(--sev-info-text)',
    };
    return (
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: colors[level] ?? 'var(--text-muted)' }}>
            {level}
        </span>
    );
}
