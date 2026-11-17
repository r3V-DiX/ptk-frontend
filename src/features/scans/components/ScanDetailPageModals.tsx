'use client';
// src/features/scans/components/ScanDetailPageModals.tsx

import React from 'react';
import { useRouter } from 'next/navigation';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import NmapBulkModal from '@/features/scans/components/NmapBulkModal';
import RescanChoiceModal from '@/features/scans/components/RescanChoiceModal';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import type { Finding } from '@/features/findings/services/findings.service';

interface Props {
    selectedFinding: Finding | null;
    onCloseFinding: () => void;
    onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
    findings?: Finding[];
    onSelectFinding?: (finding: Finding) => void;
    showNmapModal: boolean;
    onCloseNmapModal: () => void;
    subfinderSubdomains: string[];
    target: string;
    showCancelConfirm: boolean;
    onCloseCancelConfirm: () => void;
    onConfirmCancel: () => void;
    showDeleteConfirm: boolean;
    onCloseDeleteConfirm: () => void;
    onConfirmDelete: () => void;
    onDeleted?: () => void;
    showRescanChoiceModal?: boolean;
    onCloseRescanChoiceModal?: () => void;
    onRescanInScanOrg?: () => void;
    onRescanInActiveOrg?: () => void;
    scanOrgName?: string;
    activeOrgName?: string;
    rescanning?: boolean;
}

export default function ScanDetailPageModals({
    selectedFinding,
    onCloseFinding,
    onStatusChange,
    findings,
    onSelectFinding,
    showNmapModal,
    onCloseNmapModal,
    subfinderSubdomains,
    target,
    showCancelConfirm,
    onCloseCancelConfirm,
    onConfirmCancel,
    showDeleteConfirm,
    onCloseDeleteConfirm,
    onConfirmDelete,
    onDeleted,
    showRescanChoiceModal,
    onCloseRescanChoiceModal,
    onRescanInScanOrg,
    onRescanInActiveOrg,
    scanOrgName,
    activeOrgName,
    rescanning,
}: Props) {
    const router = useRouter();

    return (
        <>
            {selectedFinding && (
                <FindingDetailModal
                    finding={selectedFinding}
                    onClose={onCloseFinding}
                    onStatusChange={onStatusChange}
                    findingsList={findings}
                    onNavigateFinding={onSelectFinding}
                />
            )}
            {showNmapModal && (
                <NmapBulkModal
                    subdomains={subfinderSubdomains}
                    parentTarget={target}
                    onClose={onCloseNmapModal}
                    onLaunched={id => router.push(`/dashboard/scans/bulk/${id}`)}
                />
            )}
            <ActionConfirmModal
                open={showCancelConfirm}
                intent="warning"
                animation="stop-scan"
                title="Cancel scan"
                description={`Stop the scan running on ${target}? Findings collected so far will be preserved.`}
                consequences={[
                    { icon: 'lose', text: 'The active scan execution will be terminated immediately' },
                    { icon: 'gain', text: 'Findings collected so far will be preserved' },
                    { icon: 'neutral', text: 'The scan can be re-run later' },
                ]}
                confirmLabel="Cancel Scan"
                cancelLabel="Keep Running"
                onConfirm={onConfirmCancel}
                onCancel={onCloseCancelConfirm}
                onOpenChange={onCloseCancelConfirm}
            />
            <ActionConfirmModal
                open={showDeleteConfirm}
                intent="danger"
                title="Delete scan"
                description="This will permanently delete the scan and all its findings. This cannot be undone."
                consequences={[
                    { icon: 'lose', text: 'The scan record and all findings will be permanently deleted' },
                    { icon: 'lose', text: 'All associated reports will be deleted' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ]}
                confirmLabel="Delete"
                cancelLabel="Cancel"
                onConfirm={onConfirmDelete}
                onAfterClose={onDeleted}
                onCancel={onCloseDeleteConfirm}
                onOpenChange={onCloseDeleteConfirm}
            />
            {showRescanChoiceModal && (
                <RescanChoiceModal
                    open={showRescanChoiceModal}
                    scanTarget={target}
                    scanOrgName={scanOrgName || 'Personal Workspace'}
                    activeOrgName={activeOrgName || 'Personal Workspace'}
                    loading={rescanning}
                    onClose={onCloseRescanChoiceModal || (() => {})}
                    onRescanInScanOrg={onRescanInScanOrg || (() => {})}
                    onRescanInActiveOrg={onRescanInActiveOrg || (() => {})}
                />
            )}
        </>
    );
}
