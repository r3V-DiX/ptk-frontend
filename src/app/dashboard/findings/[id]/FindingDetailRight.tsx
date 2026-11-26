'use client';
// src/app/dashboard/findings/[id]/FindingDetailRight.tsx
// Right column: Ownership, Risk summary, Identifiers, Compliance, Scan Telemetry.

import React from 'react';
import Link from 'next/link';
import {
  ShieldWarning,
  Tag,
  CheckCircle,
  Pulse,
  ArrowSquareOut,
  Users,
  HardDrives,
  Globe,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { formatDate } from '@/features/findings/services/findings.service';
import { STATUS_CFG, cvssColor, cvssLabel } from '@/components/findings/findings-shared';
import { ageLabelVerbose } from '@/lib/utils/time';
import { MetadataRow } from '@/components/investigation/primitives';
import FindingAssigneeControl from '@/components/findings/FindingAssigneeControl';
import { getToolDisplayName } from '@/lib/config/tools';

interface Props {
  finding: Finding;
  status: Finding['status'];
  onFindingUpdate?: (updated: Finding) => void;
}

const cardStyle: React.CSSProperties = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-lg)',
  overflow: 'hidden',
};

const CardHeader = ({ icon, title }: { icon: React.ReactNode; title: string }) => (
  <div
    style={{
      padding: '12px 18px',
      borderBottom: '1px solid var(--border-default)',
      background: 'var(--bg-elevated)',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
    }}
  >
    {icon}
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.07em',
        color: 'var(--text-muted)',
      }}
    >
      {title}
    </span>
  </div>
);

