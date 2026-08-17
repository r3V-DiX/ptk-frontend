// src/components/findings/FindingDetailModal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Finding, formatDate } from '@/features/findings/services/findings.service';
import { useRouter } from 'next/navigation';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { FindingDetailModalHeader } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { Sparkle, ArrowSquareOut, Terminal } from '@phosphor-icons/react';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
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

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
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

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: 'var(--bg-overlay)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(4px)',
        padding: 20,
      }}
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 760,
          maxHeight: '90vh',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-modal)',
          fontFamily: 'var(--font-sans)',
        }}
      >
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
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            background: 'var(--bg-base)',
          }}
        >
          {/* AI Remediation Section — Always Accessible */}
          <div
            style={{
              padding: 18,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--accent-border)',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 0 0 1px var(--accent-subtle)',
            }}
          >
            <AIAnalysisPanel findingId={finding.id} initialData={existingRemediation} />
          </div>

          {/* Description */}
          {finding.description && (
            <div
              style={{
                padding: 16,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <p
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-muted)',
                  margin: '0 0 8px',
                }}
              >
                Vulnerability Description
              </p>
              <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-primary)', margin: 0 }}>
                {finding.description}
              </p>
            </div>
          )}

          {/* Evidence */}
          {finding.evidence && (
            <div
              style={{
                padding: 16,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Terminal size={13} color="var(--text-muted)" />
                <p
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    margin: 0,
                  }}
                >
                  Raw Evidence &amp; Proof of Concept
                </p>
              </div>
              <pre
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  lineHeight: 1.7,
                  padding: '12px 14px',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  overflowX: 'auto',
                  margin: 0,
                  maxHeight: 200,
                }}
              >
                {finding.evidence}
              </pre>
            </div>
          )}

          {/* Notes */}
          {finding.notes && (
            <div
              style={{
                padding: 16,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <p
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-muted)',
                  margin: '0 0 8px',
                }}
              >
                Analyst Notes
              </p>
              <p
                style={{
                  fontSize: 13,
                  lineHeight: 1.6,
                  margin: 0,
                  color: 'var(--text-secondary)',
                }}
              >
                {finding.notes}
              </p>
            </div>
          )}

          {statusError && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                fontSize: 12,
                color: 'var(--sev-high-text)',
                backgroundColor: 'var(--sev-high-bg)',
                border: '1px solid var(--sev-high-border)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {statusError}
            </div>
          )}

          {saveOk && currentStatus === 'fixed' && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--status-success-bg)',
                border: '1px solid var(--status-success-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--status-success)', fontWeight: 600 }}>
                Marked as fixed — re-scan to verify remediation.
              </span>
              {finding.scan_info?.target && (
                <button
                  onClick={() => {
                    onClose();
                    router.push(
                      `/dashboard/scans/new?target=${encodeURIComponent(finding.scan_info!.target!)}&preset=quick`
                    );
                  }}
                  style={{
                    padding: '6px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--accent-border)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    fontFamily: 'var(--font-sans)',
                  }}
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            padding: '12px 24px',
            borderTop: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
              Created: {formatDate(finding.created_at)}
              {finding.updated_at && <span> · Updated: {formatDate(finding.updated_at)}</span>}
            </p>
            <button
              type="button"
              onClick={openInFindingsWorkspace}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'none',
                border: 'none',
                color: 'var(--accent-primary)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <ArrowSquareOut size={12} />
              Open in Investigation Console
            </button>
          </div>

          <button
            onClick={onClose}
            style={{
              padding: '7px 18px',
              fontSize: 12,
              fontWeight: 500,
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              cursor: 'pointer',
              transition: 'all 0.12s',
              fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
