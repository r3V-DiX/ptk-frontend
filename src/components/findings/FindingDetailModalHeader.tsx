// src/components/findings/FindingDetailModalHeader.tsx
'use client';

import React from 'react';
import { X, Clock, HardDrives, Crosshair, Sparkle, ArrowSquareOut } from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { extractCVE, formatDate } from '@/features/findings/services/findings.service';
import FindingSeverityBadge from './FindingSeverityBadge';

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

interface Props {
  titleId: string;
  finding: Finding;
  currentStatus: Finding['status'];
  updating: boolean;
  onClose: () => void;
  onStatusChange: (status: Finding['status']) => void;
  onOpenInvestigation?: () => void;
}

export default function FindingDetailModalHeader({
  titleId,
  finding,
  currentStatus,
  updating,
  onClose,
  onStatusChange,
  onOpenInvestigation,
}: Props) {
  const cve = extractCVE(finding.evidence);
  const host = finding.scan_info?.target || null;

  return (
    <div
      style={{
        padding: '18px 24px 16px',
        borderBottom: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-card)',
        flexShrink: 0,
      }}
    >
      {/* Top row: badges + AI action + close */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <FindingSeverityBadge severity={finding.severity} />
          {finding.tool && (
            <span
              style={{
                padding: '3px 9px',
                fontSize: 11,
                fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {finding.tool}
            </span>
          )}
          {cve && (
            <span
              style={{
                padding: '3px 9px',
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--sev-low-text)',
                backgroundColor: 'var(--sev-low-bg)',
                border: '1px solid var(--sev-low-border)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {cve}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {onOpenInvestigation && (
            <button
              type="button"
              onClick={onOpenInvestigation}
              title="Open in full SOC Investigation Console"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-subtle)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent-primary)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Sparkle size={12} weight="fill" />
              AI Copilot
            </button>
          )}

          <button
            onClick={onClose}
            aria-label="Close finding details"
            style={{
              width: 28,
              height: 28,
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              backgroundColor: 'transparent',
              border: '1px solid var(--border-default)',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.12s',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
              (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
              (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Title */}
      <h2
        id={titleId}
        style={{
          fontSize: 16,
          fontWeight: 700,
          lineHeight: 1.4,
          color: 'var(--text-primary)',
          margin: '0 0 10px',
          letterSpacing: '-0.01em',
        }}
      >
        {finding.title}
      </h2>

      {/* Meta row */}
      {(host || finding.scan_id || finding.scan_info?.scan_date) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 16,
            fontSize: 11,
            color: 'var(--text-muted)',
            marginBottom: 12,
          }}
        >
          {host && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <HardDrives size={12} />
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{host}</span>
            </span>
          )}
          {finding.scan_id && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Crosshair size={12} />
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                ...{finding.scan_id.slice(-12)}
              </span>
            </span>
          )}
          {finding.scan_info?.scan_date && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={12} />
              <span style={{ color: 'var(--text-secondary)' }}>{formatDate(finding.scan_info.scan_date, true)}</span>
            </span>
          )}
        </div>
      )}

      {/* Status pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {STATUS_OPTIONS.map((opt) => {
          const isActive = currentStatus === opt.value;
          const scfg = STATUS_STYLE[opt.value];
          return (
            <button
              key={opt.value}
              disabled={updating}
              onClick={() => onStatusChange(opt.value)}
              style={{
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: isActive ? 600 : 500,
                borderRadius: 'var(--radius-sm)',
                cursor: updating ? 'not-allowed' : 'pointer',
                border: `1px solid ${isActive ? scfg.border : 'var(--border-default)'}`,
                backgroundColor: isActive ? scfg.bg : 'var(--bg-elevated)',
                color: isActive ? scfg.color : 'var(--text-muted)',
                transition: 'all 0.12s',
                fontFamily: 'var(--font-sans)',
                opacity: updating ? 0.6 : 1,
              }}
              onMouseEnter={(e) => {
                if (!isActive && !updating) {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = scfg.border;
                  el.style.backgroundColor = scfg.bg;
                  el.style.color = scfg.color;
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = 'var(--border-default)';
                  el.style.backgroundColor = 'var(--bg-elevated)';
                  el.style.color = 'var(--text-muted)';
                }
              }}
            >
              {updating && isActive ? 'Saving…' : opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export { FindingDetailModalHeader };
