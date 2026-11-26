'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  useFirmwareAudit,
  useFirmwareEntropy,
  useFirmwareFindings,
  useFirmwareMitigations,
  useFirmwareSbom,
  useFirmwareAIInsights,
} from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAsset } from '@/features/firmware/types';
import {
  FirmwareEntropyChart,
  FirmwareMitigationsTable,
  FirmwareFindingsList,
  FirmwareSbomTable,
  FirmwareLiveExecutionView,
  FirmwareFilesystemExplorer,
  FirmwareAIInsightsView,
  FirmwareCopilotDrawer,
  FirmwareScoringView,
  FirmwareAuditTabsNav,
  FirmwareAuditHeader,
  FirmwareAuditKpiCards,
  FirmwareLogsView,
  FirmwareReportModal,
  type AuditDetailTab,
  type SeverityFilterType,
} from '@/features/firmware/components';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { FeatureErrorBoundary } from '@/components/ui/FeatureErrorBoundary';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';

function normalizeTab(tabParam?: string | null): AuditDetailTab {
  if (!tabParam) return 'scoring';
  const t = tabParam.toLowerCase().trim();
  switch (t) {
    case 'insights':
    case 'ai':
    case 'bedrock':
    case 'threat-model':
      return 'insights';
    case 'findings':
    case 'vulnerabilities':
    case 'vulns':
    case 'cwe':
    case 'secrets':
    case 'kev':
    case 'epss':
      return 'findings';
    case 'tree':
    case 'filesystem':
    case 'rootfs':
    case 'explorer':
    case 'files':
      return 'tree';
    case 'entropy':
    case 'entropy-curve':
    case 'curve':
      return 'entropy';
    case 'mitigations':
    case 'checksec':
    case 'hardening':
      return 'mitigations';
    case 'sbom':
    case 'packages':
    case 'components':
    case 'dependencies':
      return 'sbom';
    case 'logs':
    case 'terminal':
    case 'console':
    case 'trace':
      return 'logs';
    case 'scoring':
    case 'scorecard':
    case 'fss':
    case 'score':
    case 'overview':
    case 'posture':
    default:
      return 'scoring';
  }
}

