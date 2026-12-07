'use client';
// Path: src/app/dashboard/pqc/scans/[scanId]/page.tsx
// PQC Scan Detail: Cryptographic Inventory, Findings & AI Code-Fix suggestions, and Exports.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Sparkles, ShieldAlert, Cpu, FileDown, Eye, X } from 'lucide-react';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { pqcApi } from '@/features/pqc/api';
import {
  PQC_ACTIVE_SCAN_POLL_MS,
  PQC_QUERY_KEYS,
  useGeneratePqcCodeFix,
  usePqcFindings,
  usePqcOccurrences,
  usePqcProjectAssets,
  usePqcScan,
  usePqcScanReadiness,
  useTriagePqcFinding,
} from '@/features/pqc/hooks';
import {
  ClassificationBadge,
  PqcCodeFixDrawer,
  PqcExportButtons,
  PqcLockedPreview,
  SeverityBadge,
} from '@/features/pqc/components';
import type { PqcCodeFixResponse, PqcFinding, PqcFindingDetail, PqcFindingStatus } from '@/features/pqc/types';
import { extractApiError } from '@/lib/utils/api-error';
import { StatusBadge } from '@/components/ui/status/StatusBadge';

export default function PqcScanDetailPage() {
  const { isEntitled, isLoading } = useEntitlement('pqc');
  if (isLoading) {
    return (
      <div className="p-12 flex items-center justify-center">
        <div className="size-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
      </div>
    );
  }
  if (!isEntitled) return <PqcLockedPreview />;
  return <PqcScanDetailContent />;
}

