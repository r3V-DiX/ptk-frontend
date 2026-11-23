'use client';
// src/components/findings/FindingDrawerDetail.tsx
// Lower investigation sections: evidence, technical metadata, AI fix, timeline, compliance.

import React, { useState } from 'react';
import {
  Code,
  Copy,
  Check,
  CaretDown as ChevronDown,
  CaretRight as ChevronRight,
  ArrowSquareOut as ExternalLink,
  Clock,
  Shield,
  Stack as Layers,
  Wrench,
  TextAlignLeft,
} from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import type { Finding } from '@/lib/types/index';
import { sevCfg } from './findings-shared';
import { getToolDisplayName } from '@/lib/config/tools';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { ActivityTimeline } from '@/components/investigation/ActivityTimeline';
import { MetadataRow } from '@/components/investigation/primitives';
import { useInvestigation } from '@/contexts/investigation-context';
import FindingCommentsPanel from './FindingCommentsPanel';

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
    const [wrapEvidence, setWrapEvidence] = useState(true);
    const evidence = finding.evidence ?? null;

    return (
        <Section title="Evidence" icon={<Code size={13} />} defaultOpen={!!evidence}>
            {evidence ? (
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Captured output</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button
                                type="button"
                                onClick={() => setWrapEvidence(v => !v)}
                                title={wrapEvidence ? 'Disable line wrap (horizontal scroll)' : 'Wrap lines'}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    height: 22,
                                    padding: '0 7px',
                                    fontSize: 10,
                                    color: wrapEvidence ? 'var(--accent-primary-text)' : 'var(--text-muted)',
                                    background: wrapEvidence ? 'var(--accent-subtle)' : 'transparent',
                                    border: `1px solid ${wrapEvidence ? 'var(--accent-border)' : 'var(--border-default)'}`,
                                    borderRadius: 'var(--radius-sm)',
                                    cursor: 'pointer',
                                }}
                            >
                                <TextAlignLeft size={10} weight={wrapEvidence ? 'bold' : 'regular'} />
                                <span>{wrapEvidence ? 'Wrapped' : 'No Wrap'}</span>
                            </button>
                            <button onClick={() => setCollapsed(v => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', fontSize: 10, color: 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer' }}>
                                {collapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                                {collapsed ? 'Expand' : 'Collapse'}
                            </button>
                            <CopyButton text={evidence} />
                        </div>
                    </div>
                    {!collapsed && (
                        <pre
                            className="scrollbar-thin select-text"
                            style={{
                                background: 'var(--bg-primary)',
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-sm)',
                                padding: '10px 12px',
                                fontFamily: 'var(--font-mono)',
                                fontSize: 10,
                                color: 'var(--text-primary)',
                                lineHeight: 1.6,
                                overflowX: 'auto',
                                overflowY: 'auto',
                                whiteSpace: wrapEvidence ? 'pre-wrap' : 'pre',
                                wordBreak: wrapEvidence ? 'break-all' : 'normal',
                                maxHeight: 380,
                                margin: 0,
                                scrollbarWidth: 'thin',
                                scrollbarColor: 'var(--border-strong) var(--bg-primary)',
                            }}
                        >
                            {evidence}
                        </pre>
                    )}
                    {finding.tool && (
                        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Discovered by</span>
                            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-primary)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '2px 7px' }}>{getToolDisplayName(finding.tool)}</span>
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
        const cweNum = finding.cwe_id.replace(/\D/g, '');
        const cweUrl = cweNum ? `https://cwe.mitre.org/data/definitions/${cweNum}.html` : 'https://cwe.mitre.org';
        rows.push({
            label: 'CWE',
            value: (
                <a href={cweUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '2px 7px', borderRadius: 'var(--radius-sm)', background: 'var(--status-info-bg)', color: 'var(--status-info)', border: '1px solid var(--status-info-bg)', textDecoration: 'none' }}>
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
        rows.push({ label: 'Scanner', value: <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{getToolDisplayName(finding.tool)}</span> });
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

// ── Structured finding detail — headers, params, merged tools ─────────────────

function StructuredInsights({ finding }: { finding: Finding }) {
    const meta = (finding.meta_info ?? {}) as Record<string, unknown>;
    const sections: React.ReactNode[] = [];

    // Security headers: missing / present breakdown
    const missing = meta.headers_missing as string[] | undefined;
    const present = meta.headers_present as string[] | undefined;
    const grade   = meta.grade as string | undefined;

    if ((missing && missing.length > 0) || (present && present.length > 0)) {
        sections.push(
            <Section key="headers" title="Header Analysis" icon={<Shield size={13} />} defaultOpen accent="var(--accent-primary-text)">
                {grade && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Grade</span>
                        <span style={{
                            fontSize: 13, fontWeight: 800, fontFamily: 'var(--font-mono)',
                            padding: '1px 10px', borderRadius: 4,
                            color: grade === 'A' ? 'var(--status-success)' : grade === 'B' ? 'var(--sev-medium-text)' : grade === 'C' ? 'var(--warn)' : 'var(--sev-critical-text)',
                            background: grade === 'A' ? 'var(--status-success-bg)' : grade === 'B' ? 'var(--sev-medium-bg)' : grade === 'C' ? 'var(--warn-dim)' : 'var(--sev-critical-bg)',
                            border: `1px solid ${grade === 'A' ? 'var(--status-success)' : grade === 'B' ? 'var(--sev-medium-border)' : grade === 'C' ? 'var(--warn)' : 'var(--sev-critical-border)'}`,
                        }}>{grade}</span>
                    </div>
                )}
                {missing && missing.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                        <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--sev-high-text)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>
                            Missing ({missing.length})
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {missing.map(h => (
                                <span key={h} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: 'var(--sev-high-bg)', color: 'var(--sev-high-text)', border: '1px solid var(--sev-high-border)' }}>{h}</span>
                            ))}
                        </div>
                    </div>
                )}
                {present && present.length > 0 && (
                    <div>
                        <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--status-success)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>
                            Present ({present.length})
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {present.map(h => (
                                <span key={h} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: 'var(--status-success-bg)', color: 'var(--status-success)', border: '1px solid color-mix(in srgb, var(--status-success) 25%, transparent)' }}>{h}</span>
                            ))}
                        </div>
                    </div>
                )}
            </Section>
        );
    }

    // HTTP parameter discovery
    const paramMap = meta.parameter_map as Record<string, string[]> | undefined;
    if (paramMap && Object.keys(paramMap).length > 0) {
        sections.push(
            <Section key="params" title="Discovered Parameters" icon={<Code size={13} />} defaultOpen accent="var(--sev-medium-text)">
                {Object.entries(paramMap).map(([method, params]) => (
                    <div key={method} style={{ marginBottom: 10 }}>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '0 0 5px' }}>{method}</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {(params as string[]).map(p => (
                                <span key={p} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: 'var(--sev-medium-bg)', color: 'var(--sev-medium-text)', border: '1px solid var(--sev-medium-border)' }}>{p}</span>
                            ))}
                        </div>
                    </div>
                ))}
            </Section>
        );
    }

    // Merged tools provenance
    const mergedTools = meta.merged_tools as string[] | undefined;
    if (mergedTools && mergedTools.length > 1) {
        sections.push(
            <Section key="provenance" title="Detection Sources" icon={<Layers size={13} />} defaultOpen={false} accent="var(--text-muted)">
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 8px' }}>
                    This finding was confirmed by {mergedTools.length} independent tools:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {mergedTools.map(t => (
                        <span key={t} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)' }}>{getToolDisplayName(t)}</span>
                    ))}
                </div>
            </Section>
        );
    }

    if (sections.length === 0) return null;
    return <>{sections}</>;
}

