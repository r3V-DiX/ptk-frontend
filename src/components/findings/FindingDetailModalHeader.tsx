'use client';
// src/components/findings/FindingDetailModalHeader.tsx
// Modal header: severity/tool/CVE badges, title, meta row, status pills.

import React from 'react';
import { X, Clock, Server, Scan } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { extractCVE, formatDate } from '@/features/findings/services/findings.service';
import FindingSeverityBadge from './FindingSeverityBadge';

const STATUS_OPTIONS: { value: Finding['status']; label: string }[] = [
  { value: 'open',           label: 'Open' },
  { value: 'fixed',          label: 'Fixed' },
  { value: 'accepted_risk',  label: 'Accepted Risk' },
  { value: 'false_positive', label: 'False Positive' },
];

const STATUS_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  open:           { color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)',    border: 'var(--sev-medium-border)' },
  fixed:          { color: 'var(--status-success)',  bg: 'var(--status-success-bg)', border: 'var(--success-border)' },
  accepted_risk:  { color: 'var(--sev-high-text)',   bg: 'var(--sev-high-bg)',       border: 'var(--sev-high-border)' },
  false_positive: { color: 'var(--text-muted)',      bg: 'var(--bg-elevated)',       border: 'var(--border-default)' },
};

interface Props {
  titleId:        string;
  finding:        Finding;
  currentStatus:  Finding['status'];
  updating:       boolean;
  onClose:        () => void;
  onStatusChange: (status: Finding['status']) => void;
}

export function FindingDetailModalHeader({ titleId, finding, currentStatus, updating, onClose, onStatusChange }: Props) {
  const cve  = extractCVE(finding.evidence);
  const host = finding.scan_info?.target || null;

  return (
    <div style={{
      padding: '20px 24px 16px',
      borderBottom: '1px solid var(--border-default)',
      backgroundColor: 'var(--bg-card)',
      flexShrink: 0,
    }}>
      {/* Top row: badges + close */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <FindingSeverityBadge severity={finding.severity} />
          {finding.tool && (
            <span style={{ padding: '3px 9px', fontSize: 11, fontWeight: 500, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
              {finding.tool}
            </span>
          )}
          {cve && (
            <span style={{ padding: '3px 9px', fontSize: 11, fontWeight: 500, color: 'var(--sev-low-text)', backgroundColor: 'var(--sev-low-bg)', border: '1px solid var(--sev-low-border)', borderRadius: 'var(--radius-sm)' }}>
              {cve}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          aria-label="Close finding details"
          style={{ width: 30, height: 30, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', cursor: 'pointer', flexShrink: 0, transition: 'all 0.12s' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
        >
          <X size={15} />
        </button>
      </div>

      {/* Title */}
      <h2 id={titleId} style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.4, color: 'var(--text-primary)', margin: '0 0 14px' }}>
        {finding.title}
      </h2>

      {/* Meta row */}
      {(host || finding.scan_id || finding.scan_info?.scan_date) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
          {host && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Server size={12} />
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{host}</span>
            </span>
          )}
          {finding.scan_id && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Scan size={12} />
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>...{finding.scan_id.slice(-12)}</span>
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
        {STATUS_OPTIONS.map(opt => {
          const isActive = currentStatus === opt.value;
          const scfg = STATUS_STYLE[opt.value];
          return (
            <button
              key={opt.value}
              disabled={updating}
              onClick={() => onStatusChange(opt.value)}
              style={{
                padding: '5px 12px', fontSize: 12, fontWeight: isActive ? 600 : 500,
                borderRadius: 'var(--radius-sm)', cursor: updating ? 'not-allowed' : 'pointer',
                border: `1px solid ${isActive ? scfg.border : 'var(--border-default)'}`,
                backgroundColor: isActive ? scfg.bg : 'var(--bg-elevated)',
                color: isActive ? scfg.color : 'var(--text-muted)',
                transition: 'all 0.12s', fontFamily: 'var(--font-sans)', opacity: updating ? 0.6 : 1,
              }}
              onMouseEnter={e => { if (!isActive && !updating) { const el = e.currentTarget as HTMLElement; el.style.borderColor = scfg.border; el.style.backgroundColor = scfg.bg; el.style.color = scfg.color; } }}
              onMouseLeave={e => { if (!isActive) { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'var(--bg-elevated)'; el.style.color = 'var(--text-muted)'; } }}
            >
              {updating && isActive ? 'Saving...' : opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
