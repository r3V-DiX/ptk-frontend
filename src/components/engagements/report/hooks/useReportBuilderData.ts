'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { EngagementsService, type Engagement } from '@/features/engagements/services/engagements.service';
import { useToast } from '@/contexts/toast-context';

export type FormatState = "idle" | "loading" | "done" | "error";

export function useReportBuilderData(id: string) {
  const { error: toastError, success: toastSuccess } = useToast();

  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [autoFindings, setAutoFindings] = useState<any[]>([]);
  const [manualFindings, setManualFindings] = useState<any[]>([]);
  const [includedAuto, setIncludedAuto] = useState<Set<string>>(new Set());
  const [includedManual, setIncludedManual] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [execSummary, setExecSummary] = useState('');
  const [draftingExec, setDraftingExec] = useState(false);
  const [savingExec, setSavingExec] = useState(false);
  const [execSaved, setExecSaved] = useState(false);

  const [fmtState, setFmtState] = useState<Record<string, FormatState>>({
    pdf: "idle", docx: "idle", html: "idle", json: "idle",
  });
  const [fmtError, setFmtError] = useState<Record<string, string>>({});

  const [previewMode, setPreviewMode] = useState<"preview" | "edit">("preview");
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [engRes, findingsRes] = await Promise.all([
          EngagementsService.get(id),
          EngagementsService.getFindingsForReport(id),
        ]);
        const eng = (engRes as any).data;
        const findData = (findingsRes as any).data ?? {};
        const auto = Array.isArray(findData.automated) ? findData.automated : [];
        const manual = Array.isArray(findData.manual) ? findData.manual : [];
        setEngagement(eng);
        setAutoFindings(auto);
        setManualFindings(manual);
        setIncludedAuto(new Set(auto.map((f: any) => f.id)));
        setIncludedManual(new Set(manual.map((f: any) => f.id)));
        setExecSummary(eng.executive_summary || '');
      } catch {
        setPageError('Could not load engagement.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const loadPreview = useCallback(async () => {
    setLoadingPreview(true);
    try {
      const res = await EngagementsService.getReportData(id);
      const data = (res as any).data;
      if (data?.preview_html) {
        setPreviewHtml(data.preview_html);
      } else {
        setPreviewHtml('');
      }
    } catch {
      setPreviewHtml('');
    } finally {
      setLoadingPreview(false);
    }
  }, [id]);

  useEffect(() => {
    if (!loading) loadPreview();
  }, [loading, loadPreview]);

  const draftExecSummary = useCallback(async () => {
    setDraftingExec(true);
    try {
      const res = await EngagementsService.draftSummary(id);
      const draft = (res as any).data?.draft ?? (res as any).data ?? '';
      setExecSummary(draft);
    } catch (e: any) {
      toastError('Draft failed', e?.response?.data?.detail ?? e?.message ?? 'Could not generate summary.');
    } finally {
      setDraftingExec(false);
    }
  }, [id, toastError]);

  const saveExecSummary = useCallback(async () => {
    setSavingExec(true);
    try {
      await EngagementsService.saveExecSummary(id, execSummary);
      setExecSaved(true);
      toastSuccess('Saved', 'Executive summary updated.');
      setTimeout(() => setExecSaved(false), 3000);
    } catch (e: any) {
      toastError('Save failed', e?.response?.data?.detail ?? e?.message ?? 'Could not save summary.');
    } finally {
      setSavingExec(false);
    }
  }, [id, execSummary, toastError, toastSuccess]);

  const generateFormat = useCallback(async (fmt: string) => {
    setFmtState(p => ({ ...p, [fmt]: "loading" }));
    setFmtError(p => ({ ...p, [fmt]: '' }));
    try {
      await EngagementsService.generateReport(
        id, fmt,
        Array.from(includedAuto),
        Array.from(includedManual),
      );
      setFmtState(p => ({ ...p, [fmt]: "done" }));
    } catch (e: any) {
      setFmtState(p => ({ ...p, [fmt]: "error" }));
      setFmtError(p => ({ ...p, [fmt]: e?.error?.detail ?? e?.message ?? 'Generation failed.' }));
    }
  }, [id, includedAuto, includedManual]);

  const downloadFormat = useCallback(async (fmt: string) => {
    try {
      const res = await EngagementsService.downloadReport(id, fmt);
      const url = (res as any).data?.url ?? null;
      if (url) {
        window.open(url, '_blank');
      } else {
        toastError('Download failed', 'Report file not found. Please generate the report first.');
      }
    } catch (e: any) {
      toastError('Download failed', e?.response?.data?.detail ?? e?.message ?? 'Could not download report.');
    }
  }, [id, toastError]);

  const toggleAuto = useCallback((fid: string) => {
    setIncludedAuto(prev => {
      const next = new Set(prev);
      next.has(fid) ? next.delete(fid) : next.add(fid);
      return next;
    });
  }, []);

  const toggleManual = useCallback((fid: string) => {
    setIncludedManual(prev => {
      const next = new Set(prev);
      next.has(fid) ? next.delete(fid) : next.add(fid);
      return next;
    });
  }, []);

  const sevOrder = useMemo(() => ["critical", "high", "medium", "low", "info"], []);
  const allFindings = useMemo(() => [...autoFindings, ...manualFindings], [autoFindings, manualFindings]);

  const sortedAutoFindings = useMemo(() => {
    return [...autoFindings].sort(
      (a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity)
    );
  }, [autoFindings, sevOrder]);

  const sortedManualFindings = useMemo(() => {
    return [...manualFindings].sort(
      (a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity)
    );
  }, [manualFindings, sevOrder]);

  const counts = useMemo(() => {
    return sevOrder.reduce<Record<string, number>>((acc, s) => {
      acc[s] = allFindings.filter(f => f.severity === s).length;
      return acc;
    }, {});
  }, [allFindings, sevOrder]);

  const includedCount = useMemo(() => {
    return allFindings.filter(f => includedAuto.has(f.id) || includedManual.has(f.id)).length;
  }, [allFindings, includedAuto, includedManual]);

  const allSorted = useMemo(() => [...sortedAutoFindings, ...sortedManualFindings], [sortedAutoFindings, sortedManualFindings]);
  const allIncluded = useMemo(() => new Set([...includedAuto, ...includedManual]), [includedAuto, includedManual]);

  return {
    engagement,
    autoFindings,
    manualFindings,
    includedAuto,
    setIncludedAuto,
    includedManual,
    setIncludedManual,
    loading,
    pageError,
    execSummary,
    setExecSummary,
    draftingExec,
    savingExec,
    execSaved,
    fmtState,
    fmtError,
    previewMode,
    setPreviewMode,
    previewHtml,
    loadingPreview,
    loadPreview,
    draftExecSummary,
    saveExecSummary,
    generateFormat,
    downloadFormat,
    toggleAuto,
    toggleManual,
    sevOrder,
    allFindings,
    sortedAutoFindings,
    sortedManualFindings,
    counts,
    includedCount,
    allSorted,
    allIncluded,
  };
}
