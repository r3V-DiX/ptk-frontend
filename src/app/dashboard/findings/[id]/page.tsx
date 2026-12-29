'use client';
// src/app/dashboard/findings/[id]/page.tsx
// Dedicated SOC Finding Investigation Console — Hallmark UI

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Monitor,
  Wrench,
  Calendar,
  Hash,
  WarningCircle,
  ChartBar,
  Check,
  Copy,
  ArrowSquareOut,
  Sparkle,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI, formatDate } from '@/features/findings/services/findings.service';
import { SEV_CFG, STATUS_CFG, sevCfg, cvssColor, cvssLabel } from '@/components/findings/findings-shared';
import { cvssToSeverity } from '@/lib/utils/severity';
import FindingDetailLeft from './FindingDetailLeft';
import FindingDetailRight from './FindingDetailRight';
import { useToast } from '@/contexts/toast-context';
import { getToolDisplayName } from '@/lib/config/tools';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';

function SkeletonBlock({ h, w }: { h: number; w: string }) {
  return (
    <div
      aria-hidden="true"
      style={{
        height: h,
        width: w,
        borderRadius: 'var(--radius-sm)',
        background: 'var(--bg-elevated)',
      }}
      className="ptk-skeleton"
    />
  );
}

export default function FindingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const findingId = params.id as string;

  const [finding, setFinding] = useState<Finding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Finding['status']>('open');
  const [updating, setUpdating] = useState(false);
  const [justUpdated, setJustUpdated] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    findingsAPI
      .getById(findingId)
      .then((f) => {
        setFinding(f);
        setStatus(f.status);
      })
      .catch((err) => {
        const statusCode = err?.error?.status_code ?? err?.response?.status ?? 0;
        setError(statusCode === 404 ? 'Finding not found' : extractApiError(err, 'Failed to load finding'));
      })
      .finally(() => setLoading(false));
  }, [findingId]);

  const handleStatusUpdate = async (newStatus: Finding['status']) => {
    if (updating || status === newStatus) return;
    setUpdating(true);
    setStatusError(null);
    try {
      await findingsAPI.update(findingId, { status: newStatus });
      setStatus(newStatus);
      setJustUpdated(newStatus);
      toast.success(`Finding status set to ${newStatus.replace('_', ' ')}`);
      setTimeout(() => setJustUpdated(null), 1200);
      setFinding((prev) => (prev ? { ...prev, status: newStatus } : prev));
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update status.');
      const details = extractApiErrorDetails(err);
      logger.error('[FindingDetail] Failed to update finding status', { findingId, status: newStatus, error: details });
      setStatusError(msg);
      toast.error(msg, undefined, details.request_id ?? undefined);
    } finally {
      setUpdating(false);
    }
  };

  const handleCopyDetails = async () => {
    if (!finding) return;
    const payload = `${finding.title}\nSeverity: ${finding.severity.toUpperCase()}\nTarget: ${finding.target || finding.scan_info?.target || '—'}\nTool: ${finding.tool || '—'}\nID: ${finding.id}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      toast.success('Finding summary copied to clipboard');
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Failed to copy to clipboard.');
    }
  };

  const sevConfig = finding ? sevCfg(finding.severity) : SEV_CFG.info;
  const target = finding?.scan_info?.target || finding?.target || '—';

  // ── Error state ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <div
        style={{
          minHeight: 'calc(100vh - 52px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          fontFamily: 'var(--font-sans)',
          background: 'var(--bg-base)',
          padding: 24,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: '50%',
            backgroundColor: 'var(--sev-critical-bg)',
            border: '1px solid var(--sev-critical-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <WarningCircle size={24} color="var(--sev-critical)" />
        </div>
        <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          {error}
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
          This security finding may have been deleted or purged.
        </p>
        <button
          type="button"
          onClick={() => router.push('/dashboard/findings')}
          style={{
            marginTop: 8,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            height: 36,
            padding: '0 18px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
          }}
        >
          <ArrowLeft size={14} /> Back to Findings Console
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 52px)',
        background: 'var(--bg-base)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Top Header / Breadcrumbs */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          height: 52,
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-default)',
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {/* Left: Back & Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            onClick={() => router.push('/dashboard/findings')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 30,
              padding: '0 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              flexShrink: 0,
            }}
          >
            <ArrowLeft size={13} />
            Findings
          </button>

          <div style={{ width: 1, height: 18, background: 'var(--border-default)', flexShrink: 0 }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <Link
              href="/dashboard/findings"
              style={{ fontSize: 12, color: 'var(--text-muted)', textDecoration: 'none' }}
            >
              Console
            </Link>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>/</span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 320,
              }}
            >
              {loading ? 'Loading…' : finding?.title ?? '—'}
            </span>
          </div>
        </div>

        {/* Right: Actions & Triage */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            onClick={handleCopyDetails}
            title="Copy finding details"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              height: 28,
              padding: '0 10px',
              fontSize: 11,
              fontWeight: 500,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'var(--bg-elevated)',
              color: copied ? 'var(--status-success)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            {copied ? <Check size={12} weight="bold" /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {finding?.scan_id && (
            <Link
              href={`/dashboard/scans/${finding.scan_id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 28,
                padding: '0 10px',
                fontSize: 11,
                fontWeight: 600,
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <ChartBar size={12} />
              Parent Scan
            </Link>
          )}

          {/* Quick Triage Status Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {(['open', 'fixed', 'accepted_risk', 'false_positive'] as Finding['status'][]).map((s) => {
              const cfg = STATUS_CFG[s as keyof typeof STATUS_CFG]!;
              const isActive = status === s;
              const isFlash = justUpdated === s;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={updating || loading}
                  onClick={() => handleStatusUpdate(s)}
                  style={{
                    height: 28,
                    padding: '0 10px',
                    fontSize: 11,
                    fontWeight: isActive ? 700 : 500,
                    fontFamily: 'var(--font-sans)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: updating || loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s',
                    border: isActive ? `1.5px solid ${cfg.border}` : '1px solid var(--border-default)',
                    backgroundColor: isActive ? cfg.bg : 'var(--bg-elevated)',
                    color: isActive ? cfg.color : 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    opacity: updating && !isActive ? 0.5 : 1,
                  }}
                >
                  {updating && isActive ? (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 10,
                        height: 10,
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
      </div>

      {/* Hero Header */}
      {loading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading finding details"
          style={{
            padding: '24px 20px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--bg-card)',
            display: 'flex',
            gap: 24,
          }}
        >
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {[60, 80, 60].map((w, i) => (
                <SkeletonBlock key={i} h={20} w={`${w}px`} />
              ))}
            </div>
            <SkeletonBlock h={28} w="55%" />
            <SkeletonBlock h={14} w="30%" />
          </div>
          <SkeletonBlock h={80} w="80px" />
        </div>
      ) : (
        finding && (
          <div
            style={{
              padding: '24px 20px 20px',
              borderBottom: '1px solid var(--border-default)',
              background: 'var(--bg-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* Meta pills */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      padding: '3px 9px',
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
                        fontSize: 11,
                        fontWeight: 800,
                        fontFamily: 'var(--font-mono)',
                        padding: '3px 9px',
                        borderRadius: 'var(--radius-sm)',
                        color: cvssColor(finding.cvss_score),
                        backgroundColor: SEV_CFG[cvssToSeverity(finding.cvss_score)].bg,
                        border: `1px solid ${SEV_CFG[cvssToSeverity(finding.cvss_score)].border}`,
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
                        padding: '3px 9px',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--accent-primary)',
                        backgroundColor: 'var(--accent-subtle)',
                        border: '1px solid var(--accent-border)',
                      }}
                    >
                      {finding.owasp_category}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h1
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    lineHeight: 1.3,
                    margin: '0 0 10px',
                    letterSpacing: '-0.01em',
                  }}
                >
                  {finding.title}
                </h1>

                {/* Subtitle Telemetry */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 16,
                    fontSize: 12,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Monitor size={14} color="var(--text-muted)" />
                    {target}
                  </span>
                  {finding.tool && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Wrench size={14} color="var(--text-muted)" />
                      {getToolDisplayName(finding.tool)}
                    </span>
                  )}
                  {finding.scan_info?.scan_date && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Calendar size={14} color="var(--text-muted)" />
                      {formatDate(finding.scan_info.scan_date, true)}
                    </span>
                  )}
                </div>
              </div>

              {/* CVSS Dial Badge */}
              <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                {finding.cvss_score != null ? (
                  <>
                    <div
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: '50%',
                        border: `3px solid ${cvssColor(finding.cvss_score)}`,
                        background: SEV_CFG[cvssToSeverity(finding.cvss_score)].bg,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 22,
                          fontWeight: 800,
                          fontFamily: 'var(--font-mono)',
                          color: cvssColor(finding.cvss_score),
                          lineHeight: 1,
                        }}
                      >
                        {finding.cvss_score.toFixed(1)}
                      </span>
                      <span style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>/ 10.0</span>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: cvssColor(finding.cvss_score),
                        textAlign: 'center',
                      }}
                    >
                      {cvssLabel(finding.cvss_score)}
                    </span>
                  </>
                ) : (
                  <div
                    style={{
                      width: 76,
                      height: 76,
                      borderRadius: '50%',
                      border: `3px solid ${sevConfig.border}`,
                      background: sevConfig.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 700, color: sevConfig.color }}>
                      {sevConfig.label}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Two-Column Grid Body */}
      <div
        style={{
          padding: '24px 20px',
          display: 'grid',
          gridTemplateColumns: '1fr minmax(320px, 380px)',
          gap: 24,
          alignItems: 'start',
        }}
        className="finding-detail-grid"
      >
        {loading ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {[200, 160, 120].map((h) => (
                <div
                  key={h}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <SkeletonBlock h={12} w="40%" />
                  <SkeletonBlock h={h} w="100%" />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[180, 120].map((h) => (
                <div
                  key={h}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <SkeletonBlock h={12} w="35%" />
                  <SkeletonBlock h={h} w="100%" />
                </div>
              ))}
            </div>
          </>
        ) : finding ? (
          <>
            <FindingDetailLeft finding={finding} findingId={findingId} status={status} />
            <FindingDetailRight finding={finding} status={status} onFindingUpdate={setFinding} />
          </>
        ) : null}
      </div>

      <style>{`
        @media (max-width: 960px) {
          .finding-detail-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