export default function FirmwareAuditDetailPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const auditId = params?.id as string;

  const initialTab = useMemo(() => normalizeTab(searchParams.get('tab')), []);
  const initialSeverity = useMemo<SeverityFilterType>(() => {
    const tab = searchParams.get('tab')?.toLowerCase();
    const sev = (searchParams.get('severity') || searchParams.get('filter') || '').toUpperCase();
    if (tab === 'secrets' || sev === 'SECRETS') return 'SECRETS';
    if (tab === 'kev' || sev === 'CISA_KEV' || sev === 'KEV') return 'CISA_KEV';
    if (tab === 'epss' || sev === 'HIGH_EPSS' || sev === 'EPSS') return 'HIGH_EPSS';
    if (sev === 'HAS_POC' || sev === 'POC') return 'HAS_POC';
    if (['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(sev)) return sev as SeverityFilterType;
    return 'ALL';
  }, []);
  const initialFilePath = useMemo(() => searchParams.get('path') || null, []);

  const toast = useToast();

  const [activeTab, setActiveTab] = useState<AuditDetailTab>(initialTab);
  const [findingSeverity, setFindingSeverity] = useState<SeverityFilterType>(initialSeverity);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(initialFilePath);
  const [reRunning, setReRunning] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [copilotInitialPrompt, setCopilotInitialPrompt] = useState<string | undefined>(undefined);
  const [asset, setAsset] = useState<FirmwareAsset | null>(null);

  // Sync state when URL search params change (e.g. browser navigation)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam !== null) {
      const normalized = normalizeTab(tabParam);
      setActiveTab(normalized);
      if (tabParam.toLowerCase() === 'secrets') {
        setFindingSeverity('SECRETS');
      } else if (tabParam.toLowerCase() === 'kev') {
        setFindingSeverity('CISA_KEV');
      } else if (tabParam.toLowerCase() === 'epss') {
        setFindingSeverity('HIGH_EPSS');
      }
    }
    const filterParam = (searchParams.get('severity') || searchParams.get('filter') || '').toUpperCase();
    if (filterParam) {
      if (['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'SECRETS', 'CISA_KEV', 'HIGH_EPSS', 'HAS_POC'].includes(filterParam)) {
        setFindingSeverity(filterParam as SeverityFilterType);
      }
    }
    const pathParam = searchParams.get('path');
    if (pathParam !== null) {
      setSelectedFilePath(pathParam);
    }
  }, [searchParams]);

  // Deep-linking URL updater
  const updateTabUrl = useCallback(
    (newTab: AuditDetailTab, options?: { severity?: string | null; path?: string | null }) => {
      setActiveTab(newTab);
      const sp = new URLSearchParams(searchParams.toString());

      if (newTab === 'scoring') {
        sp.delete('tab');
      } else {
        sp.set('tab', newTab);
      }

      if (options?.severity !== undefined) {
        if (!options.severity || options.severity === 'ALL') {
          sp.delete('severity');
          sp.delete('filter');
        } else {
          sp.set('severity', options.severity);
        }
        setFindingSeverity((options.severity as any) || 'ALL');
      } else if (newTab !== 'findings') {
        sp.delete('severity');
        sp.delete('filter');
      }

      if (options?.path !== undefined) {
        if (!options.path) {
          sp.delete('path');
        } else {
          sp.set('path', options.path);
        }
        setSelectedFilePath(options.path);
      } else if (newTab !== 'tree') {
        sp.delete('path');
      }

      const qs = sp.toString();
      const targetUrl = qs ? `/firmware/audits/${auditId}?${qs}` : `/firmware/audits/${auditId}`;
      router.replace(targetUrl, { scroll: false });
    },
    [auditId, router, searchParams]
  );

  const { audit, loading: auditLoading, error: auditError, isStreaming, connectionMode, refetch: refetchAudit } = useFirmwareAudit(auditId, { poll: true, stream: true });
  const { entropy, loading: entropyLoading, error: entropyError, refetch: refetchEntropy } = useFirmwareEntropy(auditId);
  const { findings, loading: findingsLoading, error: findingsError, refetch: refetchFindings } = useFirmwareFindings(auditId);
  const { mitigations, loading: mitigationsLoading, error: mitigationsError, refetch: refetchMitigations } = useFirmwareMitigations(auditId);
  const { sbom, loading: sbomLoading, error: sbomError, refetch: refetchSbom } = useFirmwareSbom(auditId);
  const {
    insights,
    loading: insightsLoading,
    error: insightsError,
    regenerating: insightsRegenerating,
    regenerate: regenerateInsights,
    refetch: refetchInsights,
  } = useFirmwareAIInsights(auditId);

  // Fetch asset info if not present in audit
  useEffect(() => {
    if (audit?.asset) {
      setAsset(audit.asset);
    } else if (audit?.asset_id) {
      firmwareService.getAsset(audit.asset_id).then(setAsset).catch(() => {});
    }
  }, [audit?.asset, audit?.asset_id]);

  // When audit completes, reload all detailed telemetry sub-datasets
  useEffect(() => {
    if (audit?.status === 'completed') {
      refetchEntropy();
      refetchFindings();
      refetchMitigations();
      refetchSbom();
      refetchInsights();
    }
  }, [audit?.status, refetchEntropy, refetchFindings, refetchMitigations, refetchSbom, refetchInsights]);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const handleOpenReport = () => {
    setIsReportModalOpen(true);
  };

  const handleDownloadRootfs = () => {
    firmwareService.downloadRootfs(auditId);
  };

  const handleRerunAudit = async () => {
    if (!audit?.asset_id || reRunning) return;
    try {
      setReRunning(true);
      const newAudit = await firmwareService.launchAudit(audit.asset_id, audit.profile || 'deep');
      router.push(`/firmware/audits/${newAudit.id}`);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to rerun firmware audit');
      logger.error('Failed to rerun firmware audit', { auditId, assetId: audit?.asset_id, err });
      toast.error(msg);
    } finally {
      setReRunning(false);
    }
  };

  const counts = useMemo(
    () => ({
      findings: findings.length,
      unpackedFiles: audit?.unpacked_files_count ?? 0,
      mitigations: mitigations.length,
      sbomPackages: sbom.length,
      executionLogs: audit?.execution_logs?.length ?? 0,
    }),
    [findings.length, audit?.unpacked_files_count, mitigations.length, sbom.length, audit?.execution_logs?.length]
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-5 w-full pb-16">
      {/* ── 1. Top Hero Header Card ────────────────────────────────────── */}
      {auditError && (
        <ErrorRetryBanner
          error={auditError}
          title="Failed to load firmware audit"
          onRetry={refetchAudit}
          retryLabel="Retry Loading Audit"
        />
      )}

      <FirmwareAuditHeader
        audit={audit}
        asset={asset}
        auditId={auditId}
        auditLoading={auditLoading}
        onRefresh={refetchAudit}
        onOpenCopilot={() => {
          setCopilotInitialPrompt(undefined);
          setIsCopilotOpen(true);
        }}
        onDownloadRootfs={handleDownloadRootfs}
        onOpenReport={handleOpenReport}
        onRerunAudit={handleRerunAudit}
        onInspectLogs={() => updateTabUrl('logs')}
        reRunning={reRunning}
      />

      {/* ── 2. Live Execution Status View (If running) ─────────────────── */}
      {audit && (audit.status === 'extracting' || audit.status === 'analyzing' || audit.status === 'pending') && (
        <FirmwareLiveExecutionView
          audit={audit}
          isStreaming={isStreaming}
          connectionMode={connectionMode}
          onRefresh={refetchAudit}
        />
      )}

      {/* ── 3. High-Impact KPI Posture Metric Cards ────────────────────── */}
      <FirmwareAuditKpiCards
        audit={audit}
        mitigations={mitigations}
        sbom={sbom}
        findings={findings}
        onSelectTab={(tab, options) => updateTabUrl(tab, options)}
      />

      {/* ── 4. Tabbed Investigation Workspace ──────────────────────────── */}
      <section className="space-y-4">
        <FirmwareAuditTabsNav
          activeTab={activeTab}
          onTabChange={(tab) => updateTabUrl(tab)}
          counts={counts}
        />

        {/* Tab Content Panels */}
        <div className="animate-in fade-in duration-150">
          {activeTab === 'scoring' && (
            <FirmwareScoringView audit={audit} auditId={auditId} />
          )}

          {activeTab === 'insights' && (
            insightsError && !insights ? (
              <ErrorRetryBanner
                error={insightsError}
                title="Failed to load AI security insights"
                onRetry={refetchInsights}
                retryLabel="Retry Loading Insights"
              />
            ) : (
              <FirmwareAIInsightsView
                insights={insights}
                loading={insightsLoading}
                regenerating={insightsRegenerating}
                onRegenerate={regenerateInsights}
                onOpenCopilot={(prompt) => {
                  setCopilotInitialPrompt(prompt);
                  setIsCopilotOpen(true);
                }}
              />
            )
          )}

          {activeTab === 'findings' && (
            findingsError && findings.length === 0 ? (
              <ErrorRetryBanner
                error={findingsError}
                title="Failed to load firmware findings"
                onRetry={refetchFindings}
                retryLabel="Retry Loading Findings"
              />
            ) : (
              <FirmwareFindingsList
                findings={findings}
                loading={findingsLoading}
                initialSeverity={findingSeverity}
                onSeverityChange={(sev) => updateTabUrl('findings', { severity: sev })}
                onInspectFile={(path) => updateTabUrl('tree', { path })}
              />
            )
          )}

          {activeTab === 'tree' && (
            <FirmwareFilesystemExplorer
              auditId={auditId}
              initialPath={selectedFilePath}
              onPathSelect={(path: string) => updateTabUrl('tree', { path })}
            />
          )}

          {activeTab === 'entropy' && (
            entropyError && !entropy ? (
              <ErrorRetryBanner
                error={entropyError}
                title="Failed to load entropy analysis"
                onRetry={refetchEntropy}
                retryLabel="Retry Loading Entropy"
              />
            ) : (
              <FirmwareEntropyChart entropyData={entropy} loading={entropyLoading} />
            )
          )}

          {activeTab === 'mitigations' && (
            mitigationsError && mitigations.length === 0 ? (
              <ErrorRetryBanner
                error={mitigationsError}
                title="Failed to load binary mitigations"
                onRetry={refetchMitigations}
                retryLabel="Retry Loading Mitigations"
              />
            ) : (
              <FirmwareMitigationsTable mitigations={mitigations} loading={mitigationsLoading} />
            )
          )}

          {activeTab === 'sbom' && (
            sbomError && sbom.length === 0 ? (
              <ErrorRetryBanner
                error={sbomError}
                title="Failed to load SBOM components"
                onRetry={refetchSbom}
                retryLabel="Retry Loading SBOM"
              />
            ) : (
              <FirmwareSbomTable auditId={auditId} packages={sbom} loading={sbomLoading} />
            )
          )}

          {activeTab === 'logs' && (
            <FirmwareLogsView
              audit={audit}
              entropy={entropy}
              mitigationsCount={mitigations.length}
              sbomCount={sbom.length}
            />
          )}
        </div>
      </section>

      {/* ── 5. Interactive Copilot Slide-over Drawer ──────────────────── */}
      {audit && (
        <FeatureErrorBoundary fallbackTitle="AI Copilot unavailable">
          <FirmwareCopilotDrawer
            isOpen={isCopilotOpen}
            onClose={() => setIsCopilotOpen(false)}
            audit={audit}
            initialPrompt={copilotInitialPrompt}
          />
        </FeatureErrorBoundary>
      )}

      {/* ── 6. In-App Executive Report Modal ──────────────────────────── */}
      <FirmwareReportModal
        auditId={auditId}
        open={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        asset={asset}
      />
    </div>
  );
}
