'use client';
// src/features/reports/components/LivePreview.tsx
// Live report preview — renders enabled sections in document order.
// Reuses chart components; no duplicate business logic.

import React, { useMemo } from 'react';
import { SeverityDonut, SeverityBars, SeverityLegend, SeriesBarChart, SEV_COLORS } from '../charts/ReportCharts';
import type { ReportDocument, SeverityCount, ChartSeries } from '../types';

interface Props {
    doc:          ReportDocument;
    findings?:    { severity: string; title: string; id: string; category?: string; asset?: string }[];
    assetRisk?:   { name: string; score: number }[];
    severityCounts?: SeverityCount;
    mode?:        'desktop' | 'mobile' | 'print';
}

const DEFAULT_COUNTS: SeverityCount = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };

export function LivePreview({ doc, findings = [], assetRisk = [], severityCounts, mode = 'desktop' }: Props) {
    const { sections } = doc;

    const enabledSections = useMemo(
        () => [...sections].filter(s => s.enabled).sort((a, b) => a.order - b.order),
        [sections]
    );

    const counts: SeverityCount = useMemo(() => {
        if (severityCounts) return severityCounts;
        const c = { ...DEFAULT_COUNTS };
        findings.forEach(f => {
            const s = f.severity.toLowerCase() as keyof SeverityCount;
            if (s in c) c[s]++;
        });
        return c;
    }, [severityCounts, findings]);

    const totalFindings = Object.values(counts).reduce((s, v) => s + v, 0);

    const findingsBySev: ChartSeries[] = useMemo(() =>
        (['critical', 'high', 'medium', 'low', 'info'] as (keyof SeverityCount)[])
            .map(s => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: counts[s], color: SEV_COLORS[s] }))
            .filter(s => s.value > 0),
        [counts]
    );

    const assetSeries: ChartSeries[] = useMemo(() =>
        assetRisk.slice(0, 8).map(a => ({
            label: a.name,
            value: a.score,
            color: a.score >= 80 ? '#10B981' : a.score >= 60 ? '#F59E0B' : '#DC2626',
        })),
        [assetRisk]
    );

    const pageW = mode === 'mobile' ? 360 : 680;

    return (
        <div style={{
            width: pageW,
            margin: '0 auto',
            backgroundColor: 'white',
            minHeight: 900,
            boxShadow: mode !== 'print' ? '0 4px 32px rgba(0,0,0,0.18)' : 'none',
            borderRadius: mode !== 'print' ? 'var(--radius-md)' : 0,
            fontFamily: 'var(--font-sans)',
            color: '#1E293B',
            overflow: 'hidden',
        }}>
            {enabledSections.map(section => {
                switch (section.id) {
                    case 'cover':         return <CoverSection        key="cover"         doc={doc} />;
                    case 'executive_summary': return <ExecutiveSummarySection key="exec" doc={doc} counts={counts} totalFindings={totalFindings} />;
                    case 'risk_overview': return <RiskOverviewSection  key="risk"          counts={counts} findingsBySev={findingsBySev} />;
                    case 'asset_summary': return <AssetSummarySection  key="asset"         assetSeries={assetSeries} />;
                    case 'findings':      return <FindingsSection       key="findings"      findings={findings} counts={counts} />;
                    case 'scope':         return <PlainSection          key="scope"         title="Scope" content={section.content ?? DEFAULT_SCOPE} />;
                    case 'methodology':   return <PlainSection          key="methodology"   title="Methodology" content={section.content ?? DEFAULT_METHODOLOGY} />;
                    case 'assessment_summary': return <PlainSection     key="assessment"    title="Assessment Summary" content={section.content ?? ''} />;
                    case 'recommendations': return <RecommendationsSection key="rec"        doc={doc} />;
                    case 'conclusion':    return <PlainSection          key="conclusion"    title="Conclusion" content={section.content ?? ''} />;
                    case 'compliance_mapping': return <ComplianceSection key="compliance"   />;
                    case 'threat_exposure': return <ThreatExposureSection key="threat"      counts={counts} />;
                    case 'evidence':      return <EvidenceSection       key="evidence"      />;
                    case 'appendix':      return <AppendixSection       key="appendix"      />;
                    default:              return null;
                }
            })}
        </div>
    );
}

// ── Cover page ─────────────────────────────────────────────────────────────────