function PqcScanDetailContent() {
  const params = useParams<{ scanId: string }>();
  const searchParams = useSearchParams();
  const scanId = params?.scanId ?? '';
  const queryProjectId = searchParams?.get('projectId') ?? '';

  const { data: scan, isLoading: scanLoading, error: scanError } = usePqcScan(scanId);
  const projectId = queryProjectId || scan?.project_id || '';

  const [tab, setTab] = useState<'findings' | 'inventory' | 'exports'>('findings');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionError, setActionError] = useState('');
  const [inspectedFinding, setInspectedFinding] = useState<PqcFinding | null>(null);
  const [inspectedDetail, setInspectedDetail] = useState<PqcFindingDetail | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState('');

  const handleInspectFinding = async (f: PqcFinding) => {
    setInspectedFinding(f);
    setInspectedDetail(null);
    setInspectError('');
    setInspectLoading(true);
    try {
      const detail = await pqcApi.getFinding(f.id);
      setInspectedDetail(detail);
    } catch (err) {
      setInspectError(extractApiError(err, 'Failed to load finding details.'));
    } finally {
      setInspectLoading(false);
    }
  };

  // Code-Fix Drawer state
  const [selectedFinding, setSelectedFinding] = useState<PqcFinding | null>(null);
  const [codeFix, setCodeFix] = useState<PqcCodeFixResponse | null>(null);
  const [codeFixError, setCodeFixError] = useState('');

  const { data: readiness } = usePqcScanReadiness(
    projectId,
    scanId,
    Boolean(projectId && scan?.status === 'completed'),
  );
  // While the scan is queued/running, keep polling results so they appear once it finishes.
  const scanActive = scan?.status === 'queued' || scan?.status === 'running';
  const resultsPoll = scanActive ? PQC_ACTIVE_SCAN_POLL_MS : false;

  const { data: findingsData, isLoading: findingsLoading } = usePqcFindings(
    projectId,
    {
      scan_id: scanId,
      ...(severityFilter ? { severity: severityFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    },
    Boolean(projectId),
    resultsPoll,
  );
  const { data: assetsData, isLoading: assetsLoading } = usePqcProjectAssets(
    projectId,
    Boolean(projectId),
    resultsPoll,
  );
  const { data: occData, isLoading: occLoading } = usePqcOccurrences(
    projectId,
    scanId,
    Boolean(projectId),
    resultsPoll,
  );

  // When the scan reaches a terminal state, refetch everything that was cached while it ran
  // (the global 60s staleTime would otherwise keep the empty first response on screen).
  const queryClient = useQueryClient();
  const previousStatus = useRef<string | undefined>(undefined);
  useEffect(() => {
    const status = scan?.status;
    const wasActive = previousStatus.current === 'queued' || previousStatus.current === 'running';
    const isTerminal = status === 'completed' || status === 'failed';
    if (projectId && isTerminal && (wasActive || previousStatus.current === undefined)) {
      void queryClient.invalidateQueries({ queryKey: ['pqc', 'findings', projectId] });
      void queryClient.invalidateQueries({ queryKey: ['pqc', 'occurrences', projectId] });
      void queryClient.invalidateQueries({ queryKey: PQC_QUERY_KEYS.assets(projectId) });
    }
    previousStatus.current = status;
  }, [scan?.status, projectId, queryClient]);

  const triageMutation = useTriagePqcFinding(projectId);
  const codeFixMutation = useGeneratePqcCodeFix(projectId);

  const findings = findingsData?.items ?? [];
  const occurrences = useMemo(() => occData?.items ?? [], [occData]);
  const findingsCount = findingsData?.total ?? findings.length;
  const occurrencesCount = occData?.total ?? occurrences.length;

  // Crypto assets are project-wide; scope them to this scan via its occurrences.
  const scanAssetIds = useMemo(() => new Set(occurrences.map((o) => o.asset_id)), [occurrences]);
  const assets = useMemo(
    () => (assetsData?.items ?? []).filter((a) => scanAssetIds.has(a.id)),
    [assetsData, scanAssetIds],
  );
  const assetsCount = scanAssetIds.size;

  const handleOpenCodeFix = async (finding: PqcFinding, targetPqc?: string) => {
    setSelectedFinding(finding);
    setCodeFix(null);
    setCodeFixError('');
    try {
      const res = await codeFixMutation.mutateAsync({
        findingId: finding.id,
        payload: targetPqc ? { target_pqc: targetPqc } : undefined,
      });
      setCodeFix(res);
    } catch (err) {
      setCodeFixError(extractApiError(err, 'Failed to generate AI code fix.'));
    }
  };

  const handleQuickTriage = async (findingId: string, status: PqcFindingStatus) => {
    setActionError('');
    try {
      await triageMutation.mutateAsync({
        findingId,
        payload: { status, reason: `Updated status to ${status} from PQC scan view` },
      });
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to update finding triage status.'));
    }
  };

  const readinessScore = readiness?.readiness_score ?? readiness?.score;

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Header */}
      <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-5 py-4 shadow-2xs flex flex-col gap-3">
        {projectId && (
          <Link
            href={`/dashboard/pqc/projects/${projectId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] no-underline w-fit"
          >
            <ArrowLeft size={13} />
            <span>Back to Project</span>
          </Link>
        )}

        {scanLoading ? (
          <SkeletonContainer label="Loading scan details" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton width={36} height={36} radius={8} />
              <div className="space-y-2">
                <Skeleton width={200} height={18} />
                <Skeleton width={240} height={12} />
              </div>
            </div>
            <Skeleton width={96} height={28} radius={999} />
          </SkeletonContainer>
        ) : scanError ? (
          <div className="text-xs text-rose-400">{extractApiError(scanError, 'Failed to load scan.')}</div>
        ) : scan ? (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <StatusBadge status={scan.status} />
                <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  {scan.source}
                </h1>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] mt-1 m-0">
                Scan ID: {scan.id} • Stage: {scan.stage} • Engine: {scan.engine_version}
              </p>
            </div>

            {readinessScore !== undefined && (
              <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">PQC Readiness</div>
                  <div className="text-xl font-black font-mono text-indigo-400">{readinessScore}%</div>
                </div>
                {readiness?.grade && (
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 font-mono text-xs font-bold border border-indigo-500/30">
                    Grade {readiness.grade}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {actionError && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {actionError}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
        <button
          type="button"
          onClick={() => setTab('findings')}
          className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'findings'
              ? 'bg-indigo-600 text-white'
              : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}
        >
          <ShieldAlert size={13} />
          <span>Findings & AI Code-Fix ({findingsCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('inventory')}
          className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'inventory'
              ? 'bg-indigo-600 text-white'
              : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}
        >
          <Cpu size={13} />
          <span>Cryptographic Inventory ({occurrencesCount} occurrences / {assetsCount} assets)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('exports')}
          className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'exports'
              ? 'bg-indigo-600 text-white'
              : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}
        >
          <FileDown size={13} />
          <span>CBOM & Reports</span>
        </button>
      </div>

      {tab === 'findings' && (
        <div className="flex flex-col gap-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_review">In Review</option>
              <option value="accepted_risk">Accepted Risk</option>
              <option value="false_positive">False Positive</option>
              <option value="fixed">Fixed</option>
            </select>
          </div>

          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
            {findingsLoading ? (
              <SkeletonContainer label="Loading findings" className="divide-y divide-[var(--border-subtle)]">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <Skeleton width={64} height={20} radius={999} />
                        <Skeleton width={220} height={14} />
                      </div>
                      <Skeleton width="70%" height={11} />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton width={96} height={30} radius={8} />
                      <Skeleton width={80} height={30} radius={8} />
                    </div>
                  </div>
                ))}
              </SkeletonContainer>
            ) : findings.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                No findings matched for this scan.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {findings.map((f) => (
                  <div key={f.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <SeverityBadge severity={f.severity} />
                        <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                          {f.rule_id}
                        </span>
                        {f.assessment && (
                          <>
                            <ClassificationBadge classification={f.assessment.classification} />
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">
                              Risk: {f.assessment.quantum_risk_score}/100
                              {f.assessment.migration_deadline_year
                                ? ` • Deadline: ${f.assessment.migration_deadline_year}`
                                : ''}
                            </span>
                          </>
                        )}
                      </div>
                      {typeof f.details?.message === 'string' && (
                        <p className="text-xs text-[var(--text-secondary)] m-0">{f.details.message}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={f.status}
                        onChange={(e) => handleQuickTriage(f.id, e.target.value as PqcFindingStatus)}
                        disabled={triageMutation.isPending}
                        className="h-8 px-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In Review</option>
                        <option value="accepted_risk">Accepted Risk</option>
                        <option value="false_positive">False Positive</option>
                        <option value="fixed">Fixed</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleInspectFinding(f)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        <Eye size={12} />
                        <span>Inspect</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenCodeFix(f)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Sparkles size={12} />
                        <span>AI Code-Fix</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)]">
              Scan Occurrences ({occurrencesCount})
            </div>
            {occLoading ? (
              <SkeletonContainer label="Loading occurrences" className="divide-y divide-[var(--border-subtle)]">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton width={68} height={18} radius={4} />
                      <Skeleton width={120} height={11} />
                    </div>
                    <Skeleton width="90%" height={28} radius={6} />
                  </div>
                ))}
              </SkeletonContainer>
            ) : occurrences.length === 0 ? (
              <div className="p-6 text-xs text-[var(--text-muted)]">No occurrences recorded for this scan.</div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] max-h-[520px] overflow-y-auto">
                {occurrences.map((occ) => (
                  <div key={occ.id} className="p-3.5 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                        {occ.location_type}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        {String(occ.location?.source ?? occ.location?.file ?? occ.asset_id.slice(0, 8))}
                      </span>
                    </div>
                    {typeof occ.evidence?.snippet === 'string' && occ.evidence.snippet && (
                      <pre className="mt-1 p-2 rounded bg-slate-950 text-[11px] font-mono text-slate-300 overflow-x-auto m-0">
                        {occ.evidence.snippet}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)]">
              Scan Crypto Assets ({assetsCount})
            </div>
            {assetsLoading ? (
              <SkeletonContainer label="Loading crypto assets" className="divide-y divide-[var(--border-subtle)]">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton width={110} height={14} />
                      <Skeleton width={64} height={18} radius={4} />
                    </div>
                    <Skeleton width="65%" height={11} />
                  </div>
                ))}
              </SkeletonContainer>
            ) : assets.length === 0 ? (
              <div className="p-6 text-xs text-[var(--text-muted)]">No crypto assets discovered yet.</div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] max-h-[520px] overflow-y-auto">
                {assets.map((asset) => (
                  <div key={asset.id} className="p-3.5 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                        {String(asset.facts?.algorithm ?? asset.asset_type)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] text-[var(--text-muted)]">
                        {asset.asset_type}
                      </span>
                    </div>
                    {asset.stable_key && (
                      <span className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                        {asset.stable_key}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'exports' && projectId && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 flex flex-col gap-4">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Export Compliance Artifacts & Reports
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
              Download immutable CycloneDX 1.6 CBOMs, SARIF static analysis results, executive DOCX/PDF reports, or CSV/XLSX crypto registers.
            </p>
          </div>
          <PqcExportButtons
            projectId={projectId}
            scanId={scanId}
            onError={(msg) => setActionError(msg)}
          />
        </div>
      )}

      <PqcCodeFixDrawer
        finding={selectedFinding}
        codeFix={codeFix}
        loading={codeFixMutation.isPending}
        error={codeFixError}
        onClose={() => {
          setSelectedFinding(null);
          setCodeFix(null);
          setCodeFixError('');
        }}
        onRegenerate={(targetPqc) => {
          if (selectedFinding) handleOpenCodeFix(selectedFinding, targetPqc);
        }}
      />

      {inspectedFinding && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <SeverityBadge severity={inspectedFinding.severity} />
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                    {inspectedFinding.rule_id}
                  </span>
                  {inspectedFinding.assessment && (
                    <ClassificationBadge classification={inspectedFinding.assessment.classification} />
                  )}
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Finding ID: {inspectedFinding.id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectedFinding(null);
                  setInspectedDetail(null);
                  setInspectError('');
                }}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {inspectLoading ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                Loading finding details...
              </div>
            ) : inspectError ? (
              <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                {inspectError}
              </div>
            ) : (() => {
              const occ = inspectedDetail?.occurrence;
              const loc = (occ?.location ?? {}) as Record<string, unknown>;
              const ev = (occ?.evidence ?? {}) as Record<string, unknown>;
              const classifier = (ev.classifier ?? {}) as Record<string, unknown>;
              const risk = (ev.risk ?? {}) as Record<string, unknown>;
              const meta = (ev.metadata ?? {}) as Record<string, unknown>;
              const snippet = typeof ev.snippet === 'string' ? ev.snippet : null;
              const source = typeof loc.source === 'string' ? loc.source : null;
              const lineStart = typeof loc.line_start === 'number' ? loc.line_start : null;
              const lineEnd = typeof loc.line_end === 'number' ? loc.line_end : null;
              const rec = typeof classifier.recommendation === 'string' ? classifier.recommendation : null;
              const confidence =
                typeof classifier.confidence === 'number'
                  ? `${(classifier.confidence * 100).toFixed(2)}%`
                  : null;

              return (
                <div className="flex flex-col gap-3 text-xs">
                  {source && (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Location ({occ?.location_type ?? 'asset'})
                        </span>
                        <span className="font-mono text-xs text-[var(--text-primary)] break-all">
                          {source}
                          {lineStart !== null ? `:${lineStart}${lineEnd && lineEnd !== lineStart ? `-${lineEnd}` : ''}` : ''}
                        </span>
                      </div>
                      {inspectedDetail?.assessment && (
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[11px] text-[var(--text-secondary)]">
                          {inspectedDetail.assessment.policy_pack_id}
                        </span>
                      )}
                    </div>
                  )}

                  {snippet && (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden">
                      <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Evidence Snippet
                      </div>
                      <pre className="m-0 p-3 text-[11px] font-mono text-[var(--text-primary)] whitespace-pre-wrap break-all overflow-x-auto">
                        {snippet}
                      </pre>
                    </div>
                  )}

                  {rec && (
                    <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 p-3 flex flex-col gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                        Migration Recommendation
                      </span>
                      <p className="m-0 text-xs text-[var(--text-primary)] leading-relaxed">{rec}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Algorithm</div>
                      <div className="font-mono font-semibold text-[var(--text-primary)] truncate">
                        {String(classifier.algorithm ?? '—')}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Risk / Deadline</div>
                      <div className="font-mono font-semibold text-[var(--text-primary)]">
                        {String(risk.score ?? inspectedDetail?.assessment?.quantum_risk_score ?? '—')}/100
                        {(risk.deadline_year ?? inspectedDetail?.assessment?.migration_deadline_year)
                          ? ` • ${String(risk.deadline_year ?? inspectedDetail?.assessment?.migration_deadline_year)}`
                          : ''}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">AI Confidence</div>
                      <div className="font-mono font-semibold text-[var(--text-primary)]">
                        {confidence ?? '—'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Classifier</div>
                      <div className="font-mono text-[var(--text-secondary)] truncate">
                        {String(classifier.model_id ?? classifier.model ?? '—')}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Key / Asset Type</div>
                      <div className="font-mono text-[var(--text-secondary)] truncate">
                        {String(meta.key_type ?? meta.algorithm ?? occ?.location_type ?? '—')}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Status</div>
                      <div className="font-mono text-[var(--text-secondary)] uppercase">
                        {inspectedFinding.status}
                      </div>
                    </div>
                  </div>

                  {typeof meta.fingerprint_sha256 === 'string' && (
                    <div className="text-[11px] font-mono text-[var(--text-muted)] break-all px-1">
                      SHA-256: {meta.fingerprint_sha256}
                    </div>
                  )}

                  <details className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                    <summary className="text-[11px] font-semibold text-[var(--text-muted)] cursor-pointer">
                      Raw JSON
                    </summary>
                    <pre className="mt-2 mb-0 text-[10px] font-mono text-[var(--text-secondary)] whitespace-pre-wrap break-all">
                      {JSON.stringify(inspectedDetail ?? inspectedFinding, null, 2)}
                    </pre>
                  </details>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  const f = inspectedFinding;
                  setInspectedFinding(null);
                  handleOpenCodeFix(f);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
              >
                <Sparkles size={12} />
                <span>AI Code-Fix</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
