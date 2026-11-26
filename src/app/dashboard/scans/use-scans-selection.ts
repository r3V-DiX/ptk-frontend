'use client';
// src/app/dashboard/scans/use-scans-selection.ts
// Bulk Selection Mode Hook for Pentoolkit V2 Scans

import { useState, useCallback, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import type { UnifiedScan } from '@/features/scans/components/scans-shared';

interface UseScansSelectionProps {
  filtered: UnifiedScan[];
  unified: UnifiedScan[];
  fetchInitial: () => Promise<void>;
}

export function useScansSelection({ filtered, unified, fetchInitial }: UseScansSelectionProps) {
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { success, error: toastError } = useToast();

  // Escape key cancels selection mode when confirmation modal is not open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSelectionMode && !showConfirmModal) {
        cancelSelection();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSelectionMode, showConfirmModal]);

  const toggleSelectionMode = useCallback(() => {
    setIsSelectionMode((prev) => {
      if (prev) {
        // Exiting selection mode clears selection
        setSelectedKeys(new Set());
        setShowConfirmModal(false);
        setDeleteError(null);
        return false;
      }
      return true;
    });
  }, []);

  const cancelSelection = useCallback(() => {
    setSelectedKeys(new Set());
    setIsSelectionMode(false);
    setShowConfirmModal(false);
    setDeleteError(null);
  }, []);

  const toggleSelect = useCallback((key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const visibleKeys = filtered.map((item) => item.key);
  const allSelected = visibleKeys.length > 0 && visibleKeys.every((k) => selectedKeys.has(k));
  const someSelected = visibleKeys.some((k) => selectedKeys.has(k));

  const toggleSelectAll = useCallback(() => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        // Deselect all visible
        for (const k of visibleKeys) {
          next.delete(k);
        }
      } else {
        // Select all visible
        for (const k of visibleKeys) {
          next.add(k);
        }
      }
      return next;
    });
  }, [allSelected, visibleKeys]);

  const promptDeleteSelected = useCallback(() => {
    if (selectedKeys.size === 0) return;
    setDeleteError(null);
    setShowConfirmModal(true);
  }, [selectedKeys.size]);

  const confirmDeleteSelected = useCallback(async () => {
    if (selectedKeys.size === 0) return;

    setDeleteError(null);
    setIsDeleting(true);

    try {
      // Find all selected items across unified list to ensure only selected records are deleted
      const itemsToDelete = unified.filter((x) => selectedKeys.has(x.key));

      // Execute deletions using existing deletion functionality
      const results = await Promise.allSettled(
        itemsToDelete.map(async (item) => {
          if (item.bulk) {
            return bulkScansAPI.delete(item.bulk.id);
          } else if (item.single) {
            return ptkClient.delete(`/api/v2/scans/${item.single.id}`);
          }
        })
      );

      const failures = results.filter((r) => r.status === 'rejected');
      const successes = results.filter((r) => r.status === 'fulfilled');

      if (failures.length === 0) {
        // Full success
        success(
          'Scans deleted',
          `Successfully deleted ${successes.length} scan record${successes.length === 1 ? '' : 's'}.`
        );
        setShowConfirmModal(false);
        setSelectedKeys(new Set());
        setIsSelectionMode(false);
        await fetchInitial();
      } else if (successes.length > 0) {
        // Partial success
        const failedKeys = new Set(
          itemsToDelete
            .filter((_, idx) => results[idx].status === 'rejected')
            .map((item) => item.key)
        );
        setSelectedKeys(failedKeys);
        const firstErr = (failures[0] as PromiseRejectedResult).reason;
        const errMsg = extractApiError(firstErr, 'Some scans could not be deleted.');
        setDeleteError(`Deleted ${successes.length} scans, but ${failures.length} failed: ${errMsg}`);
        toastError(
          'Partial deletion',
          `Deleted ${successes.length} scan${successes.length === 1 ? '' : 's'}, but failed to delete ${failures.length}.`
        );
        await fetchInitial();
      } else {
        // Complete failure
        const firstErr = (failures[0] as PromiseRejectedResult).reason;
        const errMsg = extractApiError(firstErr, 'Failed to delete selected scans.');
        setDeleteError(errMsg);
        toastError('Delete failed', errMsg);
      }
    } catch (err: unknown) {
      const errMsg = extractApiError(err, 'Failed to delete selected scans.');
      setDeleteError(errMsg);
      logger.error('[BulkSelection] Unexpected error deleting selected scans', { err });
    } finally {
      setIsDeleting(false);
    }
  }, [selectedKeys, unified, fetchInitial, success, toastError]);

  return {
    isSelectionMode,
    selectedKeys,
    selectedCount: selectedKeys.size,
    allSelected,
    someSelected,
    showConfirmModal,
    isDeleting,
    deleteError,
    toggleSelectionMode,
    cancelSelection,
    toggleSelect,
    toggleSelectAll,
    promptDeleteSelected,
    confirmDeleteSelected,
    setShowConfirmModal,
  };
}
