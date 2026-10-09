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

const STATUS_OPTIONS: {
  value: Finding['status'];
  label: string;
  dotColor: string;
}[] = [
  { value: 'open', label: 'Open', dotColor: 'var(--warn, #F59E0B)' },
  { value: 'fixed', label: 'Fixed', dotColor: 'var(--status-success, #10B981)' },
  { value: 'accepted_risk', label: 'Accepted Risk', dotColor: 'var(--sev-medium-text, #F97316)' },
  { value: 'false_positive', label: 'False Positive', dotColor: 'var(--text-muted, #94A3B8)' },
];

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
    <div className="border-b border-[var(--border-default)] bg-[var(--bg-card)] flex-shrink-0 select-none">
      {/* ── Top Bar: Metadata Badges (Left) & Navigation + Controls (Right) ── */}
      <div className="px-5 sm:px-6 pt-4 pb-2.5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <FindingSeverityBadge severity={finding.effective_severity || finding.severity} />

          {host && (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-default)]"
              title={`Asset target: ${host}`}
            >
              <HardDrives size={12} className="text-[var(--text-muted)] shrink-0" />
              <span className="truncate max-w-[200px]">{host}</span>
            </span>
          )}

          {toolName && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              {toolName}
            </span>
          )}

          {cve && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold text-[var(--sev-low-text)] bg-[var(--sev-low-bg)] border border-[var(--sev-low-border)]">
              {cve}
            </span>
          )}

          {finding.severity_override && (
            <span
              className="px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-full"
              title={`Original severity: ${finding.severity}`}
            >
              Overridden
            </span>
          )}
        </div>

        {/* Global Controls: Pagination, Copilot, Close */}
        <div className="flex items-center gap-2 shrink-0">
          {totalFindings > 1 && currentIndex !== -1 && (
            <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex <= 0}
                aria-label="Previous finding"
                title="Previous finding (← Left Arrow)"
                className="size-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer"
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
                title="Next finding (→ Right Arrow)"
                className="size-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <CaretRight size={13} weight="bold" />
              </button>
            </div>
          )}

          {onOpenInvestigation && (
            <button
              type="button"
              onClick={onOpenInvestigation}
              title="Open in AI Copilot & Investigation Console"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white text-xs font-semibold transition-all cursor-pointer shadow-2xs group"
            >
              <Sparkle size={13} weight="fill" className="transition-transform group-hover:rotate-12" />
              <span>AI Copilot</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal (Esc)"
            title="Close (Esc)"
            className="size-8 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer"
          >
            <X size={15} weight="bold" />
          </button>
        </div>
      </div>

      {/* ── Title & Status Row ── */}
      <div className="px-5 sm:px-6 pb-3.5 flex items-start justify-between gap-4 flex-wrap sm:flex-nowrap">
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] m-0 leading-snug break-words"
          >
            {finding.title}
          </h2>
          {finding.scan_info?.scan_date && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <CalendarBlank size={13} />
              <span>Detected {formatDate(finding.scan_info.scan_date, true)}</span>
            </div>
          )}
        </div>

        {/* Unified Status Segmented Control */}
        <div className="shrink-0 flex items-center self-center sm:self-start">
          <div className="bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] flex items-center gap-0.5 shadow-2xs">
            {STATUS_OPTIONS.map((opt) => {
              const isActive = currentStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={updating}
                  onClick={() => onStatusChange(opt.value)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50 select-none ${
                    isActive
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span
                    className="size-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: opt.dotColor }}
                  />
                  <span>{updating && isActive ? 'Saving…' : opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Modern Tab Navigation Bar ── */}
      <div className="flex items-center gap-1 px-5 sm:px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => onTabChange('overview')}
          className={`flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShieldCheck size={16} weight={activeTab === 'overview' ? 'fill' : 'bold'} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('remediation')}
          className={`flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'remediation'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Sparkle
            size={16}
            weight={activeTab === 'remediation' ? 'fill' : 'bold'}
            className={activeTab === 'remediation' ? 'text-[var(--accent-primary)]' : ''}
          />
          <span>AI Remediation</span>
        </button>

        {hasEvidence && (
          <button
            type="button"
            onClick={() => onTabChange('evidence')}
            className={`flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'evidence'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TerminalWindow size={16} weight={activeTab === 'evidence' ? 'fill' : 'bold'} />
            <span>Proof of Concept</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onTabChange('exploits')}
          className={`flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'exploits'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Bug size={16} weight={activeTab === 'exploits' ? 'fill' : 'bold'} />
          <span>Exploit Intel</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('references')}
          className={`flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'references'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <GlobeHemisphereEast size={16} weight={activeTab === 'references' ? 'fill' : 'bold'} />
          <span>References</span>
          {referencesCount > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                activeTab === 'references'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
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
