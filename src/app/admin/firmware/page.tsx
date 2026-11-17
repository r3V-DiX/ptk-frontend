// Path: src/app/admin/firmware/page.tsx
// Authoritative Pentoolkit V2 Platform Admin Firmware & IoT Lab Management Console (FE-V2-PLATFORM-ADMIN-FIRMWARE)

'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { Layers, FolderArchive, ShieldAlert, Package, Server } from 'lucide-react';
import {
  usePlatformFirmwareOverview,
  usePlatformFirmwareAudits,
  usePlatformFirmwareAssets,
  usePlatformFirmwareFindings,
  usePlatformFirmwareSBOM,
  usePlatformFirmwareSystemStatus,
  useCancelPlatformFirmwareAudit,
  useRetryPlatformFirmwareAudit,
  useDeletePlatformFirmwareAsset,
  useRunPlatformFirmwareJanitor,
} from '@/features/platform-admin/hooks/use-platform-firmware';
import { useAdminLiveFirmware } from '@/features/platform-admin/hooks/use-admin-live-stream';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';

import { FirmwareHeader } from './_components/FirmwareHeader';
import { FirmwareKpis } from './_components/FirmwareKpis';
import { FirmwareAuditsTab } from './_components/FirmwareAuditsTab';
import { FirmwareAssetsTab } from './_components/FirmwareAssetsTab';
import { FirmwareFindingsTab } from './_components/FirmwareFindingsTab';
import { FirmwareSbomTab } from './_components/FirmwareSbomTab';
import { FirmwareSystemTab } from './_components/FirmwareSystemTab';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';

type TabType = 'audits' | 'assets' | 'findings' | 'sbom' | 'system';