export default function FindingDetailRight({ finding, status, onFindingUpdate }: Props) {
  const occ = finding.occurrence_count ?? 1;
  const hasRiskIds = !!(finding.owasp_category || finding.cwe_id || finding.cve_ids?.length || finding.cvss_vector);
  const stCfg = STATUS_CFG[status as keyof typeof STATUS_CFG];

  return (
    <div style={{ position: 'sticky', top: 70, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Card 0 — Ownership & Assignee */}
      <div style={cardStyle}>
        <CardHeader icon={<Users size={14} color="var(--text-muted)" />} title="Ownership & Triage" />
        <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Assignee</span>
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
              Unassigned finding
            </p>
          )}
        </div>
      </div>

      {/* Card A — Risk Summary */}
      <div style={cardStyle}>
        <CardHeader icon={<ShieldWarning size={14} color="var(--text-muted)" />} title="Risk Metric Summary" />
        <div style={{ padding: '16px 18px' }}>
          {/* CVSS Section */}
          {finding.cvss_score != null && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <p
                  style={{
                    fontSize: 9,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--text-muted)',
                    margin: '0 0 2px',
                    fontWeight: 700,
                  }}
                >
                  CVSS 3.1 BASE
                </p>
                <span
                  style={{
                    fontSize: 26,
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    color: cvssColor(finding.cvss_score),
                    lineHeight: 1,
                  }}
                >
                  {finding.cvss_score.toFixed(1)}
                </span>
                <p style={{ fontSize: 11, fontWeight: 600, color: cvssColor(finding.cvss_score), margin: '2px 0 0' }}>
                  {cvssLabel(finding.cvss_score)}
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                <div
                  style={{
                    width: 80,
                    height: 6,
                    borderRadius: 3,
                    background: 'var(--bg-elevated)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${(finding.cvss_score / 10) * 100}%`,
                      background: cvssColor(finding.cvss_score),
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: 80 }}>
                  <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>0.0</span>
                  <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>10.0</span>
                </div>
              </div>
            </div>
          )}

          {/* Stats 2×2 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
            {[
              { label: 'Occurrences', value: `×${occ}`, accent: occ > 1 },
              { label: 'Age', value: ageLabelVerbose(finding.first_seen || finding.created_at), accent: false },
              { label: 'First Seen', value: formatDate(finding.first_seen || finding.created_at), accent: false },
              { label: 'Last Seen', value: formatDate(finding.last_seen || finding.updated_at || finding.created_at), accent: false },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  padding: '8px 10px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <p
                  style={{
                    fontSize: 9,
                    color: 'var(--text-muted)',
                    margin: '0 0 2px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontWeight: 600,
                  }}
                >
                  {s.label}
                </p>
                <p
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: s.accent ? 'var(--accent-primary)' : 'var(--text-primary)',
                    margin: 0,
                  }}
                >
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          {/* Current status */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Current Status
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
                color: stCfg?.color ?? 'var(--text-muted)',
                background: stCfg?.bg ?? 'var(--bg-elevated)',
                border: `1px solid ${stCfg?.border ?? 'var(--border-default)'}`,
              }}
            >
              {stCfg?.label ?? status}
            </span>
          </div>
        </div>
      </div>

      {/* Card B — Risk Identifiers */}
      {hasRiskIds && (
        <div style={cardStyle}>
          <CardHeader icon={<Tag size={14} color="var(--text-muted)" />} title="Vulnerability Identifiers" />
          <div style={{ padding: '14px 18px' }}>
            {[
              finding.owasp_category && {
                label: 'OWASP',
                el: (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--accent-subtle)',
                      color: 'var(--accent-primary)',
                      border: '1px solid var(--accent-border)',
                      maxWidth: 160,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {finding.owasp_category}
                  </span>
                ),
              },
              finding.cwe_id && (() => {
                const cweNum = finding.cwe_id.replace(/\D/g, '');
                const cweUrl = cweNum ? `https://cwe.mitre.org/data/definitions/${cweNum}.html` : 'https://cwe.mitre.org';
                return {
                  label: 'CWE',
                  el: (
                    <a
                      href={cweUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        fontFamily: 'var(--font-mono)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--status-info-bg)',
                        color: 'var(--status-info)',
                        border: '1px solid var(--status-info-border)',
                        textDecoration: 'none',
                      }}
                    >
                      {finding.cwe_id}
                    </a>
                  ),
                };
              })(),
              (finding.cve_ids?.length ?? 0) > 0 && {
                label: 'CVE',
                el: (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                    {finding.cve_ids!.map((cve) => (
                      <a
                        key={cve}
                        href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: 11,
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-default)',
                          textDecoration: 'none',
                        }}
                      >
                        {cve}
                      </a>
                    ))}
                  </div>
                ),
              },
              finding.cvss_vector && {
                label: 'VECTOR',
                el: (
                  <span
                    title={finding.cvss_vector}
                    style={{
                      fontSize: 10,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: 160,
                      display: 'inline-block',
                    }}
                  >
                    {finding.cvss_vector}
                  </span>
                ),
              },
            ]
              .filter((r): r is { label: string; el: React.JSX.Element } => Boolean(r))
              .map((row, i, arr) => (
                <MetadataRow key={row.label} label={row.label} isLast={i === arr.length - 1}>
                  {row.el}
                </MetadataRow>
              ))}
          </div>
        </div>
      )}

      {/* Card C — Compliance */}
      {finding.compliance_tags && finding.compliance_tags.length > 0 && (
        <div style={cardStyle}>
          <CardHeader icon={<CheckCircle size={14} color="var(--text-muted)" />} title="Compliance Frameworks" />
          <div style={{ padding: '14px 18px', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {finding.compliance_tags.map((tag, i) => (
              <span
                key={i}
                title={`${tag.name} — Req ${tag.req}: ${tag.title}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 10,
                  fontWeight: 600,
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-default)',
                }}
              >
                <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>{tag.short}</span>
                <span>{tag.req}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Card D — Scan Telemetry */}
      <div style={cardStyle}>
        <CardHeader icon={<Pulse size={14} color="var(--text-muted)" />} title="Scan Source Telemetry" />
        <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Target Asset
            </p>
            <p style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', margin: 0, fontWeight: 600 }}>
              {finding.scan_info?.target ?? finding.target ?? '—'}
            </p>
          </div>
          {((finding as any).corroborated_by || (finding as any).tools || finding.tool) && (
            <div>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Tool Engine(s)
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                {Array.isArray((finding as any).corroborated_by || (finding as any).tools) ? (
                  ((finding as any).corroborated_by || (finding as any).tools).map((t: string) => (
                    <span
                      key={t}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        fontFamily: 'var(--font-mono)',
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-elevated)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--border-default)',
                      }}
                    >
                      {getToolDisplayName(t)}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, fontFamily: 'var(--font-mono)' }}>
                    {getToolDisplayName(finding.tool)}
                  </span>
                )}
              </div>
            </div>
          )}
          {((finding as any).confidence === 'confirmed' || ((finding as any).corroboration_count ?? 1) >= 2) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 8px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--status-success-bg)',
                border: '1px solid var(--status-success-border)',
                color: 'var(--status-success)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              <CheckCircle size={13} weight="fill" />
              <span>Multi-Engine Corroborated</span>
            </div>
          )}
          {finding.scan_id && (
            <div style={{ paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
              <Link
                href={`/dashboard/scans/${finding.scan_id}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  color: 'var(--accent-primary)',
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Open Parent Scan Report
                <ArrowSquareOut size={12} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