// ── Quick remediation hint (from AI merger) ───────────────────────────────────

function QuickFix({ finding }: { finding: Finding }) {
    const meta = (finding.meta_info ?? {}) as Record<string, unknown>;
    const hint = meta.ai_remediation_hint as string | undefined;
    if (!hint) return null;
    return (
        <Section title="Quick Fix" icon={<Wrench size={13} />} defaultOpen accent="var(--status-success)">
            <p style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.6, margin: 0 }}>{hint}</p>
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

interface DetailProps {
    finding: Finding;
    mode?: 'all' | 'evidence' | 'comments' | 'remediation';
}

export default function FindingDrawerDetail({ finding, mode = 'all' }: DetailProps) {
    if (mode === 'evidence') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 24, gap: 10 }}>
                <EvidenceSection finding={finding} />
                <StructuredInsights finding={finding} />
                <TechMetadata finding={finding} />
                <ComplianceSection finding={finding} />
            </div>
        );
    }

    if (mode === 'comments') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 24, gap: 10 }}>
                <TimelineSection />
                <div style={{ margin: '10px 16px 0' }}>
                    <FindingCommentsPanel findingId={finding.id} />
                </div>
            </div>
        );
    }

    if (mode === 'remediation') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 24, gap: 10 }}>
                <QuickFix finding={finding} />
                <RemediationSection finding={finding} />
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 24 }}>
            <StructuredInsights finding={finding} />
            <EvidenceSection finding={finding} />
            <TechMetadata finding={finding} />
            <QuickFix finding={finding} />
            <RemediationSection finding={finding} />
            <TimelineSection />
            <ComplianceSection finding={finding} />
            <div style={{ margin: '10px 16px 0' }}>
                <FindingCommentsPanel findingId={finding.id} />
            </div>
        </div>
    );
}