function CoverSection({ doc }: { doc: ReportDocument }) {
    const { branding } = doc;
    return (
        <div style={{
            minHeight: 480,
            backgroundColor: branding.cover_bg_color || '#0F172A',
            padding: '60px 52px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
        }}>
            {/* Logos */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                {branding.company_logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={branding.company_logo_url} alt="Company logo" style={{ height: 36, objectFit: 'contain' }} />
                ) : (
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.8)' }}>{branding.company_name}</span>
                )}
                {branding.client_logo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={branding.client_logo_url} alt="Client logo" style={{ height: 32, objectFit: 'contain' }} />
                )}
            </div>

            {/* Title */}
            <div style={{ marginTop: 60 }}>
                {branding.confidentiality && (
                    <div style={{ display: 'inline-block', padding: '3px 10px', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 4, fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: 20 }}>
                        {branding.confidentiality}
                    </div>
                )}
                <h1 style={{ fontSize: 30, fontWeight: 800, color: 'white', margin: '0 0 10px', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                    {doc.name || 'Security Assessment Report'}
                </h1>
                {branding.client_name && (
                    <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.65)', margin: '0 0 6px' }}>
                        Prepared for: {branding.client_name}
                    </p>
                )}
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', margin: 0 }}>
                    {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
            </div>

            {/* Footer */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 16, marginTop: 40 }}>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', margin: 0 }}>
                    {branding.footer_text}
                </p>
            </div>
        </div>
    );
}

// ── Executive summary ─────────────────────────────────────────────────────────

function ExecutiveSummarySection({ doc, counts, totalFindings }: { doc: ReportDocument; counts: SeverityCount; totalFindings: number }) {
    const summary = doc.ai_summary;
    return (
        <Section title="Executive Summary">
            <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ flexShrink: 0 }}>
                    <SeverityDonut counts={counts} size={120} />
                </div>
                <div style={{ flex: 1, minWidth: 180 }}>
                    {summary ? (
                        <p style={{ fontSize: 12, lineHeight: 1.8, color: '#475569', margin: 0 }}>{summary.executive_summary}</p>
                    ) : (
                        <p style={{ fontSize: 12, lineHeight: 1.8, color: '#94A3B8', margin: 0, fontStyle: 'italic' }}>
                            {totalFindings > 0
                                ? `This assessment identified ${totalFindings} finding${totalFindings !== 1 ? 's' : ''} across the target scope. Use the AI Writer to generate a narrative summary.`
                                : 'No findings were identified in this assessment scope. Use the AI Writer tab to generate a narrative summary.'}
                        </p>
                    )}
                    <div style={{ marginTop: 12 }}>
                        <SeverityLegend counts={counts} />
                    </div>
                </div>
            </div>
        </Section>
    );
}

// ── Risk overview ─────────────────────────────────────────────────────────────

function RiskOverviewSection({ counts, findingsBySev }: { counts: SeverityCount; findingsBySev: ChartSeries[] }) {
    return (
        <Section title="Risk Overview">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                <div>
                    <p style={chartLabel}>Findings by Severity</p>
                    <SeverityBars counts={counts} width={240} />
                </div>
                {findingsBySev.length > 0 && (
                    <div>
                        <p style={chartLabel}>Distribution</p>
                        <SeriesBarChart series={findingsBySev} width={240} label="findings" />
                    </div>
                )}
            </div>
        </Section>
    );
}

// ── Asset summary ─────────────────────────────────────────────────────────────

function AssetSummarySection({ assetSeries }: { assetSeries: ChartSeries[] }) {
    if (!assetSeries.length) {
        return (
            <Section title="Asset Summary">
                <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic' }}>No linked targets — add target IDs in the builder to populate asset data.</p>
            </Section>
        );
    }
    return (
        <Section title="Asset Summary">
            <p style={chartLabel}>Risk Score by Asset</p>
            <SeriesBarChart series={assetSeries} width={400} label="score" />
        </Section>
    );
}

// ── Findings table ─────────────────────────────────────────────────────────────

