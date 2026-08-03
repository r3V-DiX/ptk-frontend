'use client';
// src/app/dashboard/findings/[id]/FindingDetailRight.tsx
// Right column: ownership, risk summary, identifiers, compliance, scan ref.

import React from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Tag, CheckCircle, Activity, ArrowRight, Users } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { formatDate } from '@/features/findings/services/findings.service';
import { STATUS_CFG, cvssColor, cvssLabel } from '@/components/findings/findings-shared';
import { ageLabelVerbose } from '@/lib/utils/time';
import { MetadataRow } from '@/components/investigation/primitives';
import FindingAssigneeControl from '@/components/findings/FindingAssigneeControl';

interface Props {
    finding:          Finding;
    status:           Finding['status'];
    onFindingUpdate?: (updated: Finding) => void;
}

const card: React.CSSProperties = {
    background:   'var(--bg-card)',
    border:       '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    overflow:     'hidden',
};

const CardHeader = ({ icon, title }: { icon: React.ReactNode; title: string }) => (
    <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon}
        <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{title}</span>
    </div>
);

export default function FindingDetailRight({ finding, status, onFindingUpdate }: Props) {
    const router = useRouter();
    const occ    = finding.occurrence_count ?? 1;
    const hasRiskIds = !!(finding.owasp_category || finding.cwe_id || finding.cve_ids?.length || finding.cvss_vector);
    const stCfg  = STATUS_CFG[status as keyof typeof STATUS_CFG];

    return (
        <div style={{ position: 'sticky', top: 64, display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Card 0 — Ownership */}
            <div style={card}>
                <CardHeader icon={<Users size={12} color="var(--text-muted)" />} title="Ownership" />
                <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>Assignee</span>
                        <FindingAssigneeControl
                            finding={finding}
                            onUpdated={onFindingUpdate ?? (() => {})}
                            disabled={!onFindingUpdate}
                        />
                    </div>
                    {finding.assigned_by && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>Assigned by</span>
                            <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>
                                {finding.assigned_by.name || '—'}
                            </span>
                        </div>
                    )}
                    {finding.assigned_at && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>Assigned at</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                {formatDate(finding.assigned_at, true)}
                            </span>
                        </div>
                    )}
                    {!finding.assigned_to && !finding.assigned_at && (
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontStyle: 'italic' }}>
                            No assignee yet
                        </p>
                    )}
                </div>
            </div>

            {/* Card A — Risk Summary */}
            <div style={card}>
                <CardHeader icon={<ShieldAlert size={12} color="var(--text-muted)" />} title="Risk Summary" />
                <div style={{ padding: '16px 20px' }}>

                    {/* CVSS section */}
                    {finding.cvss_score != null && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                            <div>
                                <p style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 2px' }}>CVSS SCORE</p>
                                <span style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-mono)', color: cvssColor(finding.cvss_score), lineHeight: 1 }}>
                                    {finding.cvss_score.toFixed(1)}
                                </span>
                                <p style={{ fontSize: 11, fontWeight: 600, color: cvssColor(finding.cvss_score), margin: '2px 0 0' }}>{cvssLabel(finding.cvss_score)}</p>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                                <div style={{ width: 80, height: 8, borderRadius: 4, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${(finding.cvss_score / 10) * 100}%`, background: cvssColor(finding.cvss_score), transition: 'width 0.4s ease' }} />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', width: 80 }}>
                                    <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>0</span>
                                    <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>10</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Stats 2×2 */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                        {([
                            { label: 'Occurrences', value: String(occ),  accent: occ > 1 },
                            { label: 'First seen',  value: formatDate(finding.first_seen  || finding.created_at, true), accent: false },
                            { label: 'Last seen',   value: formatDate(finding.last_seen   || finding.updated_at  || finding.created_at, true), accent: false },
                            { label: 'Age',         value: ageLabelVerbose(finding.first_seen    || finding.created_at), accent: false },
                        ] as { label: string; value: string; accent: boolean }[]).map(s => (
                            <div key={s.label} style={{ padding: '10px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</p>
                                <p style={{ fontSize: 14, fontWeight: 600, color: s.accent ? 'var(--accent-primary-text)' : 'var(--text-primary)', margin: 0 }}>{s.value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Current status */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Status</span>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 'var(--radius-sm)', color: stCfg?.color ?? 'var(--text-muted)', background: stCfg?.bg ?? 'var(--bg-elevated)', border: `1px solid ${stCfg?.border ?? 'var(--border-default)'}` }}>
                            {stCfg?.label ?? status}
                        </span>
                    </div>
                </div>
            </div>

            {/* Card B — Risk Identifiers */}
            {hasRiskIds && (
                <div style={card}>
                    <CardHeader icon={<Tag size={12} color="var(--text-muted)" />} title="Risk Identifiers" />
                    <div style={{ padding: '16px 20px' }}>
                        {[
                            finding.owasp_category && {
                                label: 'OWASP',
                                el: <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-subtle)', color: 'var(--accent-primary-text)', border: '1px solid var(--accent-border)' }}>{finding.owasp_category}</span>,
                            },
                            finding.cwe_id && {
                                label: 'CWE',
                                el: <a href={`https://cwe.mitre.org/data/definitions/${finding.cwe_id.replace(/\D/g, '')}.html`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '3px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--status-info-bg)', color: 'var(--status-info)', border: '1px solid var(--status-info-bg)', textDecoration: 'none' }}>{finding.cwe_id}</a>,
                            },
                            (finding.cve_ids?.length ?? 0) > 0 && {
                                label: 'CVE',
                                el: <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                                    {finding.cve_ids!.map(cve => <a key={cve} href={`https://nvd.nist.gov/vuln/detail/${cve}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', textDecoration: 'none' }}>{cve}</a>)}
                                </div>,
                            },
                            finding.cvss_vector && {
                                label: 'VECTOR',
                                el: <span title={finding.cvss_vector} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180, display: 'inline-block' }}>{finding.cvss_vector}</span>,
                            },
                        ].filter((r): r is { label: string; el: React.JSX.Element } => Boolean(r)).map((row, i, arr) => (
                            <MetadataRow key={row.label} label={row.label} isLast={i === arr.length - 1}>
                                {row.el}
                            </MetadataRow>
                        ))}
                    </div>
                </div>
            )}

            {/* Card C — Compliance */}
            {finding.compliance_tags && finding.compliance_tags.length > 0 && (
                <div style={card}>
                    <CardHeader icon={<CheckCircle size={12} color="var(--text-muted)" />} title="Compliance" />
                    <div style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {finding.compliance_tags.map((tag, i) => (
                            <span key={i} title={`${tag.name} — Req ${tag.req}: ${tag.title}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 'var(--radius-sm)', fontSize: 11, fontWeight: 600, background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border-default)' }}>
                                <span style={{ fontWeight: 700 }}>{tag.short}</span>
                                <span style={{ opacity: 0.7 }}>{tag.req}</span>
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Card D — Scan Reference */}
            <div style={card}>
                <CardHeader icon={<Activity size={12} color="var(--text-muted)" />} title="From Scan" />
                <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>
                        <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scan ID</p>
                        <p style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', margin: 0, userSelect: 'text' }}>{finding.scan_id ?? '—'}</p>
                    </div>
                    <div>
                        <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target</p>
                        <p style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', margin: 0 }}>{finding.scan_info?.target ?? finding.target ?? '—'}</p>
                    </div>
                    {finding.tool && (
                        <div>
                            <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tool</p>
                            <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>{finding.tool}</p>
                        </div>
                    )}
                    {finding.scan_info?.scan_date && (
                        <div>
                            <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</p>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{formatDate(finding.scan_info.scan_date)}</p>
                        </div>
                    )}
                    {finding.scan_info?.status && (
                        <div>
                            <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</p>
                            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border-default)' }}>
                                {finding.scan_info.status}
                            </span>
                        </div>
                    )}
                    {finding.scan_id && (
                        <button onClick={() => router.push(`/dashboard/scans/${finding.scan_id}`)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 0', marginTop: 4, background: 'transparent', border: 'none', color: 'var(--accent-primary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
                            View Scan <ArrowRight size={13} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
