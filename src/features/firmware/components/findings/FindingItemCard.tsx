'use client';

import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Copy,
  Check,
  Code2,
  ExternalLink,
  Flame,
  FolderTree,
} from 'lucide-react';
import type { FirmwareFinding } from '../../types';
import {
  cleanFindingText,
  getCategoryIcon,
  getSeverityBadge,
  renderCisaKevBadge,
  renderEpssChip,
} from './findingUtils';
import { FIRMWARE_THEME, getEpssTextColor } from './firmwareThemeHelper';

interface FindingItemCardProps {
  finding: FirmwareFinding;
  isExpanded: boolean;
  copiedId: string | null;
  onToggleExpand: (id: string) => void;
  onCopyText: (text: string, key: string, e: React.MouseEvent) => void;
  onInspectFile?: (filePath: string) => void;
}

export function FindingItemCard({
  finding: f,
  isExpanded,
  copiedId,
  onToggleExpand,
  onCopyText,
  onInspectFile,
}: FindingItemCardProps) {
  const isCritical = f.severity.toLowerCase() === 'critical';
  const isHigh = f.severity.toLowerCase() === 'high';
  const isMedium = f.severity.toLowerCase() === 'medium';
  const cleanedTitle = cleanFindingText(f.title);
  const cleanedDesc = cleanFindingText(f.description);

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden shadow-xs hover:shadow-sm ${
        isCritical
          ? 'border-rose-500/40 bg-rose-500/[0.03] dark:bg-rose-500/[0.05] hover:border-rose-500/60'
          : isHigh
          ? 'border-orange-500/40 bg-orange-500/[0.03] dark:bg-orange-500/[0.05] hover:border-orange-500/60'
          : isMedium
          ? 'border-amber-500/40 bg-amber-500/[0.03] dark:bg-amber-500/[0.05] hover:border-amber-500/60'
          : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-indigo-500/40'
      }`}
    >
      {/* Finding Header Item */}
      <div
        onClick={() => onToggleExpand(f.id)}
        className="p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer select-none hover:bg-[var(--bg-elevated)]/40 transition-colors"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`size-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
              isCritical
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                : isHigh
                ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                : isMedium
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
            }`}
          >
            {getCategoryIcon(f.category, f.severity)}
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {getSeverityBadge(f.severity)}

              {f.is_cisa_kev && renderCisaKevBadge()}

              {f.epss_score !== undefined && renderEpssChip(f.epss_score, f.epss_percentile)}

              {f.cwe && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                  {f.cwe}
                </span>
              )}

              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                · {f.category}
              </span>
            </div>

            <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 leading-snug">
              {cleanedTitle}
            </h4>

            {f.file_path && (
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] pt-0.5 flex-wrap">
                <span className={FIRMWARE_THEME.targetPath.label}>Target:</span>
                <span className={FIRMWARE_THEME.targetPath.pill}>
                  {f.file_path}
                  {f.line_number ? `:L${f.line_number}` : ''}
                </span>

                {onInspectFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectFile(f.file_path!);
                    }}
                    className={FIRMWARE_THEME.targetPath.inspectButton}
                    title="Open and inspect file in RootFS Filesystem Explorer"
                  >
                    <FolderTree size={12} />
                    <span>Inspect in Explorer</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[var(--text-muted)] shrink-0 pt-1">
          <div className="size-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center transition-colors">
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </div>
        </div>
      </div>

      {/* Expanded Details Body */}
      {isExpanded && (
        <div className="px-5 pb-5 pt-3 border-t border-[var(--border-default)] bg-[var(--bg-card)]/90 space-y-4 text-xs animate-in fade-in duration-150">
          {/* Vulnerability Analysis */}
          {cleanedDesc && (
            <div className="space-y-1">
              <span className="font-bold text-[var(--text-primary)] text-xs tracking-wide uppercase font-mono">
                Vulnerability &amp; Threat Analysis:
              </span>
              <p className="text-[var(--text-secondary)] text-xs leading-relaxed m-0 pt-0.5">
                {cleanedDesc}
              </p>
            </div>
          )}

          {/* Threat Intelligence & Exploitability Panel */}
          {(f.cve_id || f.is_cisa_kev || f.epss_score !== undefined || f.exploit_url) && (
            <div className={FIRMWARE_THEME.threatPanel.container}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className={FIRMWARE_THEME.threatPanel.title}>
                  <Flame size={14} className="shrink-0" />
                  <span>Threat Intelligence &amp; Exploitability</span>
                </div>

                {f.exploit_url && (
                  <a
                    href={f.exploit_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={FIRMWARE_THEME.threatPanel.pocButton}
                  >
                    <ExternalLink size={12} />
                    <span>View Public Exploit PoC</span>
                  </a>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                {f.cve_id && (
                  <div className={FIRMWARE_THEME.threatPanel.statCard}>
                    <span className={FIRMWARE_THEME.threatPanel.statLabel}>CVE Identifier</span>
                    <span className={FIRMWARE_THEME.threatPanel.statVal}>
                      {f.cve_id}
                    </span>
                  </div>
                )}

                <div className={FIRMWARE_THEME.threatPanel.statCard}>
                  <span className={FIRMWARE_THEME.threatPanel.statLabel}>CISA KEV Catalog</span>
                  <span className={`font-bold block ${f.is_cisa_kev ? FIRMWARE_THEME.threatPanel.cisaActive : FIRMWARE_THEME.threatPanel.cisaInactive}`}>
                    {f.is_cisa_kev ? 'ACTIVELY EXPLOITED' : 'Not Listed'}
                  </span>
                </div>

                {f.epss_score !== undefined && (
                  <div className={FIRMWARE_THEME.threatPanel.statCard}>
                    <span className={FIRMWARE_THEME.threatPanel.statLabel}>EPSS Probability</span>
                    <span className={`block ${getEpssTextColor(f.epss_score)}`}>
                      {(f.epss_score * 100).toFixed(1)}% (30-day)
                    </span>
                  </div>
                )}

                {f.epss_percentile !== undefined && (
                  <div className={FIRMWARE_THEME.threatPanel.statCard}>
                    <span className={FIRMWARE_THEME.threatPanel.statLabel}>EPSS Percentile Rank</span>
                    <span className={FIRMWARE_THEME.threatPanel.statVal}>
                      {(f.epss_percentile * 100).toFixed(0)}th Percentile
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Evidence Snippet Terminal View */}
          {f.evidence_snippet && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--text-primary)] text-xs tracking-wide uppercase font-mono flex items-center gap-1.5">
                  <Code2 size={14} className="text-indigo-600 dark:text-indigo-400" />
                  <span>Evidence &amp; Secret Trace:</span>
                </span>

                <button
                  type="button"
                  onClick={(e) => onCopyText(f.evidence_snippet!, `ev-${f.id}`, e)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                >
                  {copiedId === `ev-${f.id}` ? (
                    <>
                      <Check size={12} className="text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>

              {/* Dark Terminal Window */}
              <div className={FIRMWARE_THEME.terminal.window}>
                <div className={FIRMWARE_THEME.terminal.header}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="size-2.5 rounded-full bg-rose-500/80" />
                      <span className="size-2.5 rounded-full bg-amber-500/80" />
                      <span className="size-2.5 rounded-full bg-emerald-500/80" />
                    </div>
                    <span className={FIRMWARE_THEME.terminal.title}>
                      {f.file_path || 'extracted_rootfs_trace'}
                    </span>
                  </div>

                  {f.line_number && (
                    <span className={FIRMWARE_THEME.terminal.badge}>
                      Line {f.line_number}
                    </span>
                  )}
                </div>

                <pre className={FIRMWARE_THEME.terminal.pre}>
                  <code>{f.evidence_snippet}</code>
                </pre>
              </div>
            </div>
          )}

          {/* Remediation Guidance Card */}
          {f.remediation && (
            <div className={FIRMWARE_THEME.remediation.container}>
              <div className={FIRMWARE_THEME.remediation.header}>
                <div className="flex items-center gap-2">
                  <div className="size-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <ShieldCheck size={14} strokeWidth={2.5} />
                  </div>
                  <span className={FIRMWARE_THEME.remediation.title}>
                    Remediation &amp; Mitigation Guidance
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => onCopyText(f.remediation!, `rem-${f.id}`, e)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                >
                  {copiedId === `rem-${f.id}` ? (
                    <>
                      <Check size={12} className="text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy Guidance</span>
                    </>
                  )}
                </button>
              </div>

              <div className={FIRMWARE_THEME.remediation.body}>
                <p className={FIRMWARE_THEME.remediation.bodyText}>
                  {f.remediation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
