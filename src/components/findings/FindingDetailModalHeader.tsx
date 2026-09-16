// src/components/findings/FindingDetailModalHeader.tsx
'use client';

import React from 'react';
import {
  X,
  CalendarBlank,
  HardDrives,
  Sparkle,
  ShieldCheck,
  TerminalWindow,
  GlobeHemisphereEast,
  Bug,
  CaretLeft,
  CaretRight,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { extractCVE, formatDate } from '@/features/findings/services/findings.service';
import FindingSeverityBadge from './FindingSeverityBadge';
import { getToolDisplayName } from '@/lib/config/tools';

const STATUS_OPTIONS: { value: Finding['status']; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'fixed', label: 'Fixed' },
  { value: 'accepted_risk', label: 'Accepted Risk' },
  { value: 'false_positive', label: 'False Positive' },
];

const STATUS_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  open: { color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)', border: 'var(--sev-medium-border)' },
  fixed: { color: 'var(--status-success)', bg: 'var(--status-success-bg)', border: 'var(--status-success-border)' },
  accepted_risk: { color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' },
  false_positive: { color: 'var(--text-muted)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
};

export type FindingDetailTab = 'overview' | 'remediation' | 'evidence' | 'exploits' | 'references';

interface Props {
  titleId: string;
  finding: Finding;
  currentStatus: Finding['status'];
  updating: boolean;
  activeTab: FindingDetailTab;
  onTabChange: (tab: FindingDetailTab) => void;
  referencesCount: number;
  hasEvidence: boolean;
  hasAiRemediation?: boolean;
  onClose: () => void;
  onStatusChange: (status: Finding['status']) => void;
  onOpenInvestigation?: () => void;
  findingsList?: Finding[];
  onNavigateFinding?: (finding: Finding) => void;
}

export default function FindingDetailModalHeader({
  titleId,
  finding,
  currentStatus,
  updating,
  activeTab,
  onTabChange,
  referencesCount,
  hasEvidence,
  hasAiRemediation,
  onClose,
  onStatusChange,
  onOpenInvestigation,
  findingsList,
  onNavigateFinding,
}: Props) {
  const cve = extractCVE(finding.evidence);
  const toolName = finding.tool ? getToolDisplayName(finding.tool) : null;
  const meta = finding.meta_info as Record<string, unknown> | null;
  const host =
    finding.scan_info?.target ||
    (typeof meta?.host === 'string' ? meta.host : null) ||
    (typeof meta?.target === 'string' ? meta.target : null) ||
    finding.target ||
    null;
  const currentIndex = findingsList ? findingsList.findIndex((f) => f.id === finding.id) : -1;
  const totalFindings = findingsList ? findingsList.length : 0;

  const handlePrev = () => {
    if (findingsList && onNavigateFinding && currentIndex > 0) {
      onNavigateFinding(findingsList[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (findingsList && onNavigateFinding && currentIndex < totalFindings - 1) {
      onNavigateFinding(findingsList[currentIndex + 1]);
    }
  };

  return (
    <div className="border-b border-[var(--border-default)] bg-[var(--bg-card)] flex-shrink-0">
      {/* Top Header Row */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-center justify-between gap-3 mb-2.5 flex-wrap">
          <div className="flex flex-wrap items-center gap-2">
            <FindingSeverityBadge severity={finding.effective_severity || finding.severity} />
            {finding.severity_override && (
              <span
                className="px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded"
                title={`Original severity: ${finding.severity}`}
              >
                (Overridden from {finding.severity})
              </span>
            )}
            {toolName && (
              <span className="px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-md">
                {toolName}
              </span>
            )}
            {cve && (
              <span className="px-2.5 py-0.5 text-xs font-semibold text-[var(--sev-low-text)] bg-[var(--sev-low-bg)] border border-[var(--sev-low-border)] rounded-md">
                {cve}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Finding-to-finding navigation (< 1 of N >) */}
            {totalFindings > 1 && currentIndex !== -1 && (
              <div className="flex items-center gap-0.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentIndex <= 0}
                  aria-label="Previous finding"
                  className="size-7 rounded flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer"
                  title="Previous finding (Left Arrow)"
                >
                  <CaretLeft size={13} weight="bold" />
                </button>
                <span className="px-2 text-xs font-mono font-semibold text-[var(--text-secondary)] select-none">
                  {currentIndex + 1} of {totalFindings}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={currentIndex >= totalFindings - 1}
                  aria-label="Next finding"
                  className="size-7 rounded flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer"
                  title="Next finding (Right Arrow)"
                >
                  <CaretRight size={13} weight="bold" />
                </button>
              </div>
            )}

            {onOpenInvestigation && (
              <button
                type="button"
                onClick={onOpenInvestigation}
                title="Open in full SOC Investigation Console"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <Sparkle size={13} weight="fill" />
                <span>AI Copilot</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close finding details"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Title */}
        <h2
          id={titleId}
          className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0 mb-2 leading-snug break-words"
        >
          {finding.title}
        </h2>

        {/* Meta row + Status pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          {(host || finding.scan_info?.scan_date) && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
              {host && (
                <span className="inline-flex items-center gap-1.5">
                  <HardDrives size={13} className="text-[var(--text-muted)]" />
                  <span className="font-mono font-medium text-[var(--text-secondary)]">{host}</span>
                </span>
              )}
              {finding.scan_info?.scan_date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarBlank size={13} className="text-[var(--text-muted)]" />
                  <span className="text-[var(--text-secondary)]">{formatDate(finding.scan_info.scan_date, true)}</span>
                </span>
              )}
            </div>
          )}

          {/* Status pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_OPTIONS.map((opt) => {
              const isActive = currentStatus === opt.value;
              const scfg = STATUS_STYLE[opt.value];
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={updating}
                  onClick={() => onStatusChange(opt.value)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
                  style={{
                    border: `1px solid ${isActive ? scfg.border : 'var(--border-default)'}`,
                    backgroundColor: isActive ? scfg.bg : 'var(--bg-elevated)',
                    color: isActive ? scfg.color : 'var(--text-muted)',
                  }}
                >
                  {updating && isActive ? 'Saving…' : opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-1 px-4 sm:px-5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-x-auto">
        <button
          type="button"
          onClick={() => onTabChange('overview')}
          className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)] bg-[var(--bg-card)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShieldCheck size={15} weight={activeTab === 'overview' ? 'fill' : 'bold'} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('remediation')}
          className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'remediation'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)] bg-[var(--bg-card)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Sparkle size={15} weight={activeTab === 'remediation' ? 'fill' : 'bold'} className="text-[var(--accent-primary)]" />
          <span>✦ AI Fix &amp; Playbook</span>
          {hasAiRemediation && (
            <span className="size-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
          )}
        </button>

        {hasEvidence && (
          <button
            type="button"
            onClick={() => onTabChange('evidence')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'evidence'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)] bg-[var(--bg-card)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TerminalWindow size={15} weight={activeTab === 'evidence' ? 'fill' : 'bold'} />
            <span>Raw Evidence &amp; POC</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onTabChange('exploits')}
          className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'exploits'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)] bg-[var(--bg-card)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Bug size={15} weight={activeTab === 'exploits' ? 'fill' : 'bold'} />
          <span>Exploit Intel &amp; Weaponization</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('references')}
          className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'references'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)] bg-[var(--bg-card)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <GlobeHemisphereEast size={15} weight={activeTab === 'references' ? 'fill' : 'bold'} />
          <span>Intelligence &amp; References</span>
          {referencesCount > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                activeTab === 'references'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
              }`}
            >
              {referencesCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
export { FindingDetailModalHeader };
