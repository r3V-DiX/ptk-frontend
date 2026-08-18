'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  EngagementsService,
  ManualFindingsService,
  type Engagement,
  type EngagementSummary,
} from '@/features/engagements/services/engagements.service';
import { ClientsService, type Client } from '@/features/client/services/clients.service';
import { useToast } from '@/contexts/toast-context';
import type { ManualFinding } from '../types';

export function useEngagementData(id: string) {
  const router = useRouter();
  const { error: toastError } = useToast();

  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [summary, setSummary] = useState<EngagementSummary | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [findings, setFindings] = useState<ManualFinding[]>([]);
  const [findingsError, setFindingsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [linkedScans, setLinkedScans] = useState<any[]>([]);
  const [loadingLinkedScans, setLoadingLinkedScans] = useState(false);
  const [linkedScansError, setLinkedScansError] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [confirmUnlink, setConfirmUnlink] = useState<string | null>(null);
  const [unlinking, setUnlinking] = useState(false);

  const loadFindings = useCallback(async () => {
    setFindingsError(false);
    try {
      const res = await ManualFindingsService.listAll(id);
      const raw = (res as any).data;
      const items = Array.isArray(raw) ? raw : (raw?.items ?? []);
      setFindings(items);
    } catch {
      setFindingsError(true);
    }
  }, [id]);

  const loadLinkedScans = useCallback(async () => {
    setLoadingLinkedScans(true);
    setLinkedScansError(false);
    try {
      const res = await EngagementsService.listLinkedScans(id);
      const raw = (res as any).data;
      setLinkedScans(Array.isArray(raw) ? raw : (raw?.items ?? []));
    } catch {
      setLinkedScansError(true);
    } finally {
      setLoadingLinkedScans(false);
    }
  }, [id]);

  const fetchEngagement = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const [eng, sum] = await Promise.all([
        EngagementsService.get(id),
        EngagementsService.getSummary(id),
      ]);
      const engData: Engagement = (eng as any).data;
      const sumData: EngagementSummary = (sum as any).data;
      setEngagement(engData);
      setSummary(sumData);
      if (engData?.client_id) {
        try {
          const c = await ClientsService.get(engData.client_id);
          setClient((c as any).data);
        } catch {}
      }
      await Promise.all([loadFindings(), loadLinkedScans()]);
    } catch {
      setPageError('Could not load engagement.');
    } finally {
      setLoading(false);
    }
  }, [id, loadFindings, loadLinkedScans]);

  useEffect(() => {
    fetchEngagement();
  }, [fetchEngagement]);

  const updateStatus = useCallback(async (status: string) => {
    const previous = engagement?.status;
    setEngagement(p => p ? { ...p, status: status as any } : p);
    try {
      await EngagementsService.update(id, { status });
    } catch (e: any) {
      setEngagement(p => p ? { ...p, status: previous as any } : p);
      toastError(e?.error?.detail ?? e?.message ?? "Couldn't update engagement status.");
    }
  }, [id, engagement, toastError]);

  const handleDelete = useCallback(async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await EngagementsService.delete(id);
      setConfirmDelete(false);
      router.replace('/dashboard/engagements');
    } catch (e: any) {
      setDeleteError(e?.error?.detail ?? e?.message ?? 'Delete failed. Please try again.');
    } finally {
      setDeleting(false);
    }
  }, [id, router]);

  const handleUnlink = useCallback(async (scanId: string) => {
    setUnlinking(true);
    try {
      await EngagementsService.unlinkScan(id, scanId);
      setConfirmUnlink(null);
      await loadLinkedScans();
    } catch (e: any) {
      toastError(e?.error?.detail ?? e?.message ?? "Couldn't unlink this scan from the engagement.");
    } finally {
      setUnlinking(false);
    }
  }, [id, loadLinkedScans, toastError]);

  const findingsBySev = useMemo(() => {
    return (["critical", "high", "medium", "low", "info"] as const).reduce<Record<string, ManualFinding[]>>(
      (acc, sev) => {
        acc[sev] = findings.filter(f => f.severity === sev);
        return acc;
      },
      {}
    );
  }, [findings]);

  return {
    engagement,
    summary,
    client,
    findings,
    findingsError,
    loading,
    pageError,
    linkedScans,
    loadingLinkedScans,
    linkedScansError,
    confirmDelete,
    setConfirmDelete,
    deleting,
    deleteError,
    setDeleteError,
    confirmUnlink,
    setConfirmUnlink,
    unlinking,
    loadFindings,
    loadLinkedScans,
    updateStatus,
    handleDelete,
    handleUnlink,
    findingsBySev,
  };
}
