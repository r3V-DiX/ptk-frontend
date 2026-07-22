'use client';
// src/components/findings/FindingDrawerDetail.tsx
// Lower investigation sections: evidence, technical metadata, AI fix, timeline, compliance.

import React, { useState } from 'react';
import { Code, Copy, Check, ChevronDown, ChevronRight, ExternalLink, Clock, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import type { Finding } from '@/lib/types/index';
import { sevCfg } from './findings-shared';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { ActivityTimeline } from '@/components/investigation/ActivityTimeline';
import { MetadataRow } from '@/components/investigation/primitives';
import { useInvestigation } from '@/contexts/investigation-context';

interface Props {
    finding: Finding;
}

// ── Copy button ───────────────────────────────────────────────────────────────

function CopyButton({ text, size = 11 }: { text: string; size?: number }) {
    const [copied, setCopied] = useState(false);
    const handle = async () => {
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
    };
    return (
        <button onClick={handle} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', fontSize: 10, color: copied ? 'var(--status-success)' : 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'color 0.15s' }}>
            {copied ? <Check size={size - 1} /> : <Copy size={size - 1} />}
            {copied ? 'Copied' : 'Copy'}
        </button>
    );
}

// ── Section wrapper ───────────────────────────────────────────────────────────

function Section({ title, icon, children, defaultOpen = true, accent }: {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    defaultOpen?: boolean;
    accent?: string;
}) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div style={{ margin: '10px 16px 0', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <button
                onClick={() => setOpen(v => !v)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 7, padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', borderBottom: open ? '1px solid var(--border-subtle)' : 'none' }}
            >
                <span style={{ color: accent ?? 'var(--text-muted)' }}>{icon}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>{title}</span>
                {open ? <ChevronDown size={13} color="var(--text-muted)" /> : <ChevronRight size={13} color="var(--text-muted)" />}
            </button>
            {open && <div style={{ padding: '12px 14px' }}>{children}</div>}
        </div>
    );
}

// ── Evidence section ──────────────────────────────────────────────────────────

function EvidenceSection({ finding }: { finding: Finding }) {
    const [collapsed, setCollapsed] = useState(false);
    const evidence = finding.evidence ?? null;

    return (
        <Section title="Evidence" icon={<Code size={13} />} defaultOpen={!!evidence}>
            {evidence ? (
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Captured output</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => setCollapsed(v => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', fontSize: 10, color: 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer' }}>
                                {collapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                                {collapsed ? 'Expand' : 'Collapse'}
                            </button>
                            <CopyButton text={evidence} />
                        </div>
                    </div>
                    {!collapsed && (
                        <pre style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-primary)', lineHeight: 1.6, overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxHeight: 260, overflowY: 'auto', margin: 0 }}>
                            {evidence}
                        </pre>
                    )}
                    {finding.tool && (
                        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Discovered by</span>
                            <span style={{ fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '2px 7px' }}>{finding.tool}</span>
                        </div>
                    )}
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0', gap: 6, textAlign: 'center' }}>
                    <Code size={20} color="var(--text-muted)" strokeWidth={1.5} />
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>No raw evidence captured for this finding.</p>
                </div>
            )}
        </Section>
    );
}

// ── Technical Metadata ────────────────────────────────────────────────────────

function TechMetadata({ finding }: { finding: Finding }) {
    const sevConfig = sevCfg(finding.severity);
    const rows: { label: string; value: React.ReactNode }[] = [];

    if (finding.cvss_score != null) {
        rows.push({
            label: 'CVSS Score',
            value: (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 800, fontFamily: 'var(--font-mono)', color: sevConfig.color }}>{finding.cvss_score.toFixed(1)}</span>
                    <div style={{ flex: 1, height: 5, borderRadius: 3, background: 'var(--bg-primary)', overflow: 'hidden', maxWidth: 80 }}>
                        <div style={{ height: '100%', width: `${(finding.cvss_score / 10) * 100}%`, background: sevConfig.dot }} />
                    </div>
                    {finding.cvss_vector && <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{finding.cvss_vector.slice(0, 24)}</span>}
                </div>
            ),
        });
    }

    if (finding.cwe_id) {
        rows.push({
            label: 'CWE',
            value: (
                <a href={`https://cwe.mitre.org/data/definitions/${finding.cwe_id.replace(/\D/g, '')}.html`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '2px 7px', borderRadius: 'var(--radius-sm)', background: 'var(--status-info-bg)', color: 'var(--status-info)', border: '1px solid var(--status-info-bg)', textDecoration: 'none' }}>
                    {finding.cwe_id} <ExternalLink size={9} />
                </a>
            ),
        });
    }

    if (finding.owasp_category) {
        rows.push({
            label: 'OWASP',
            value: <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-subtle)', color: 'var(--accent-primary-text)', border: '1px solid var(--accent-border)' }}>{finding.owasp_category}</span>,
        });
    }

    if (finding.cve_ids && finding.cve_ids.length > 0) {
        rows.push({
            label: 'CVE',
            value: (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {finding.cve_ids.map(cve => (
                        <a key={cve} href={`https://nvd.nist.gov/vuln/detail/${cve}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '2px 7px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', textDecoration: 'none' }}>
                            {cve} <ExternalLink size={8} />
                        </a>
                    ))}
                </div>
            ),
        });
    }

    if (finding.tool) {
        rows.push({ label: 'Scanner', value: <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{finding.tool}</span> });
    }

    if (finding.scan_id) {
        rows.push({
            label: 'Scan ID',
            value: (
                <a href={`/dashboard/scans/${finding.scan_id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary-text)', textDecoration: 'none' }}>
                    …{finding.scan_id.slice(-12)} <ExternalLink size={9} />
                </a>
            ),
        });
    }

    if (rows.length === 0) return null;

    return (
        <Section title="Technical Details" icon={<Shield size={13} />} defaultOpen={false}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
                {rows.map((row, i) => (
                    <MetadataRow key={i} label={row.label} isLast={i === rows.length - 1}>
                        {row.value}
                    </MetadataRow>
                ))}
            </div>
        </Section>
    );
}

// ── AI Fix / Remediation ──────────────────────────────────────────────────────

function RemediationSection({ finding }: { finding: Finding }) {
    const raw         = finding.ai_remediation as { what_it_means?: string; steps?: string[]; verify?: string; text?: string; generated_at: string; model: string } | null;
    const initialData = raw && !!(raw.steps?.length || raw.what_it_means) ? raw : null;
    return (
        <Section title="Remediation Guide" icon={<Shield size={13} />} defaultOpen={!!initialData} accent="var(--status-success)">
            <AIAnalysisPanel findingId={finding.id} initialData={initialData} compact />
        </Section>
    );
}

// ── Timeline ──────────────────────────────────────────────────────────────────

function TimelineSection() {
    const { timeline } = useInvestigation();
    if (timeline.length === 0) return null;
    return (
        <Section title="Timeline" icon={<Clock size={13} />} defaultOpen={false}>
            <ActivityTimeline events={timeline} compact />
        </Section>
    );
}

// ── Compliance mapping ────────────────────────────────────────────────────────

function ComplianceSection({ finding }: { finding: Finding }) {
    if (!finding.compliance_tags || finding.compliance_tags.length === 0) return null;

    return (
        <Section title="Compliance Mapping" icon={<Shield size={13} />} defaultOpen={false}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {finding.compliance_tags.map((tag, i) => (
                    <div key={i} title={`${tag.name} — Req ${tag.req}: ${tag.title}`} style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '6px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', minWidth: 80 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>{tag.short}</span>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{tag.req}</span>
                        </div>
                        <span style={{ fontSize: 9, color: 'var(--text-muted)', lineHeight: 1.4, maxWidth: 140 }}>{tag.title}</span>
                    </div>
                ))}
            </div>
        </Section>
    );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function FindingDrawerDetail({ finding }: Props) {
    const { user, hasFeature } = useAuth();
    const canRemediate = user?.role === 'ADMIN' || hasFeature('ai_remediation');
    return (
        <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 24 }}>
            <EvidenceSection finding={finding} />
            {canRemediate && <RemediationSection finding={finding} />}
            <TechMetadata finding={finding} />
            <TimelineSection />
            <ComplianceSection finding={finding} />
        </div>
    );
}
