'use client';
// src/app/dashboard/reports/page.tsx
// Authoritative Pentoolkit V2 Reports Page Coordinator

import React, { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/contexts/toast-context';
import { downloadReport } from '@/features/reports/services/reports.service';
import { useReportsSummary } from '@/features/reports/hooks/use-reports-summary';
import { useReportsList } from '@/features/reports/hooks/use-reports-list';
import { useReportsRealtime } from '@/features/reports/hooks/use-reports-realtime';
import { ReportsHeader } from '@/features/reports/components/ReportsHeader';
import { ReportsStats } from '@/features/reports/components/ReportsStats';
import { ReportsAnalytics } from '@/features/reports/components/ReportsAnalytics';
import { ReportsToolbar } from '@/features/reports/components/ReportsToolbar';
import { GenerateReportModal } from '@/features/reports/components/GenerateReportModal';
import { ShareReportModal } from '@/features/reports/components/ShareReportModal';
import { ReportQuickPreviewDrawer } from '@/features/reports/components/ReportQuickPreviewDrawer';
import { ReportsTable } from '@/features/reports/components/ReportsTable';
import { useAuth } from '@/contexts/auth-context';
import { listScans } from '@/features/scans/services/scans.service';
import { extractApiError } from '@/lib/utils/api-error';
import {
  DEFAULT_REPORTS_LIST_QUERY,
  DEFAULT_REPORTS_SUMMARY_RANGE,
  type ReportsListQuery,
  type ReportsListSort,
  type ReportsSource,
  type ReportFormat,
  type ReportStatus,
  type ReportsSummaryRange,
  type ReportListItem,
} from '@/features/reports/types';

const SEARCH_DEBOUNCE_MS = 300;

export default function ReportsPage() {
  const router = useRouter();
  const { success, error: toastError } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState<Partial<ReportsListQuery>>({ ...DEFAULT_REPORTS_LIST_QUERY });
  const [summaryRange, setSummaryRange] = useState<ReportsSummaryRange>(DEFAULT_REPORTS_SUMMARY_RANGE);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generateScanId, setGenerateScanId] = useState<string | undefined>(undefined);
  const [sharingScanId, setSharingScanId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<ReportListItem | null>(null);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = searchInput.trim();
      setQuery((q) => ((q.q ?? '') === trimmed ? q : { ...q, q: trimmed || undefined, offset: 0 }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchInput]);

  const {
    reports,
    pagination,
    isLoading,
    isRefreshing: listRefreshing,
    error: listError,
    refresh: refreshList,
  } = useReportsList(query);

  const {
    summary,
    isLoading: summaryLoading,
    isRefreshing: summaryRefreshing,
    error: summaryError,
    refresh: refreshSummary,
  } = useReportsSummary(summaryRange);

  const { user, activeOrgId } = useAuth();
  const { isConnected: isWsLive } = useReportsRealtime({ orgId: activeOrgId });
  const [hasCompletedScans, setHasCompletedScans] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await listScans({ limit: 1, status: 'completed' });
        if (mounted) {
          setHasCompletedScans((res.total ?? 0) > 0 || (res.items && res.items.length > 0));
        }
      } catch {
        if (mounted) setHasCompletedScans(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [activeOrgId]);

  const memberships = user?.memberships || [];
  const hasOtherOrgs = memberships.length > 1;
  const orgName = activeOrgId && activeOrgId !== 'personal' ? 'this organization' : 'Personal Workspace';

  const handleRefreshAll = () => {
    refreshList();
    refreshSummary();
  };

  const limit = query.limit ?? DEFAULT_REPORTS_LIST_QUERY.limit;
  const currentPage = Math.floor((query.offset ?? 0) / limit) + 1;

  const handleSourceChange = (source: ReportsSource | 'all') => {
    setQuery((q) => ({ ...q, source: source === 'all' ? undefined : source, offset: 0 }));
  };

  const handleSortChange = (sort: ReportsListSort) => {
    setQuery((q) => ({ ...q, sort, offset: 0 }));
  };

  const handlePageChange = (page: number) => {
    setQuery((q) => ({ ...q, offset: (page - 1) * limit }));
  };

  const handleApplyFilters = (filters: {
    status?: ReportStatus;
    format?: ReportFormat;
    dateFrom?: string;
    dateTo?: string;
  }) => {
    setQuery((q) => ({
      ...q,
      status: filters.status,
      format: filters.format,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      offset: 0,
    }));
  };

  const handleResetAdvancedFilters = () => {
    setQuery((q) => ({
      ...q,
      status: undefined,
      format: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      offset: 0,
    }));
  };

  const clearAllCriteria = () => {
    setSearchInput('');
    setQuery({ ...DEFAULT_REPORTS_LIST_QUERY });
  };

  const handleDownload = async (scanId: string, format: ReportFormat) => {
    const key = `${scanId}-${format}`;
    setDownloading((prev) => ({ ...prev, [key]: true }));
    try {
      const item = reports.find((r) => r.scan_id === scanId);
      const target = item?.target?.display_name;
      const date =
        item?.latest_ready_report?.completed_at ||
        item?.report?.completed_at ||
        item?.report?.created_at;
      await downloadReport(scanId, format, null, target, date);
      success(`${format.toUpperCase()} report downloaded`);
    } catch (err: unknown) {
      toastError('Download Failed', extractApiError(err, 'Failed to download report deliverable. Please try again.'));
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleView = (scanId: string) => {
    router.push(`/dashboard/reports/${scanId}`);
  };

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (query.status) count++;
    if (query.format) count++;
    if (query.dateFrom || query.dateTo) count++;
    return count;
  }, [query.status, query.format, query.dateFrom, query.dateTo]);

  const hasActiveQuery = Boolean(
    query.q ||
      query.source ||
      query.status ||
      query.format ||
      query.dateFrom ||
      query.dateTo
  );

  return (
    <div className="space-y-4 pb-12 animate-fadeUp font-sans text-[14px]">
      {/* 1. Page Header */}
      <ReportsHeader
        onRefresh={handleRefreshAll}
        isRefreshing={listRefreshing || isLoading || summaryRefreshing}
        onGenerateReport={() => setIsGenerateModalOpen(true)}
        isLive={isWsLive}
      />

      {/* 2. Summary Stat Cards */}
      <ReportsStats
        summary={summary}
        isLoading={summaryLoading}
        error={summaryError}
        onRetry={refreshSummary}
      />

      {/* 3. Reports Analytics */}
      <ReportsAnalytics
        summary={summary}
        isLoading={summaryLoading}
        range={summaryRange}
        onRangeChange={setSummaryRange}
      />

      {/* 4. Search, Source Tabs, Filters & Sort */}
      <ReportsToolbar
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        query={query}
        onSourceChange={handleSourceChange}
        onSortChange={handleSortChange}
        onApplyFilters={handleApplyFilters}
        onResetAdvancedFilters={handleResetAdvancedFilters}
        onRemoveStatus={() => setQuery((q) => ({ ...q, status: undefined, offset: 0 }))}
        onRemoveFormat={() => setQuery((q) => ({ ...q, format: undefined, offset: 0 }))}
        onRemoveDate={() => setQuery((q) => ({ ...q, dateFrom: undefined, dateTo: undefined, offset: 0 }))}
        activeAdvancedCount={activeAdvancedCount}
        onGenerateReport={() => {
          setGenerateScanId(undefined);
          setIsGenerateModalOpen(true);
        }}
      />

      {/* 5. Reports Table */}
      <ReportsTable
        reports={reports}
        pagination={pagination}
        isLoading={isLoading}
        error={listError}
        onRetry={refreshList}
        page={currentPage}
        onPageChange={handlePageChange}
        onView={handleView}
        onDownload={handleDownload}
        onShare={(scanId) => setSharingScanId(scanId)}
        onQuickPreview={(item) => setPreviewItem(item)}
        downloadingKeys={downloading}
        hasActiveQuery={hasActiveQuery}
        onClearQuery={clearAllCriteria}
        onGenerateReport={() => {
          setGenerateScanId(undefined);
          setIsGenerateModalOpen(true);
        }}
        onGenerateDeliverable={(scanId) => {
          setGenerateScanId(scanId);
          setIsGenerateModalOpen(true);
        }}
        hasOtherOrgs={hasOtherOrgs}
        orgName={orgName}
        hasCompletedScans={hasCompletedScans}
      />

      {/* 6. Quick Preview Drawer */}
      <ReportQuickPreviewDrawer
        reportItem={previewItem}
        onClose={() => setPreviewItem(null)}
        onShare={(scanId) => {
          setPreviewItem(null);
          setSharingScanId(scanId);
        }}
        onGenerateDeliverable={(scanId) => {
          setPreviewItem(null);
          setGenerateScanId(scanId);
          setIsGenerateModalOpen(true);
        }}
      />

      {/* 7. Share Report Modal */}
      {sharingScanId && (
        <ShareReportModal
          isOpen={Boolean(sharingScanId)}
          scanId={sharingScanId}
          target={reports.find((r) => r.scan_id === sharingScanId)?.target?.display_name}
          onClose={() => setSharingScanId(null)}
        />
      )}

      {/* 8. Generate Report Modal */}
      <GenerateReportModal
        isOpen={isGenerateModalOpen}
        initialScanId={generateScanId}
        onClose={() => {
          setIsGenerateModalOpen(false);
          setGenerateScanId(undefined);
        }}
        onSuccess={() => {
          refreshList();
          refreshSummary();
        }}
      />
    </div>
  );
}