function FindingsSection({ findings, counts }: { findings: Props['findings']; counts: SeverityCount }) {
    const total = Object.values(counts).reduce((s, v) => s + v, 0);
    return (
        <Section title={`Findings (${total})`}>
            {findings && findings.length > 0 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                        <tr style={{ backgroundColor: '#F8FAFC' }}>
                            <th style={th}>#</th>
                            <th style={th}>Severity</th>
                            <th style={th}>Title</th>
                            {findings.some(f => f.asset) && <th style={th}>Asset</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {findings.slice(0, 50).map((f, i) => (
                            <tr key={f.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                <td style={td}>{i + 1}</td>
                                <td style={td}>
                                    <span style={{
                                        padding: '2px 6px', borderRadius: 3,
                                        backgroundColor: `${SEV_COLORS[f.severity.toLowerCase() as keyof typeof SEV_COLORS] ?? '#6B7280'}20`,
                                        color: SEV_COLORS[f.severity.toLowerCase() as keyof typeof SEV_COLORS] ?? '#6B7280',
                                        fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                                    }}>{f.severity}</span>
                                </td>
                                <td style={{ ...td, fontWeight: 500, color: '#1E293B' }}>{f.title}</td>
                                {findings.some(g => g.asset) && <td style={td}>{f.asset ?? ''}</td>}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic' }}>No findings linked — connect scan IDs in the builder.</p>
            )}
            {findings && findings.length > 50 && (
                <p style={{ fontSize: 10, color: '#94A3B8', margin: '8px 0 0' }}>… and {findings.length - 50} more findings (shown in full export)</p>
            )}
        </Section>
    );
}

// ── Recommendations ────────────────────────────────────────────────────────────

function RecommendationsSection({ doc }: { doc: ReportDocument }) {
    const recs = doc.ai_summary?.prioritized_recommendations ?? [];
    const custom = doc.sections.find(s => s.id === 'recommendations')?.content;
    return (
        <Section title="Recommendations">
            {recs.length > 0 ? (
                <ol style={{ paddingLeft: 20, margin: 0, fontSize: 12, lineHeight: 1.8, color: '#475569' }}>
                    {recs.map((r, i) => <li key={i} style={{ marginBottom: 6 }}>{r}</li>)}
                </ol>
            ) : custom ? (
                <p style={{ fontSize: 12, lineHeight: 1.8, color: '#475569', margin: 0, whiteSpace: 'pre-wrap' }}>{custom}</p>
            ) : (
                <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic' }}>Use the AI Writer to generate prioritized recommendations.</p>
            )}
        </Section>
    );
}

// ── Threat exposure ────────────────────────────────────────────────────────────

function ThreatExposureSection({ counts }: { counts: SeverityCount }) {
    return (
        <Section title="Threat Exposure">
            <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
                <SeverityDonut counts={counts} size={100} />
                <div>
                    <p style={{ fontSize: 12, color: '#475569', margin: '0 0 10px', lineHeight: 1.7 }}>
                        The threat exposure map summarizes attack surface risk across all assessed assets.
                        Refer to the Threat Exposure Graph in the platform for the full interactive view.
                    </p>
                    <SeverityLegend counts={counts} />
                </div>
            </div>
        </Section>
    );
}

// ── Compliance ─────────────────────────────────────────────────────────────────

function ComplianceSection() {
    return (
        <Section title="Compliance Mapping">
            <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', margin: 0 }}>
                Compliance data is populated from finding tags. Run a scan with compliance-tagged rules to populate this section.
            </p>
        </Section>
    );
}

// ── Evidence ───────────────────────────────────────────────────────────────────

function EvidenceSection() {
    return (
        <Section title="Evidence">
            <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', margin: 0 }}>
                Evidence attachments are embedded in the full export. Use the Export tab to generate the complete evidence-backed document.
            </p>
        </Section>
    );
}

// ── Appendix ───────────────────────────────────────────────────────────────────

function AppendixSection() {
    return (
        <Section title="Appendix">
            <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', margin: 0 }}>
                Technical appendices, tool outputs, and raw scan data are included in the full PDF/DOCX export.
            </p>
        </Section>
    );
}

// ── Plain text section ────────────────────────────────────────────────────────

function PlainSection({ title, content }: { title: string; content: string }) {
    return (
        <Section title={title}>
            {content ? (
                <p style={{ fontSize: 12, lineHeight: 1.8, color: '#475569', margin: 0, whiteSpace: 'pre-wrap' }}>{content}</p>
            ) : (
                <p style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', margin: 0 }}>
                    Add content in the Section Editor or generate via AI Writer.
                </p>
            )}
        </Section>
    );
}

// ── Section wrapper ────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div style={{ padding: '32px 52px', borderBottom: '1px solid #F1F5F9' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1E293B', margin: '0 0 20px', letterSpacing: '-0.01em', paddingBottom: 8, borderBottom: '2px solid #6366F1' }}>
                {title}
            </h2>
            {children}
        </div>
    );
}

// ── Style objects ─────────────────────────────────────────────────────────────

const chartLabel: React.CSSProperties = {
    fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
    letterSpacing: '0.06em', color: '#94A3B8', margin: '0 0 8px',
};

const th: React.CSSProperties = {
    padding: '7px 10px', textAlign: 'left', fontSize: 9, fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748B',
    borderBottom: '2px solid #E2E8F0',
};

const td: React.CSSProperties = {
    padding: '8px 10px', fontSize: 11, color: '#64748B', verticalAlign: 'middle',
};

// ── Defaults ──────────────────────────────────────────────────────────────────

const DEFAULT_SCOPE = `The assessment covered the target systems and applications as defined in the statement of work. The scope includes all web-facing services, APIs, and network infrastructure within the agreed boundary.`;

const DEFAULT_METHODOLOGY = `This assessment was conducted using a combination of automated scanning and manual analysis. Tools used include port scanners, web application scanners, and custom reconnaissance techniques. Findings were validated manually before inclusion in this report.`;
