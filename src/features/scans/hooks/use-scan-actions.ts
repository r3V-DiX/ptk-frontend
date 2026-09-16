'use client';
// src/features/scans/hooks/use-scan-actions.ts
// Scan action handlers: cancel, delete, rescan, finding status + exclusion.

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { findingsAPI } from '@/features/findings/services/findings.service';
import type { Finding } from '@/features/findings/services/findings.service';
import { extractApiError } from '@/lib/utils/api-error';

export function useScanActions(
    scanId: string,
    scan: { target: string; tools_used?: string[]; tools?: string[]; preset?: string | null } | null,
    setFindings: React.Dispatch<React.SetStateAction<Finding[]>>,
    fetchScan: () => Promise<void>,
) {
    const router = useRouter();

    const [cancelling,  setCancelling]  = useState(false);
    const [rescanning,  setRescanning]  = useState(false);
    const [rescanError, setRescanError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showNmapModal,     setShowNmapModal]     = useState(false);
    const [selectedFinding,   setSelectedFinding]   = useState<Finding | null>(null);

    const handleCancel = async () => {
        setCancelling(true);
        try {
            await ptkClient.post(`/api/v2/scans/${scanId}/cancel`);
            fetchScan();
        } catch (err: unknown) {
            setActionError(extractApiError(err, 'Failed to cancel scan.'));
        } finally { setCancelling(false); }
    };

    const handleForceCancel = async () => {
        setCancelling(true);
        try {
            await ptkClient.post(`/api/v2/scans/${scanId}/force-cancel`);
            fetchScan();
        } catch (err: unknown) {
            setActionError(extractApiError(err, 'Failed to force stop scan.'));
        } finally { setCancelling(false); }
    };

    const handleDelete = async () => {
        try {
            await ptkClient.delete(`/api/v2/scans/${scanId}`);
            router.push('/dashboard/scans');
        } catch (err: unknown) {
            setActionError(extractApiError(err, 'Failed to delete scan.'));
        }
    };

    const handleRescan = async () => {
        if (rescanning || !scan) return;
        setRescanning(true);
        setRescanError(null);
        try {
            const res = await ptkClient.post('/api/v2/scans', {
                target: scan.target,
                tools:  scan.tools_used ?? scan.tools ?? [],
                preset: scan.preset,
            });
            const data = res.data?.data ?? res.data;
            const newScanId = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
            router.push(`/dashboard/scans/${newScanId}`);
        } catch (err: unknown) {
            setRescanError(extractApiError(err, 'Failed to start rescan'));
            setTimeout(() => setRescanError(null), 8000);
        } finally { setRescanning(false); }
    };

    const handleStatusChange = async (id: string, status: Finding['status']) => {
        try {
            const updated = await findingsAPI.update(id, { status });
            setFindings(prev => prev.map(f => f.id === updated.id ? updated : f));
            if (selectedFinding?.id === id) setSelectedFinding(prev => prev ? { ...prev, status } : null);
            return { success: true };
        } catch (err: unknown) {
            const msg = extractApiError(err, 'Failed to update finding status');
            return { success: false, error: msg };
        }
    };

    const handleToggleExclusion = useCallback((findingId: string, excluded: boolean) => {
        setFindings(prev => prev.map(f => f.id === findingId ? { ...f, excluded } : f));
    }, [setFindings]);

    return {
        cancelling, rescanning, rescanError, actionError,
        showCancelConfirm, setShowCancelConfirm,
        showDeleteConfirm, setShowDeleteConfirm,
        showNmapModal, setShowNmapModal,
        selectedFinding, setSelectedFinding,
        handleCancel, handleForceCancel, handleDelete, handleRescan,
        handleStatusChange, handleToggleExclusion,
        dismissActionError: () => setActionError(null),
        dismissRescanError: () => setRescanError(null),
    };
}