export default function PlatformAdminFirmwarePage() {
  const { success, error: toastError } = useToast();
  const [activeTab, setActiveTab] = useState<TabType>('audits');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Search & Filter States
  const [auditSearch, setAuditSearch] = useState('');
  const [auditStatus, setAuditStatus] = useState<string>('');
  const [auditPage, setAuditPage] = useState(0);

  const [assetSearch, setAssetSearch] = useState('');
  const [assetPage, setAssetPage] = useState(0);

  const [findingSearch, setFindingSearch] = useState('');
  const [findingSeverity, setFindingSeverity] = useState('');
  const [findingPage, setFindingPage] = useState(0);

  const [sbomSearch, setSbomSearch] = useState('');
  const [sbomHasCves, setSbomHasCves] = useState<boolean | undefined>(undefined);
  const [sbomPage, setSbomPage] = useState(0);

  // Janitor Modal Confirmation
  const [janitorModalOpen, setJanitorModalOpen] = useState(false);
  const [copiedSha, setCopiedSha] = useState<string | null>(null);

  // Delete Asset Modal
  const [deleteAssetOpen, setDeleteAssetOpen] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<{ id: string; name: string } | null>(null);

  // Queries
  const {
    data: overview,
    isLoading: overviewLoading,
    refetch: refetchOverview,
  } = usePlatformFirmwareOverview();

  const {
    data: auditsData,
    isLoading: auditsLoading,
    refetch: refetchAudits,
  } = usePlatformFirmwareAudits({
    search: auditSearch || undefined,
    status: auditStatus || undefined,
    limit: 25,
    offset: auditPage * 25,
  });

  const {
    data: assetsData,
    isLoading: assetsLoading,
    refetch: refetchAssets,
  } = usePlatformFirmwareAssets({
    search: assetSearch || undefined,
    limit: 25,
    offset: assetPage * 25,
  });

  const {
    data: findingsData,
    isLoading: findingsLoading,
    refetch: refetchFindings,
  } = usePlatformFirmwareFindings({
    search: findingSearch || undefined,
    severity: findingSeverity || undefined,
    limit: 25,
    offset: findingPage * 25,
  });

  const {
    data: sbomData,
    isLoading: sbomLoading,
    refetch: refetchSBOM,
  } = usePlatformFirmwareSBOM({
    search: sbomSearch || undefined,
    has_cves: sbomHasCves,
    limit: 25,
    offset: sbomPage * 25,
  });

  const {
    data: systemStatus,
    isLoading: systemLoading,
    refetch: refetchSystem,
  } = usePlatformFirmwareSystemStatus();

  // Mutations
  const cancelAudit = useCancelPlatformFirmwareAudit();
  const retryAudit = useRetryPlatformFirmwareAudit();
  const deleteAsset = useDeletePlatformFirmwareAsset();
  const runJanitor = useRunPlatformFirmwareJanitor();

  // Real-time WebSocket live telemetry stream
  const { isLive: isWsLive } = useAdminLiveFirmware();

  // Adaptive Polling loop (relax from 12s to 60s when WebSocket is active)
  useEffect(() => {
    if (!autoRefresh) return;
    const pollInterval = isWsLive ? 60_000 : 12_000;
    const interval = setInterval(() => {
      refetchOverview();
      if (activeTab === 'audits') refetchAudits();
      if (activeTab === 'assets') refetchAssets();
      if (activeTab === 'findings') refetchFindings();
      if (activeTab === 'sbom') refetchSBOM();
      if (activeTab === 'system') refetchSystem();
    }, pollInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, isWsLive, activeTab, refetchOverview, refetchAudits, refetchAssets, refetchFindings, refetchSBOM, refetchSystem]);

  const handleManualRefresh = async () => {
    await Promise.all([
      refetchOverview(),
      refetchAudits(),
      refetchAssets(),
      refetchFindings(),
      refetchSBOM(),
      refetchSystem(),
    ]);
    success('Firmware control plane telemetry refreshed.');
  };

  const handleCancelAudit = async (id: string) => {
    try {
      await cancelAudit.mutateAsync(id);
      success(`Audit ${id} terminated successfully.`);
      refetchAudits();
      refetchOverview();
    } catch (err) {
      toastError(extractApiError(err, 'Failed to cancel audit.'));
    }
  };

  const handleRetryAudit = async (id: string) => {
    try {
      const res = await retryAudit.mutateAsync(id);
      success(`Audit re-dispatched to worker pool. New task: ${res.new_audit_id}`);
      refetchAudits();
      refetchOverview();
    } catch (err) {
      toastError(extractApiError(err, 'Failed to retry audit.'));
    }
  };

  const handleDeleteAsset = (id: string, name: string) => {
    setAssetToDelete({ id, name });
    setDeleteAssetOpen(true);
  };

  const handleConfirmDeleteAsset = async () => {
    if (!assetToDelete) return;
    try {
      await deleteAsset.mutateAsync(assetToDelete.id);
      success(`Asset ${assetToDelete.name} and raw blobs permanently deleted.`);
      setDeleteAssetOpen(false);
      setAssetToDelete(null);
      refetchAssets();
      refetchOverview();
    } catch (err) {
      toastError(extractApiError(err, 'Failed to delete asset.'));
    }
  };

  const handleTriggerJanitor = async () => {
    try {
      setJanitorModalOpen(false);
      const res = await runJanitor.mutateAsync();
      success(
        `Janitor finished: purged ${res.purged_workspaces_count} workspaces, ${res.purged_binary_blobs_count} blobs, ${res.cleaned_upload_sessions} sessions.`
      );
      refetchOverview();
      refetchSystem();
    } catch (err) {
      toastError(extractApiError(err, 'Janitor execution failed.'));
    }
  };

  const handleCopySha = (sha: string) => {
    navigator.clipboard.writeText(sha);
    setCopiedSha(sha);
    setTimeout(() => setCopiedSha(null), 2000);
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`;
  };

  return (
    <div className="space-y-6">
      {/* ── Top Header (System Health Theme) ────────────────────────────────── */}
      <FirmwareHeader
        autoRefresh={autoRefresh}
        setAutoRefresh={setAutoRefresh}
        onRefresh={handleManualRefresh}
        onOpenJanitor={() => setJanitorModalOpen(true)}
        loading={overviewLoading}
        totalAudits={overview?.total_audits ?? 0}
        activeAudits={overview?.active_audits ?? 0}
        failedAudits={overview?.failed_audits ?? 0}
        isLive={isWsLive}
      />

      {/* ── KPI Summary Cards ─────────────────────────────────────────────────── */}
      <FirmwareKpis overview={overview} formatBytes={formatBytes} />

      {/* ── Sub-Navigation Tabs (Pill Segmented Control) ────────────────────── */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)]">
        <button
          onClick={() => setActiveTab('audits')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'audits'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/50'
          }`}
        >
          <Layers size={14} className={activeTab === 'audits' ? 'text-indigo-400' : ''} />
          <span>Cluster Audits Queue</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            {auditsData?.total ?? 0}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('assets')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'assets'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/50'
          }`}
        >
          <FolderArchive size={14} className={activeTab === 'assets' ? 'text-blue-400' : ''} />
          <span>Global Assets Catalog</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            {assetsData?.total ?? 0}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('findings')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'findings'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/50'
          }`}
        >
          <ShieldAlert size={14} className={activeTab === 'findings' ? 'text-amber-400' : ''} />
          <span>Vulnerabilities &amp; Secrets</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            {findingsData?.total ?? 0}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('sbom')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'sbom'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/50'
          }`}
        >
          <Package size={14} className={activeTab === 'sbom' ? 'text-purple-400' : ''} />
          <span>Supply Chain (SBOM)</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            {sbomData?.total ?? 0}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('system')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'system'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/50'
          }`}
        >
          <Server size={14} className={activeTab === 'system' ? 'text-emerald-400' : ''} />
          <span>Host Extractors &amp; Storage Console</span>
        </button>
      </div>

      {/* ── TAB VIEWS ──────────────────────────────────────────────────────────── */}
      {activeTab === 'audits' && (
        <FirmwareAuditsTab
          auditsData={auditsData}
          loading={auditsLoading}
          search={auditSearch}
          setSearch={setAuditSearch}
          status={auditStatus}
          setStatus={setAuditStatus}
          page={auditPage}
          setPage={setAuditPage}
          onCancelAudit={handleCancelAudit}
          onRetryAudit={handleRetryAudit}
        />
      )}

      {activeTab === 'assets' && (
        <FirmwareAssetsTab
          assetsData={assetsData}
          loading={assetsLoading}
          search={assetSearch}
          setSearch={setAssetSearch}
          page={assetPage}
          setPage={setAssetPage}
          copiedSha={copiedSha}
          onCopySha={handleCopySha}
          onDeleteAsset={handleDeleteAsset}
          formatBytes={formatBytes}
        />
      )}

      {activeTab === 'findings' && (
        <FirmwareFindingsTab
          findingsData={findingsData}
          loading={findingsLoading}
          search={findingSearch}
          setSearch={setFindingSearch}
          severity={findingSeverity}
          setSeverity={setFindingSeverity}
          page={findingPage}
          setPage={setFindingPage}
        />
      )}

      {activeTab === 'sbom' && (
        <FirmwareSbomTab
          sbomData={sbomData}
          loading={sbomLoading}
          search={sbomSearch}
          setSearch={setSbomSearch}
          hasCves={sbomHasCves}
          setHasCves={setSbomHasCves}
          page={sbomPage}
          setPage={setSbomPage}
        />
      )}

      {activeTab === 'system' && (
        <FirmwareSystemTab
          systemStatus={systemStatus}
          formatBytes={formatBytes}
          onOpenJanitor={() => setJanitorModalOpen(true)}
        />
      )}

      {/* ── Confirmation Modal for Janitor ────────────────────────────────────── */}
      <ActionConfirmModal
        open={janitorModalOpen}
        intent="warning"
        animation="trash"
        title="Run storage janitor"
        description="This cluster-wide storage cleanup will permanently remove expired workspaces, purge orphaned binary blobs, and clean up abandoned upload sessions."
        consequences={[
          { icon: 'lose', text: 'Expired workspaces will be permanently purged' },
          { icon: 'lose', text: 'Orphaned binary blobs will be deleted' },
          { icon: 'lose', text: 'Abandoned upload sessions will be cleaned up' },
          { icon: 'gain', text: 'Audit deliverables and findings will remain intact' },
        ]}
        confirmLabel="Run Janitor"
        cancelLabel="Cancel"
        onConfirm={handleTriggerJanitor}
        onCancel={() => setJanitorModalOpen(false)}
        onOpenChange={(isOpen) => !isOpen && setJanitorModalOpen(false)}
        loading={runJanitor.isPending}
      />

      {/* ── Delete Asset Confirmation Modal ────────────────────────────────────── */}
      <ActionConfirmModal
        open={deleteAssetOpen}
        onOpenChange={setDeleteAssetOpen}
        intent="danger"
        title="Delete asset"
        description={
          assetToDelete
            ? `Delete the firmware asset "${assetToDelete.name}"? All associated audits, findings, and stored binaries will be permanently removed. This cannot be undone.`
            : 'Delete this asset?'
        }
        consequences={[
          { icon: 'lose', text: 'The asset file and stored binary will be permanently deleted' },
          { icon: 'lose', text: 'All audit records and findings associated with this asset will be removed' },
          { icon: 'lose', text: 'SBOM data, entropy analysis, and AI insights for all audits will be deleted' },
          { icon: 'neutral', text: 'This action cannot be undone' },
        ]}
        confirmLabel="Delete asset"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeleteAsset}
        loading={deleteAsset.isPending}
        onCancel={() => setDeleteAssetOpen(false)}
      />
    </div>
  );
}
