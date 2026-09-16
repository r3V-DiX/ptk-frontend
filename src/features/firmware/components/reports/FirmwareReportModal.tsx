'use client';

/**
 * src/features/firmware/components/reports/FirmwareReportModal.tsx
 *
 * Clean Orchestrator Modal for Firmware Executive Audit Deliverables.
 * Rendered via createPortal directly into document.body with z-[1000] & backdrop-blur-md
 * to ensure full isolation and proper blurring over the shell layout, navbar, and sidebar.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type {
  FirmwareAudit,
  FirmwareAsset,
  FirmwareFinding,
  FirmwareBinaryMitigation,
  FirmwareSBOMPackage,
} from '../../types';
import { firmwareService } from '../../services/firmware.service';
import { ReportHeader } from './components/ReportHeader';
import { ReportTabBar, type ReportTab } from './components/ReportTabBar';
import { ReportFooter } from './components/ReportFooter';
import { ScorecardTab } from './tabs/ScorecardTab';
import { RemediationTab } from './tabs/RemediationTab';
import { MitigationsTab } from './tabs/MitigationsTab';
import { ComplianceTab } from './tabs/ComplianceTab';
import { logger } from '@/lib/utils/logger';

interface FirmwareReportModalProps {
  auditId: string | null;
  open: boolean;
  onClose: () => void;
  asset?: FirmwareAsset | null;
}

export function FirmwareReportModal({
  auditId,
  open,
  onClose,
  asset: initialAsset,
}: FirmwareReportModalProps) {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<ReportTab>('scorecard');
  const [audit, setAudit] = useState<FirmwareAudit | null>(null);
  const [asset, setAsset] = useState<FirmwareAsset | null>(initialAsset || null);
  const [findings, setFindings] = useState<FirmwareFinding[]>([]);
  const [mitigations, setMitigations] = useState<FirmwareBinaryMitigation[]>([]);
  const [sbom, setSbom] = useState<FirmwareSBOMPackage[]>([]);
  const [compliance, setCompliance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  // Escape key handler & body scroll lock
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [open, onClose]);

  // Load audit data & related records in parallel
  useEffect(() => {
    if (!open || !auditId) return;

    setLoading(true);

    Promise.allSettled([
      firmwareService.getAudit(auditId),
      firmwareService.getFindings(auditId).catch(() => []),
      firmwareService.getMitigations(auditId).catch(() => []),
      firmwareService.getSbom(auditId).catch(() => []),
      firmwareService.getCompliance(auditId).catch(() => null),
    ])
      .then(([auditRes, findingsRes, mitigationsRes, sbomRes, complianceRes]) => {
        if (auditRes.status === 'fulfilled') {
          const auditData = auditRes.value;
          setAudit(auditData);

          if (!asset && auditData.asset_id) {
            firmwareService.getAsset(auditData.asset_id).then(setAsset).catch(() => {});
          }
        }

        if (findingsRes.status === 'fulfilled') {
          setFindings(findingsRes.value || []);
        }

        if (mitigationsRes.status === 'fulfilled') {
          setMitigations(mitigationsRes.value || []);
        }

        if (sbomRes.status === 'fulfilled') {
          setSbom(sbomRes.value || []);
        }

        if (complianceRes.status === 'fulfilled') {
          setCompliance(complianceRes.value || null);
        }

        setLoading(false);
      })
      .catch((err) => {
        logger.error('Failed to load full report data', { auditId, err });
        setLoading(false);
      });
  }, [open, auditId]);

  const secScore = useMemo(() => {
    if (!audit) return 0;
    return audit.security_score ?? Math.max(0, 100 - (audit.risk_score || 0));
  }, [audit]);

  const secGrade = useMemo(() => {
    if (!audit) return '—';
    if (audit.security_grade) return audit.security_grade;
    if (secScore >= 95) return 'A+';
    if (secScore >= 85) return 'A';
    if (secScore >= 70) return 'B';
    if (secScore >= 55) return 'C';
    if (secScore >= 40) return 'D';
    return 'F';
  }, [audit, secScore]);

  const handleDownload = async (format: 'html' | 'cyclonedx' | 'spdx') => {
    if (!auditId) return;
    try {
      setDownloading((prev) => ({ ...prev, [format]: true }));
      await firmwareService.downloadReport(auditId, format);
    } catch (err) {
      logger.error('Report export failed', { auditId, format, err });
    } finally {
      setDownloading((prev) => ({ ...prev, [format]: false }));
    }
  };

  const handleDownloadBundle = async () => {
    if (!auditId) return;
    try {
      setDownloading((prev) => ({ ...prev, bundle: true }));
      await firmwareService.downloadReportBundle(auditId);
    } catch (err) {
      logger.error('Report bundle export failed', { auditId, err });
    } finally {
      setDownloading((prev) => ({ ...prev, bundle: false }));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!open || !auditId || !mounted) return null;

  const deviceTitle = asset?.vendor && asset?.device_model
    ? `${asset.vendor} ${asset.device_model}`
    : asset?.filename || audit?.id || 'Firmware Target';

  const topRemediations = audit?.score_breakdown?.top_remediations || [];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Executive Security Report"
      onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden print:max-h-none print:border-none print:shadow-none my-auto transition-all"
      >
        {/* ── 1. Header ── */}
        <ReportHeader
          deviceTitle={deviceTitle}
          auditId={auditId}
          downloadingBundle={!!downloading.bundle}
          onPrint={handlePrint}
          onDownloadBundle={handleDownloadBundle}
          onClose={onClose}
        />

        {/* ── 2. Tab Navigation ── */}
        <ReportTabBar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          remediationsCount={topRemediations.length}
          mitigationsCount={mitigations.length}
        />

        {/* ── 3. Content Area ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <div className="size-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Compiling regulatory audit report deliverable...
              </span>
            </div>
          ) : (
            <>
              {activeTab === 'scorecard' && (
                <ScorecardTab
                  audit={audit}
                  asset={asset}
                  secScore={secScore}
                  secGrade={secGrade}
                  findings={findings}
                  sbom={sbom}
                />
              )}

              {activeTab === 'remediations' && (
                <RemediationTab topRemediations={topRemediations} />
              )}

              {activeTab === 'mitigations' && (
                <MitigationsTab
                  mitigations={mitigations}
                  passRate={audit?.binary_mitigations_pass_rate || 0}
                />
              )}

              {activeTab === 'compliance' && (
                <ComplianceTab compliance={compliance} />
              )}
            </>
          )}
        </div>

        {/* ── 4. Deliverables Export Footer ── */}
        <ReportFooter downloading={downloading} onDownload={handleDownload} />
      </div>
    </div>,
    document.body
  );
}
