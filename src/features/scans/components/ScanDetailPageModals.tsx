'use client';
// src/features/scans/components/ScanDetailPageModals.tsx

import React from 'react';
import { useRouter } from 'next/navigation';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import NmapBulkModal from '@/features/scans/components/NmapBulkModal';
import RescanChoiceModal from '@/features/scans/components/RescanChoiceModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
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
            <ConfirmDialog
                open={showCancelConfirm}
                title="Cancel scan"
                message={`Stop the scan running on ${target}?`}
                detail="Findings collected so far will be preserved."
                confirmLabel="Cancel Scan"
                variant="warning"
                onConfirm={onConfirmCancel}
                onCancel={onCloseCancelConfirm}
            />
            <ConfirmDialog
                open={showDeleteConfirm}
                title="Delete scan"
                message="This will permanently delete the scan and all its findings."
                detail="This cannot be undone."
                confirmLabel="Delete"
                variant="danger"
                onConfirm={onConfirmDelete}
                onCancel={onCloseDeleteConfirm}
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
