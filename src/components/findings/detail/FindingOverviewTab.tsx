'use client';

import React from 'react';
import { Tag, Info, Sparkle } from '@phosphor-icons/react';
import type { Finding } from '@/features/findings/services/findings.service';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { FindingSection } from './FindingCopyButton';
import { FindingMetaChips } from './FindingMetaChips';

export function FindingOverviewTab({
  finding,
  existingRemediation,
  hasRemediationLoaded,
}: {
  finding: Finding;
  existingRemediation: any;
  hasRemediationLoaded: boolean;
}) {
  const cleanDescription = (finding.description || '').trim();

  const hasSecurityIds = Boolean(
    (finding.cve_ids || []).some((c) => Boolean(c && typeof c === 'string' && c.trim().length > 0)) ||
    (finding.cvss_score != null && !isNaN(Number(finding.cvss_score))) ||
    (finding.cwe_id && typeof finding.cwe_id === 'string' && finding.cwe_id.trim().length > 0) ||
    (finding.owasp_category && typeof finding.owasp_category === 'string' && finding.owasp_category.trim().length > 0) ||
    (finding.cvss_vector && typeof finding.cvss_vector === 'string' && finding.cvss_vector.trim().length > 0)
  );

  return (
    <>
      {/* 1. Integrated Vulnerability Context Card (Description + Identifiers) */}
      {(cleanDescription.length > 0 || hasSecurityIds) && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-2xs flex flex-col gap-3">
          {/* Top bar with Identifiers */}
          {hasSecurityIds && (
            <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-subtle)] flex-wrap">
              <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                <Tag size={13} weight="bold" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Security Metrics &amp; IDs</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <FindingMetaChips finding={finding} inline />
              </div>
            </div>
          )}

          {/* Description */}
          {cleanDescription.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5 text-[var(--text-muted)]">
                <Info size={13} weight="bold" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Vulnerability Overview</span>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)] m-0 whitespace-pre-wrap">
                {cleanDescription}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 2. AI Remediation Fix Plan (Scrollable Container) */}
      <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] shadow-2xs overflow-hidden flex flex-col">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)] flex-shrink-0">
          <Sparkle size={14} weight="fill" className="text-[var(--accent-primary)]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            AI Remediation &amp; Fix Plan
          </span>
          <span className="ml-auto text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1.5 font-medium">
            {hasRemediationLoaded ? (
              <span className="inline-flex items-center gap-1 text-[var(--status-success)] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" />
                Analysis Ready
              </span>
            ) : (
              'On-Demand · Zero-Token'
            )}
          </span>
        </div>
        <div
          className="px-4 py-4 overflow-y-auto max-h-[320px] sm:max-h-[380px] overscroll-contain"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border-default) transparent',
          }}
        >
          <AIAnalysisPanel findingId={finding.id} initialData={existingRemediation} compact />
        </div>
      </div>

      {/* 3. Analyst Notes */}
      {finding.notes && (
        <FindingSection icon={<Info size={14} />} title="Analyst Notes">
          <p className="text-xs sm:text-[13px] leading-relaxed m-0 text-[var(--text-secondary)] whitespace-pre-wrap">
            {finding.notes}
          </p>
        </FindingSection>
      )}

      {/* 4. Compliance Frameworks */}
      {finding.compliance_tags && finding.compliance_tags.length > 0 && (
        <FindingSection icon={<Tag size={14} />} title="Compliance Frameworks">
          <div className="flex flex-wrap gap-2">
            {finding.compliance_tags.map((tag, i) => (
              <span
                key={i}
                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]"
                title={tag.title || tag.name}
              >
                {tag.framework && <span className="opacity-60 mr-1">{tag.framework}·</span>}
                {tag.name}
              </span>
            ))}
          </div>
        </FindingSection>
      )}
    </>
  );
}
