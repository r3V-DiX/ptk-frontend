// src/components/findings/FindingDetailModal.tsx
'use client';
import { useState, useEffect } from 'react';
import { Finding, extractCVE, formatDate } from '@/features/findings/services/findings.service';
import { useRouter } from 'next/navigation';
import { X, Clock, Server, Scan } from 'lucide-react';
import FindingSeverityBadge from './FindingSeverityBadge';
import RemediationSection from './RemediationSection';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

const STATUS_OPTIONS: { value: Finding['status']; label: string }[] = [
  { value: 'open',           label: 'Open' },
  { value: 'fixed',          label: 'Fixed' },
  { value: 'accepted_risk',  label: 'Accepted Risk' },
  { value: 'false_positive', label: 'False Positive' },
];

const STATUS_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  open:           { color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)',     border: 'var(--sev-medium-border)' },
  fixed:          { color: 'var(--status-success)',  bg: 'var(--status-success-bg)',  border: 'var(--success-border)' },
  accepted_risk:  { color: 'var(--sev-high-text)',   bg: 'var(--sev-high-bg)',        border: 'var(--sev-high-border)' },
  false_positive: { color: 'var(--text-muted)',      bg: 'var(--bg-elevated)',        border: 'var(--border-default)' },
};

export default function FindingDetailModal({ finding, onClose, onStatusChange }: Props) {
  const router = useRouter();
  const [updating,      setUpdating]      = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError,   setStatusError]   = useState<string | null>(null);
  const [saveOk,        setSaveOk]        = useState(false);

  const cve  = extractCVE(finding.evidence);
  const host = finding.scan_info?.target || null;

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const existingRemediation =
    raw && typeof raw.text === 'string' && !raw.__error__
      ? (raw as { text: string; generated_at: string; model: string })
      : null;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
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
      if (newStatus !== 'fixed') {
        setTimeout(() => setSaveOk(false), 2000);
      }
    } else {
      setStatusError(result.error || 'Failed to update status');
    }
    setUpdating(false);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        backgroundColor: 'var(--bg-overlay)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(4px)', padding: 20,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 720, maxHeight: '88vh',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
          boxShadow: 'var(--shadow-modal)',
          fontFamily: 'var(--font-sans)',
        }}
      >

        {/* ── Header ── */}
        <div style={{
          padding: '20px 24px 16px',
          borderBottom: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-card)',
          flexShrink: 0,
        }}>
          {/* Top row: badges + close */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 12, marginBottom: 12,
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <FindingSeverityBadge severity={finding.severity} />
              {finding.tool && (
                <span style={{
                  padding: '3px 9px', fontSize: 11, fontWeight: 500,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                }}>
                  {finding.tool}
                </span>
              )}
              {cve && (
                <span style={{
                  padding: '3px 9px', fontSize: 11, fontWeight: 500,
                  color: 'var(--sev-low-text)',
                  backgroundColor: 'var(--sev-low-bg)',
                  border: '1px solid var(--sev-low-border)',
                  borderRadius: 'var(--radius-sm)',
                }}>
                  {cve}
                </span>
              )}
            </div>

            <button
              onClick={onClose}
              style={{
                width: 30, height: 30, borderRadius: 'var(--radius-sm)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-muted)', backgroundColor: 'transparent',
                border: '1px solid var(--border-default)',
                cursor: 'pointer', flexShrink: 0, transition: 'all 0.12s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
              }}
            >
              <X size={15} />
            </button>
          </div>

          {/* Title */}
          <h2 style={{
            fontSize: 18, fontWeight: 600, lineHeight: 1.4,
            color: 'var(--text-primary)', margin: '0 0 14px',
          }}>
            {finding.title}
          </h2>

          {/* Meta row */}
          {(host || finding.scan_id || finding.scan_info?.scan_date) && (
            <div style={{
              display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16,
              fontSize: 12, color: 'var(--text-muted)', marginBottom: 14,
            }}>
              {host && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Server size={12} />
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{host}</span>
                </span>
              )}
              {finding.scan_id && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Scan size={12} />
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                    ...{finding.scan_id.slice(-12)}
                  </span>
                </span>
              )}
              {finding.scan_info?.scan_date && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={12} />
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {formatDate(finding.scan_info.scan_date, true)}
                  </span>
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
                  onClick={() => handleStatusChange(opt.value)}
                  style={{
                    padding: '5px 12px', fontSize: 12, fontWeight: isActive ? 600 : 500,
                    borderRadius: 'var(--radius-sm)', cursor: updating ? 'not-allowed' : 'pointer',
                    border: `1px solid ${isActive ? scfg.border : 'var(--border-default)'}`,
                    backgroundColor: isActive ? scfg.bg : 'var(--bg-elevated)',
                    color: isActive ? scfg.color : 'var(--text-muted)',
                    transition: 'all 0.12s',
                    fontFamily: 'var(--font-sans)',
                    opacity: updating ? 0.6 : 1,
                  }}
                  onMouseEnter={e => {
                    if (!isActive && !updating) {
                      const el = e.currentTarget as HTMLElement;
                      el.style.borderColor = scfg.border;
                      el.style.backgroundColor = scfg.bg;
                      el.style.color = scfg.color;
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isActive) {
                      const el = e.currentTarget as HTMLElement;
                      el.style.borderColor = 'var(--border-default)';
                      el.style.backgroundColor = 'var(--bg-elevated)';
                      el.style.color = 'var(--text-muted)';
                    }
                  }}
                >
                  {updating && isActive ? 'Saving...' : opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Body (scrollable) ── */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '20px 24px',
          display: 'flex', flexDirection: 'column', gap: 20,
        }}>

          {/* Description */}
          {finding.description && (
            <div>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--text-muted)',
                margin: '0 0 8px',
              }}>
                Description
              </p>
              <p style={{
                fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0,
              }}>
                {finding.description}
              </p>
            </div>
          )}

          {/* Evidence */}
          {finding.evidence && (
            <div>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--text-muted)',
                margin: '0 0 8px',
              }}>
                Evidence
              </p>
              <pre style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12, lineHeight: 1.7,
                padding: '14px 16px',
                backgroundColor: 'var(--bg-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
                overflowX: 'auto',
                margin: 0,
                maxHeight: 200,
                overflow: 'auto',
              }}>
                {finding.evidence}
              </pre>
            </div>
          )}

          {/* AI Remediation */}
          {finding.severity !== 'info' && currentStatus !== 'false_positive' && (
            <div style={{
              padding: 20,
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-lg)',
            }}>
              <RemediationSection
                findingId={finding.id}
                existingRemediation={existingRemediation}
              />
            </div>
          )}

          {/* Notes */}
          {finding.notes && (
            <div>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--text-muted)',
                margin: '0 0 8px',
              }}>
                Notes
              </p>
              <p style={{
                fontSize: 13, lineHeight: 1.6, margin: 0,
                padding: '12px 16px',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
              }}>
                {finding.notes}
              </p>
            </div>
          )}

          {/* Status error */}
          {statusError && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 14px', fontSize: 12,
              color: 'var(--danger)',
              backgroundColor: 'var(--danger-dim)',
              border: '1px solid var(--danger-border)',
              borderRadius: 'var(--radius-sm)',
            }}>
              {statusError}
            </div>
          )}

          {/* Fixed confirmation + re-scan CTA */}
          {saveOk && currentStatus === 'fixed' && (
            <div style={{
              padding: '12px 16px', borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--status-success-bg)',
              border: '1px solid var(--success-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 12, flexWrap: 'wrap',
            }}>
              <span style={{ fontSize: 13, color: 'var(--status-success)', fontWeight: 600 }}>
                Marked as fixed — re-scan to confirm it's resolved.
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
                    padding: '6px 14px', fontSize: 12, fontWeight: 600,
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--accent-border)',
                    cursor: 'pointer', whiteSpace: 'nowrap',
                    fontFamily: 'var(--font-sans)',
                  }}>
                  Re-scan now
                </button>
              )}
            </div>
          )}
          {saveOk && currentStatus !== 'fixed' && (
            <p style={{ fontSize: 12, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
              Status updated
            </p>
          )}
        </div>

        {/* ── Footer ── */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-elevated)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
            Created: {formatDate(finding.created_at)}
            {finding.updated_at && (
              <span> · Updated: {formatDate(finding.updated_at)}</span>
            )}
          </p>
          <button
            onClick={onClose}
            style={{
              padding: '7px 18px', fontSize: 12, fontWeight: 500,
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              cursor: 'pointer', transition: 'all 0.12s',
              fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)';
            }}
            onMouseLeave={e => {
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
