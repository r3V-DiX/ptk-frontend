'use client';
// src/components/findings/FindingDrawerHeader.tsx
// Sticky investigation header — severity bar, title, status row, quick actions.

import React, { useState } from 'react';
import {
  X,
  ArrowSquareOut,
  Copy,
  Check,
  ArrowCounterClockwise,
  Sparkle,
  ShieldCheck,
  Code,
  ChatCircleText,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { sevCfg, STATUS_CFG } from './findings-shared';
import type { StatusKey } from './findings-shared';
import { ageLabelVerbose } from '@/lib/utils/time';
import FindingAssigneeControl from './FindingAssigneeControl';
import { getToolDisplayName } from '@/lib/config/tools';

export type InvestigationTab = 'ai' | 'intel' | 'evidence' | 'comments';

interface Props {
  finding: Finding;
  currentStatus: Finding['status'];
  activeTab: InvestigationTab;
  onTabChange: (tab: InvestigationTab) => void;
  updating: boolean;
  justUpdated: string | null;
  statusError: string | null;
  onClose: () => void;
  onStatusChange: (s: Finding['status']) => void;
  onFindingUpdate?: (updated: Finding) => void;
}

const STATUS_ORDER: Finding['status'][] = ['open', 'fixed', 'accepted_risk', 'false_positive'];

export default function FindingDrawerHeader({
  finding,
  currentStatus,
  activeTab,
  onTabChange,
  updating,
  justUpdated,
  statusError,
  onClose,
  onStatusChange,
  onFindingUpdate,
}: Props) {
  const [copied, setCopied] = useState(false);

  const sevConfig = sevCfg(finding.severity);
  const stCfg = STATUS_CFG[currentStatus as StatusKey];
  const target = finding.scan_info?.target ?? finding.target ?? '—';

  const handleCopy = async () => {
    const text = [
      `Finding: ${finding.title}`,
      `Severity: ${finding.severity?.toUpperCase()}`,
      `Target: ${target}`,
      `Status: ${stCfg?.label ?? currentStatus}`,
      finding.cvss_score != null ? `CVSS: ${finding.cvss_score.toFixed(1)}` : null,
      finding.cwe_id ? `CWE: ${finding.cwe_id}` : null,
      `ID: ${finding.id}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const tabs: { id: InvestigationTab; label: string; icon: React.ReactNode }[] = [
    { id: 'ai', label: 'AI Fix', icon: <Sparkle size={13} weight="fill" color="var(--accent-primary)" /> },
    { id: 'intel', label: 'Intel', icon: <ShieldCheck size={13} /> },
    { id: 'evidence', label: 'Evidence', icon: <Code size={13} /> },
    { id: 'comments', label: 'Activity', icon: <ChatCircleText size={13} /> },
  ];

  return (
    <div style={{ flexShrink: 0, position: 'relative', background: 'var(--bg-card)' }}>
      {/* Severity accent bar */}
      <div style={{ height: 3, background: sevConfig.dot, flexShrink: 0 }} />

      {/* Main header */}
      <div
        style={{
          padding: '14px 18px 12px',
          borderBottom: '1px solid var(--border-default)',
          background: 'var(--bg-card)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Severity + meta pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                  color: sevConfig.color,
                  backgroundColor: sevConfig.bg,
                  border: `1px solid ${sevConfig.border}`,
                }}
              >
                {sevConfig.label}
              </span>
              {finding.cvss_score != null && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    padding: '2px 7px',
                    borderRadius: 'var(--radius-sm)',
                    color: sevConfig.color,
                    backgroundColor: sevConfig.bg,
                    border: `1px solid ${sevConfig.border}`,
                  }}
                >
                  CVSS {finding.cvss_score.toFixed(1)}
                </span>
              )}
              {finding.owasp_category && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 7px',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--accent-primary)',
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    maxWidth: 140,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {finding.owasp_category.replace(/^OWASP\s+/i, '').replace(/\s*[-–]\s*.+$/, '').trim()}
                </span>
              )}
              {finding.cwe_id && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    fontFamily: 'var(--font-mono)',
                    padding: '2px 7px',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--status-info)',
                    background: 'var(--status-info-bg)',
                    border: '1px solid var(--status-info-bg)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {finding.cwe_id}
                </span>
              )}
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
                {ageLabelVerbose(finding.first_seen ?? finding.created_at)}
              </span>
            </div>

            {/* Title */}
            <h2
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: '0 0 6px',
                lineHeight: 1.4,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                letterSpacing: '-0.01em',
              }}
            >
              {finding.title}
            </h2>

            {/* Asset + tool */}
            <p
              style={{
                fontSize: 11,
                color: 'var(--text-secondary)',
                margin: 0,
                fontFamily: 'var(--font-mono)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {target}
              {finding.tool ? ` · ${getToolDisplayName(finding.tool)}` : ''}
              {finding.occurrence_count > 1 && (
                <span
                  style={{
                    marginLeft: 6,
                    color: 'var(--sev-medium-text)',
                    fontSize: 10,
                    fontFamily: 'var(--font-sans)',
                    background: 'var(--sev-medium-bg)',
                    border: '1px solid var(--sev-medium-border)',
                    padding: '1px 5px',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  ×{finding.occurrence_count} occurrences
                </span>
              )}
            </p>
          </div>

          {/* Header action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy finding details"
              style={{
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
                color: copied ? 'var(--status-success)' : 'var(--text-secondary)',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {copied ? <Check size={13} weight="bold" /> : <Copy size={13} />}
            </button>
            {finding.scan_id && (
              <a
                href={`/dashboard/scans/${finding.scan_id}`}
                title="Open scan report"
                style={{
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  textDecoration: 'none',
                  transition: 'all 0.15s',
                }}
              >
                <ArrowCounterClockwise size={13} />
              </a>
            )}
            <a
              href={`/dashboard/findings/${finding.id}`}
              title="Open full page view"
              style={{
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                textDecoration: 'none',
                transition: 'all 0.15s',
              }}
            >
              <ArrowSquareOut size={13} />
            </a>
            <button
              type="button"
              onClick={onClose}
              title="Close panel (Esc)"
              style={{
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Status + Assignee row */}
      <div
        style={{
          padding: '8px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          borderBottom: '1px solid var(--border-default)',
          background: 'var(--bg-elevated)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-muted)',
              marginRight: 2,
            }}
          >
            Triage Status
          </span>
          {statusError && <span style={{ fontSize: 10, color: 'var(--status-error)' }}>{statusError}</span>}

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {STATUS_ORDER.map((s) => {
              const cfg = STATUS_CFG[s as StatusKey]!;
              const isActive = currentStatus === s;
              const isFlash = justUpdated === s;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={updating}
                  onClick={() => onStatusChange(s)}
                  style={{
                    height: 24,
                    padding: '0 9px',
                    fontSize: 10,
                    fontWeight: isActive ? 700 : 500,
                    fontFamily: 'var(--font-sans)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: updating ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s',
                    border: isActive ? `1.5px solid ${cfg.border}` : '1px solid var(--border-default)',
                    backgroundColor: isActive ? cfg.bg : 'var(--bg-card)',
                    color: isActive ? cfg.color : 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    opacity: updating && !isActive ? 0.5 : 1,
                  }}
                >
                  {updating && isActive ? (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        border: '2px solid var(--accent-subtle)',
                        borderTopColor: cfg.color,
                        animation: 'ptk-spin 0.75s linear infinite',
                      }}
                    />
                  ) : isFlash ? (
                    '✓'
                  ) : isActive ? (
                    `✓ ${cfg.label}`
                  ) : (
                    cfg.label
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-muted)',
              whiteSpace: 'nowrap',
            }}
          >
            Assignee
          </span>
          <FindingAssigneeControl
            finding={finding}
            onUpdated={onFindingUpdate ?? (() => {})}
            disabled={!onFindingUpdate}
          />
        </div>
      </div>

      {/* Investigation Workspace Tabs — 100% full-width grid, zero horizontal scroll */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          borderBottom: '1px solid var(--border-default)',
          background: 'var(--bg-card)',
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                padding: '9px 4px',
                fontSize: 12,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                background: isActive ? 'var(--accent-subtle)' : 'transparent',
                border: 'none',
                borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.12s',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
