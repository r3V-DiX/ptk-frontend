'use client';
// src/features/targets/components/TargetReportsTab.tsx
// Reports for this target only. Reuses the Reports list hook, table, drawer and
// modals. GET /api/v2/reports has no target filter, so the existing `q` search
// narrows the request to this host server-side and the page of results is then
// reduced to exact host matches — nothing beyond the workspace's own reports is
// requested, and the global Reports page is untouched.

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { extractApiError } from '@/lib/utils/api-error';
import { downloadReport } from '@/features/reports/services/reports.service';
import { useReportsList } from '@/features/reports/hooks/use-reports-list';
import { useReportsRealtime } from '@/features/reports/hooks/use-reports-realtime';
import { ReportsTable } from '@/features/reports/components/ReportsTable';
import { ReportQuickPreviewDrawer } from '@/features/reports/components/ReportQuickPreviewDrawer';
import { ShareReportModal } from '@/features/reports/components/ShareReportModal';
import { GenerateReportModal } from '@/features/reports/components/GenerateReportModal';
import type { ReportFormat, ReportListItem, ReportsListQuery } from '@/features/reports/types';

const PAGE_LIMIT = 100;

export interface TargetReportsTabProps {
    targetHost: string;
    /** From the scans the page already fetched — avoids an extra request. */
    hasCompletedScans: boolean;
}

export function TargetReportsTab({ targetHost, hasCompletedScans }: TargetReportsTabProps) {
    const router = useRouter();
    const { success, error: toastError } = useToast();
    const { activeOrgId } = useAuth();

    const query = useMemo<Partial<ReportsListQuery>>(() => ({ q: targetHost, limit: PAGE_LIMIT }), [targetHost]);
    const { reports: candidates, isLoading, error, refresh } = useReportsList(query);
    useReportsRealtime({ orgId: activeOrgId });

    const reports = useMemo(() => {
        const host = targetHost.toLowerCase();
        return candidates.filter(r => r.target.display_name.toLowerCase() === host);
    }, [candidates, targetHost]);

    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [previewItem, setPreviewItem] = useState<ReportListItem | null>(null);
    const [sharingScanId, setSharingScanId] = useState<string | null>(null);
    const [generateOpen, setGenerateOpen] = useState(false);
    const [generateScanId, setGenerateScanId] = useState<string | undefined>(undefined);

    const openGenerate = (scanId?: string) => {
        setGenerateScanId(scanId);
        setGenerateOpen(true);
    };

    const handleDownload = async (scanId: string, format: ReportFormat) => {
        const key = `${scanId}-${format}`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try {
            const item = reports.find(r => r.scan_id === scanId);
            const date = item?.latest_ready_report?.completed_at || item?.report?.completed_at || item?.report?.created_at;
            await downloadReport(scanId, format, null, item?.target?.display_name, date);
            success(`${format.toUpperCase()} report downloaded`);
        } catch (err: unknown) {
            toastError('Download Failed', extractApiError(err, 'Failed to download report deliverable. Please try again.'));
        } finally {
            setDownloading(prev => ({ ...prev, [key]: false }));
        }
    };

    return (
        <>
            <ReportsTable
                reports={reports}
                pagination={{ total: reports.length, limit: PAGE_LIMIT, offset: 0, has_more: false }}
                isLoading={isLoading}
                error={error}
                onRetry={refresh}
                page={1}
                onPageChange={() => undefined}
                onView={scanId => router.push(`/dashboard/reports/${encodeURIComponent(scanId)}`)}
                onDownload={handleDownload}
                onShare={setSharingScanId}
                onQuickPreview={setPreviewItem}
                downloadingKeys={downloading}
                hasActiveQuery={false}
                onClearQuery={() => undefined}
                onGenerateReport={() => openGenerate()}
                onGenerateDeliverable={openGenerate}
                hasCompletedScans={hasCompletedScans}
            />

            <ReportQuickPreviewDrawer
                reportItem={previewItem}
                onClose={() => setPreviewItem(null)}
                onShare={scanId => { setPreviewItem(null); setSharingScanId(scanId); }}
                onGenerateDeliverable={scanId => { setPreviewItem(null); openGenerate(scanId); }}
            />

            {sharingScanId && (
                <ShareReportModal
                    isOpen
                    scanId={sharingScanId}
                    target={reports.find(r => r.scan_id === sharingScanId)?.target?.display_name}
                    onClose={() => setSharingScanId(null)}
                />
            )}

            <GenerateReportModal
                isOpen={generateOpen}
                initialScanId={generateScanId}
                onClose={() => { setGenerateOpen(false); setGenerateScanId(undefined); }}
                onSuccess={() => { refresh(); }}
            />
        </>
    );
}
