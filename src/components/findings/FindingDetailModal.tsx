// src/components/findings/FindingDetailModal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Finding, formatDate } from '@/features/findings/services/findings.service';
import { useRouter } from 'next/navigation';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { FindingDetailModalHeader } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  ArrowSquareOut,
  Terminal,
  Link as LinkIcon,
  ShieldWarning,
  Tag,
  ArrowSquareUpRight,
  Info,
} from '@phosphor-icons/react';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

// ── Reference Link Parser ─────────────────────────────────────────────────────
// Extracts URLs from raw evidence text or meta_info references array

function extractReferences(finding: Finding): string[] {
  const refs: string[] = [];

  // 1. meta_info.references array
  const meta = finding.meta_info as Record<string, unknown> | null;
  if (meta?.references && Array.isArray(meta.references)) {
    for (const r of meta.references) {
      if (typeof r === 'string' && r.startsWith('http')) refs.push(r);
    }
  }

  // 2. meta_info.reference (single string)
  if (meta?.reference && typeof meta.reference === 'string' && meta.reference.startsWith('http')) {
    refs.push(meta.reference);
  }

  // 3. Scan URLs out of evidence text
  if (finding.evidence) {
    const urlRegex = /https?:\/\/[^\s"'<>]+/g;
    const matches = finding.evidence.match(urlRegex) || [];
    for (const url of matches) {
      if (!refs.includes(url)) refs.push(url);
    }
  }

  // Deduplicate & limit to 10
  return [...new Set(refs)].slice(0, 10);
}

// ── Section Wrapper ───────────────────────────────────────────────────────────
function Section({
  icon,
  title,
  accent,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border shadow-2xs overflow-hidden ${
        accent
          ? 'border-[var(--accent-border)] bg-[var(--bg-card)]'
          : 'border-[var(--border-default)] bg-[var(--bg-card)]'
      }`}
    >
      <div
        className={`flex items-center gap-2 px-4 py-2.5 border-b ${
          accent
            ? 'border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
        }`}
      >
        <span className={accent ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>{icon}</span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{title}</span>
      </div>
      <div className="px-4 py-4">{children}</div>
    </div>
  );
}

// ── Meta chips (CVE, CVSS, CWE, OWASP) ───────────────────────────────────────
function MetaChips({ finding }: { finding: Finding }) {
  const chips: { label: string; value: string; color: string; bg: string; border: string }[] = [];

  if (finding.cve_ids?.length) {
    for (const cve of finding.cve_ids) {
      chips.push({ label: 'CVE', value: cve, color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' });
    }
  }
  if (finding.cvss_score != null) {
    const score = Number(finding.cvss_score).toFixed(1);
    const severity =
      Number(score) >= 9 ? { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' }
      : Number(score) >= 7 ? { color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' }
      : Number(score) >= 4 ? { color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)', border: 'var(--sev-medium-border)' }
      : { color: 'var(--sev-low-text)', bg: 'var(--sev-low-bg)', border: 'var(--sev-low-border)' };
    chips.push({ label: 'CVSS', value: score, ...severity });
  }
  if (finding.cwe_id) {
    chips.push({ label: 'CWE', value: finding.cwe_id, color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' });
  }
  if (finding.owasp_category) {
    chips.push({ label: 'OWASP', value: finding.owasp_category, color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' });
  }

  if (!chips.length) return null;

  return (
    <Section icon={<Tag size={13} />} title="Security Identifiers">
      <div className="flex flex-wrap gap-2">
        {chips.map((chip, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
            style={{ color: chip.color, background: chip.bg, border: `1px solid ${chip.border}` }}
          >
            <span className="opacity-70 text-[10px] font-bold uppercase">{chip.label}</span>
            <span className="font-mono">{chip.value}</span>
          </span>
        ))}
        {finding.cvss_vector && (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)] break-all">
            {finding.cvss_vector}
          </span>
        )}
      </div>
    </Section>
  );
}

export default function FindingDetailModal({ finding, onClose, onStatusChange }: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);
  const trapRef = useFocusTrap(true);
  const titleId = 'finding-modal-title';

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const existingRemediation =
    raw && !raw.__error__
      ? (raw as unknown as Parameters<typeof AIAnalysisPanel>[0]['initialData'])
      : null;

  const references = extractReferences(finding);

  // ── Keyboard handler + body scroll lock ──────────────────────────────────
  useEffect(() => {
    // Lock background scroll
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    // Compensate for scrollbar disappearing to prevent layout shift
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', handler);
    };
  }, [onClose]);

  const handleStatusChange = async (newStatus: Finding['status']) => {
    if (updating || currentStatus === newStatus) return;
    setUpdating(true);
    setStatusError(null);
    setSaveOk(false);
    const result = await onStatusChange(finding.id, newStatus);
    if (result.success) {
      setCurrentStatus(newStatus);
      setSaveOk(true);
      if (newStatus !== 'fixed') setTimeout(() => setSaveOk(false), 2000);
    } else {
      setStatusError(result.error || 'Failed to update status');
    }
    setUpdating(false);
  };

  const openInFindingsWorkspace = () => {
    onClose();
    router.push(`/dashboard/findings?search=${encodeURIComponent(finding.title)}`);
  };

  const hasSecurityIds = !!(
    finding.cve_ids?.length ||
    finding.cvss_score != null ||
    finding.cwe_id ||
    finding.owasp_category
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/65 backdrop-blur-[3px] flex items-end sm:items-center justify-center sm:p-6 animate-fadeIn"
      style={{ zIndex: 'var(--z-dialog, 600)' }}
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl bg-[var(--bg-primary)] border border-[var(--border-default)] sm:rounded-2xl rounded-t-2xl overflow-hidden flex flex-col shadow-2xl animate-fadeUp font-sans"
        style={{
          maxHeight: 'min(92vh, calc(100vh - 32px))',
        }}
      >
        {/* ── Header ── */}
        <FindingDetailModalHeader
          titleId={titleId}
          finding={finding}
          currentStatus={currentStatus}
          updating={updating}
          onClose={onClose}
          onStatusChange={handleStatusChange}
          onOpenInvestigation={openInFindingsWorkspace}
        />

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4 bg-[var(--bg-primary)]">

          {/* 1. VULNERABILITY DESCRIPTION — first thing a user needs */}
          {finding.description && (
            <Section icon={<Info size={13} />} title="Vulnerability Description">
              <p className="text-sm leading-relaxed text-[var(--text-primary)] m-0 whitespace-pre-wrap">
                {finding.description}
              </p>
            </Section>
          )}

          {/* 2. SECURITY IDENTIFIERS — CVE, CVSS, CWE, OWASP */}
          {hasSecurityIds && <MetaChips finding={finding} />}

          {/* 3. AI REMEDIATION — on-demand, zero token cost until triggered */}
          <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] shadow-2xs overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)]">
              <ShieldWarning size={13} weight="fill" className="text-[var(--accent-primary)]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                AI Remediation & Fix Plan
              </span>
              <span className="ml-auto text-[10px] font-mono text-[var(--text-muted)] opacity-70">
                Zero-Token until Triggered
              </span>
            </div>
            <div className="px-4 py-4">
              <AIAnalysisPanel findingId={finding.id} initialData={existingRemediation} compact />
            </div>
          </div>

          {/* 4. RAW EVIDENCE & PROOF OF CONCEPT */}
          {finding.evidence && (
            <Section icon={<Terminal size={13} />} title="Raw Evidence & Proof of Concept">
              <pre className="font-mono text-xs leading-relaxed p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] whitespace-pre-wrap break-all overflow-x-auto m-0 max-h-52">
                {finding.evidence}
              </pre>
            </Section>
          )}

          {/* 5. REFERENCES — extracted URLs */}
          {references.length > 0 && (
            <Section icon={<LinkIcon size={13} />} title="References & External Resources">
              <div className="flex flex-col gap-1.5">
                {references.map((url, i) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-start gap-2 text-xs text-[var(--accent-primary-text)] hover:underline break-all no-underline"
                  >
                    <ArrowSquareUpRight
                      size={13}
                      className="flex-shrink-0 mt-0.5 text-[var(--accent-primary)] group-hover:opacity-80 transition-opacity"
                    />
                    <span>{url}</span>
                  </a>
                ))}
              </div>
            </Section>
          )}

          {/* 6. ANALYST NOTES */}
          {finding.notes && (
            <Section icon={<Info size={13} />} title="Analyst Notes">
              <p className="text-xs sm:text-sm leading-relaxed m-0 text-[var(--text-secondary)] whitespace-pre-wrap">
                {finding.notes}
              </p>
            </Section>
          )}

          {/* 7. Compliance Tags */}
          {finding.compliance_tags && finding.compliance_tags.length > 0 && (
            <Section icon={<Tag size={13} />} title="Compliance Frameworks">
              <div className="flex flex-wrap gap-2">
                {finding.compliance_tags.map((tag, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]"
                    title={tag.title || tag.name}
                  >
                    {tag.framework && <span className="opacity-60 mr-1">{tag.framework}·</span>}
                    {tag.name}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* Status error */}
          {statusError && (
            <div className="flex items-center gap-2 p-3 text-xs font-semibold text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] rounded-xl">
              {statusError}
            </div>
          )}

          {/* Fixed success banner */}
          {saveOk && currentStatus === 'fixed' && (
            <div className="p-4 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs sm:text-sm text-[var(--status-success)] font-semibold">
                Marked as fixed — re-scan to verify remediation.
              </span>
              {finding.scan_info?.target && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(
                      `/dashboard/scans/new?target=${encodeURIComponent(finding.scan_info!.target!)}&preset=quick`
                    );
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between flex-shrink-0 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-muted)]">
            <p className="m-0">
              Created: {formatDate(finding.created_at)}
              {finding.updated_at && <span> · Updated: {formatDate(finding.updated_at)}</span>}
            </p>
            <button
              type="button"
              onClick={openInFindingsWorkspace}
              className="inline-flex items-center gap-1 bg-transparent border-none text-[var(--accent-primary-text)] hover:underline text-xs font-bold cursor-pointer p-0"
            >
              <ArrowSquareOut size={13} />
              <span>Open in Investigation Console</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
