'use client';

import React from 'react';
import { Tag } from '@phosphor-icons/react';
import type { Finding } from '@/features/findings/services/findings.service';
import { FindingSection } from './FindingCopyButton';

export function FindingMetaChips({ finding, inline }: { finding: Finding; inline?: boolean }) {
  const validCves = (finding.cve_ids || []).filter((c) => Boolean(c && typeof c === 'string' && c.trim().length > 0));
  const hasCve = validCves.length > 0;
  const hasCvss = finding.cvss_score != null && !isNaN(Number(finding.cvss_score));
  const hasCwe = Boolean(finding.cwe_id && typeof finding.cwe_id === 'string' && finding.cwe_id.trim().length > 0);
  const hasOwasp = Boolean(finding.owasp_category && typeof finding.owasp_category === 'string' && finding.owasp_category.trim().length > 0);
  const hasVector = Boolean(finding.cvss_vector && typeof finding.cvss_vector === 'string' && finding.cvss_vector.trim().length > 0);

  if (!hasCve && !hasCvss && !hasCwe && !hasOwasp && !hasVector) return null;

  const score = hasCvss ? Number(finding.cvss_score).toFixed(1) : null;
  const scoreNum = score ? Number(score) : 0;
  const cvssSeverity =
    scoreNum >= 9 ? { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' }
    : scoreNum >= 7 ? { color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' }
    : scoreNum >= 4 ? { color: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' }
    : { color: 'var(--sev-low-text)', bg: 'var(--sev-low-bg)', border: 'var(--sev-low-border)' };

  const content = (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {score !== null && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold"
          style={{ color: cvssSeverity.color, background: cvssSeverity.bg, border: `1px solid ${cvssSeverity.border}` }}
        >
          <span className="opacity-75 text-[10px] font-bold uppercase tracking-wider">CVSS</span>
          <span className="font-mono font-bold">{score}</span>
        </span>
      )}

      {validCves.map((cve, i) => (
        <a
          key={i}
          href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve.toUpperCase())}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold hover:underline no-underline shadow-2xs transition-all"
          style={{ color: 'var(--sev-high-text)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)' }}
          title="Open in NIST National Vulnerability Database"
        >
          <span className="font-mono font-bold">{cve.toUpperCase()}</span>
          <span className="text-[10px] opacity-70">↗</span>
        </a>
      ))}

      {hasCwe && (
        <a
          href={`https://cwe.mitre.org/data/definitions/${finding.cwe_id!.replace(/^CWE-?/i, '')}.html`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] no-underline transition-all"
          title="Open in MITRE CWE Database"
        >
          <span className="opacity-75 text-[10px] font-bold uppercase text-[var(--accent-primary-text)]">CWE</span>
          <span className="font-mono font-bold">
            {finding.cwe_id!.replace(/^CWE-?/i, '')}
          </span>
          <span className="text-[10px] opacity-50">↗</span>
        </a>
      )}

      {hasOwasp && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
          <span className="opacity-75 text-[10px] font-bold uppercase text-[var(--accent-primary-text)]">OWASP</span>
          <span className="font-mono font-semibold">
            {finding.owasp_category!.replace(/^OWASP-?/i, '')}
          </span>
        </span>
      )}

      {hasVector && (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)] break-all">
          {finding.cvss_vector}
        </span>
      )}
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <FindingSection icon={<Tag size={14} weight="bold" />} title="Security Identifiers">
      {content}
    </FindingSection>
  );
}
