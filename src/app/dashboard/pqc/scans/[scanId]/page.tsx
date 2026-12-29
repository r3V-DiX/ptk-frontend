'use client';
// Path: src/app/dashboard/pqc/scans/[scanId]/page.tsx
// PQC Scan Detail: Cryptographic Inventory, Findings & AI Code-Fix suggestions, and Exports.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Cpu,
  Eye,
  FileDown,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { pqcApi } from '@/features/pqc/api';
import {
  PQC_ACTIVE_SCAN_POLL_MS,
  PQC_QUERY_KEYS,
  getDefaultTargetPqc,
  pqcKeys,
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
import type {
  PqcCodeFixResponse,
  PqcCryptoAsset,
  PqcFinding,
  PqcFindingDetail,
  PqcFindingStatus,
  PqcOccurrence,
} from '@/features/pqc/types';
import { extractApiError } from '@/lib/utils/api-error';
import { StatusBadge } from '@/components/ui/status/StatusBadge';

const STAGE_LABELS: Record<string, string> = {
  queued: 'Queued',
  pending: 'Pending',
  running: 'Running',
  scanning: 'Scanning',
  asset_discovery: 'Asset Discovery',
  inventorying: 'Inventorying',
  assessing: 'Assessing Risk',
  policy_evaluation: 'Policy Evaluation',
  generating_cbom: 'Generating CBOM',
  completed: 'Completed',
  done: 'Completed',
  failed: 'Failed',
};

function formatStageLabel(stage?: string | null): string {
  if (!stage) return 'Unknown';
  const normalized = stage.toLowerCase();
  if (STAGE_LABELS[normalized]) return STAGE_LABELS[normalized];
  return stage
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatLocationLabel(loc?: Record<string, unknown> | null): string | null {
  if (!loc) return null;
  if (typeof loc.host === 'string' && loc.host) {
    const port = loc.port != null ? `:${String(loc.port)}` : '';
    const tls = typeof loc.tls_version === 'string' && loc.tls_version ? ` (${loc.tls_version})` : '';
    return `${loc.host}${port}${tls}`;
  }
  const filePath =
    typeof loc.source === 'string' && loc.source
      ? loc.source
      : typeof loc.file === 'string' && loc.file
        ? loc.file
        : typeof loc.path === 'string' && loc.path
          ? loc.path
          : null;
  if (!filePath) return null;
  const lineStart = typeof loc.line_start === 'number' ? loc.line_start : null;
  const lineEnd = typeof loc.line_end === 'number' ? loc.line_end : null;
  if (lineStart !== null) {
    return `${filePath}:${lineStart}${lineEnd && lineEnd !== lineStart ? `-${lineEnd}` : ''}`;
  }
  return filePath;
}

const TYPE_LABELS: Record<string, string> = {
  endpoint_tls: 'TLS Endpoint',
  tls_endpoint: 'TLS Endpoint',
  endpoint: 'TLS Endpoint',
  certificate: 'Certificate',
  repository: 'Source Code',
  source_code: 'Source Code',
  zip: 'Code Archive',
  keystore: 'Keystore',
  asset: 'Crypto Asset',
};

function formatTypeLabel(value?: string | null): string {
  if (!value) return 'Unknown';
  const normalized = value.toLowerCase();
  if (TYPE_LABELS[normalized]) return TYPE_LABELS[normalized];
  return value.replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const POLICY_PACK_LABELS: Record<string, string> = {
  nist_ir_8547: 'NIST IR 8547',
  cnsa_2_0: 'NSA CNSA 2.0',
  india_dst_2026: 'India DST 2026',
};

function formatPolicyPackLabel(packId?: string | null): string {
  if (!packId) return '—';
  const normalized = packId.toLowerCase();
  if (POLICY_PACK_LABELS[normalized]) return POLICY_PACK_LABELS[normalized];
  return packId.replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const RULE_TITLE_MAP: Record<string, string> = {
  'pqc.policy.ecdh': 'Weak Key Exchange (ECDH)',
  'pqc.policy.ecdsa': 'Weak Digital Signature (ECDSA)',
  'pqc.policy.rsa': 'Weak RSA Encryption/Signing',
  'pqc.policy.dsa': 'Weak Digital Signature (DSA)',
  'pqc.policy.dh': 'Weak Key Exchange (Diffie-Hellman)',
  'pqc.policy.aes_128': 'Symmetric Encryption (AES-128)',
  'pqc.policy.aes-128': 'Symmetric Encryption (AES-128)',
  'pqc.policy.aes128': 'Symmetric Encryption (AES-128)',
  'pqc.policy.aes_256': 'Symmetric Encryption (AES-256)',
  'pqc.policy.aes-256': 'Symmetric Encryption (AES-256)',
  'pqc.policy.aes256': 'Symmetric Encryption (AES-256)',
  'pqc.policy.unknown': 'Unclassified Algorithm / Cipher',
};

const ALGO_TITLE_MAP: Record<string, string> = {
  ecdh: 'Weak Key Exchange (ECDH)',
  ecdsa: 'Weak Digital Signature (ECDSA)',
  rsa: 'Weak RSA Encryption/Signing',
  dsa: 'Weak Digital Signature (DSA)',
  dh: 'Weak Key Exchange (Diffie-Hellman)',
  aes_128: 'Symmetric Encryption (AES-128)',
  'aes-128': 'Symmetric Encryption (AES-128)',
  aes128: 'Symmetric Encryption (AES-128)',
  aes_256: 'Symmetric Encryption (AES-256)',
  'aes-256': 'Symmetric Encryption (AES-256)',
  aes256: 'Symmetric Encryption (AES-256)',
  unknown: 'Unclassified Algorithm / Cipher',
};

function getPlainFindingTitle(ruleId: string, algorithm?: string | null): string {
  const ruleKey = ruleId.toLowerCase();
  if (RULE_TITLE_MAP[ruleKey]) return RULE_TITLE_MAP[ruleKey];
  if (algorithm) {
    const algoKey = algorithm.toLowerCase();
    if (ALGO_TITLE_MAP[algoKey]) return ALGO_TITLE_MAP[algoKey];
    for (const [k, title] of Object.entries(ALGO_TITLE_MAP)) {
      if (algoKey === k || algoKey.startsWith(`${k}-`) || algoKey.startsWith(`${k}_`)) {
        return title;
      }
    }
  }
  const cleaned = ruleId.replace(/^pqc\.(policy\.)?/i, '');
  const cleanedKey = cleaned.toLowerCase();
  if (ALGO_TITLE_MAP[cleanedKey]) return ALGO_TITLE_MAP[cleanedKey];
  return cleaned.replace(/[._-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const NON_CODE_LOC_TYPES = new Set(['endpoint_tls', 'tls_endpoint', 'endpoint', 'certificate']);

function isNonCodeFinding(
  f: PqcFinding,
  occ?: Pick<PqcOccurrence, 'location_type'> | null,
  scanSource?: string | null,
): boolean {
  const details = (f.details ?? {}) as Record<string, unknown>;
  const detailsLocType =
    typeof details.location_type === 'string' ? details.location_type.toLowerCase() : '';
  const occLocType = occ?.location_type ? occ.location_type.toLowerCase() : '';
  if (NON_CODE_LOC_TYPES.has(detailsLocType) || NON_CODE_LOC_TYPES.has(occLocType)) return true;
  if (scanSource && (scanSource.startsWith('[endpoint]') || scanSource.startsWith('[cert'))) {
    return true;
  }
  const detailsLoc = (details.location ?? {}) as Record<string, unknown>;
  const sourceStr = typeof detailsLoc.source === 'string' ? detailsLoc.source : '';
  if (sourceStr.startsWith('[endpoint]') || sourceStr.startsWith('[cert')) return true;
  const hasCodeLoc = Boolean(sourceStr) || typeof detailsLoc.file === 'string';
  return f.rule_id.startsWith('pqc.policy.') && !hasCodeLoc;
}

function getFindingMeta(
  f: PqcFinding,
  occ?: Pick<PqcOccurrence, 'location_type'> | null,
  scanSource?: string | null,
) {
  const details = (f.details ?? {}) as Record<string, unknown>;
  const detailsLoc = (details.location ?? null) as Record<string, unknown> | null;
  const remediation = (details.remediation ?? {}) as Record<string, unknown>;
  const algorithm =
    typeof details.algorithm === 'string' && details.algorithm ? details.algorithm : null;
  const locationLabel = formatLocationLabel(detailsLoc);
  const replacementAlgo =
    typeof remediation.replacement_algorithm === 'string' && remediation.replacement_algorithm
      ? remediation.replacement_algorithm
      : null;
  const guidance =
    typeof details.message === 'string' && details.message
      ? details.message
      : typeof remediation.guidance === 'string' && remediation.guidance
        ? remediation.guidance
        : null;
  const classification =
    f.assessment?.classification ??
    (typeof details.classification === 'string' ? details.classification : '');
  const title = getPlainFindingTitle(f.rule_id, algorithm);
  return {
    algorithm,
    locationLabel,
    replacementAlgo,
    guidance,
    classification,
    title,
    nonCode: isNonCodeFinding(f, occ, scanSource),
  };
}

function getFindingDifferentiator(
  occ: PqcOccurrence | undefined,
  asset: PqcCryptoAsset | undefined,
  locationLabel: string | null,
): string | null {
  const ev = (occ?.evidence ?? {}) as Record<string, unknown>;
  const evMeta =
    ev.metadata && typeof ev.metadata === 'object' ? (ev.metadata as Record<string, unknown>) : {};
  const occLoc = (occ?.location ?? {}) as Record<string, unknown>;
  const facts = (asset?.facts ?? {}) as Record<string, unknown>;

  const pickStr = (keys: string[]): string | null => {
    for (const src of [ev, evMeta, occLoc, facts]) {
      for (const k of keys) {
        const val = src[k];
        if (typeof val === 'string' && val.trim()) return val.trim();
        if (typeof val === 'number' && k === 'key_size') return `${val}-bit`;
      }
    }
    return null;
  };

  const parts: string[] = [];
  const pushUnique = (val: string | null) => {
    if (val && !parts.includes(val)) parts.push(val);
  };

  pushUnique(pickStr(['cipher_suite', 'cipher']));
  pushUnique(pickStr(['curve', 'group', 'key_exchange']));
  pushUnique(pickStr(['key_size']));
  pushUnique(pickStr(['subject']));
  if (parts.length === 0) {
    pushUnique(pickStr(['issuer']));
  }
  if (parts.length === 0 && asset?.stable_key && asset.stable_key !== locationLabel) {
    pushUnique(asset.stable_key);
  }
  return parts.length > 0 ? parts.join(' • ') : null;
}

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
  const [viewMode, setViewMode] = useState<'grouped' | 'flat'>('grouped');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionError, setActionError] = useState('');
  const [inspectedFinding, setInspectedFinding] = useState<PqcFinding | null>(null);
  const [inspectedDetail, setInspectedDetail] = useState<PqcFindingDetail | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState('');
  const [triagePrompt, setTriagePrompt] = useState<{
    findingIds: string[];
    status: 'accepted_risk' | 'false_positive';
    label: string;
  } | null>(null);
  const [triageReason, setTriageReason] = useState('');
  const [bulkTriagingKey, setBulkTriagingKey] = useState<string | null>(null);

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

  const findings = useMemo(() => findingsData?.items ?? [], [findingsData?.items]);
  const occurrences = useMemo(() => occData?.items ?? [], [occData?.items]);
  const findingsCount = findingsData?.total ?? findings.length;
  const occurrencesCount = occData?.total ?? occurrences.length;

  // Crypto assets are project-wide; scope them to this scan via its occurrences.
  const scanAssetIds = useMemo(() => new Set(occurrences.map((o) => o.asset_id)), [occurrences]);
  const assets = useMemo(
    () => (assetsData?.items ?? []).filter((a) => scanAssetIds.has(a.id)),
    [assetsData, scanAssetIds],
  );
  const assetsCount = scanAssetIds.size;

  const occById = useMemo(() => {
    const map = new Map<string, PqcOccurrence>();
    for (const occ of occurrences) map.set(occ.id, occ);
    return map;
  }, [occurrences]);

  const assetById = useMemo(() => {
    const map = new Map<string, PqcCryptoAsset>();
    for (const asset of assets) map.set(asset.id, asset);
    return map;
  }, [assets]);

  const handleOpenCodeFix = (finding: PqcFinding) => {
    const defaultTarget = getDefaultTargetPqc(finding);
    const cached =
      queryClient.getQueryData<PqcCodeFixResponse>(
        pqcKeys.codeFix(projectId, finding.id, defaultTarget),
      ) ?? null;
    setSelectedFinding(finding);
    setCodeFix(cached);
    setCodeFixError('');
  };

  const handleGenerateCodeFix = async (finding: PqcFinding, targetPqc: string) => {
    setCodeFixError('');
    try {
      const res = await codeFixMutation.mutateAsync({
        findingId: finding.id,
        payload: { target_pqc: targetPqc },
      });
      setCodeFix(res);
    } catch (err) {
      setCodeFixError(extractApiError(err, 'Failed to generate AI code fix.'));
    }
  };

  const handleQuickTriage = async (finding: PqcFinding, status: PqcFindingStatus) => {
    setActionError('');
    if (status === 'accepted_risk' || status === 'false_positive') {
      setTriagePrompt({ findingIds: [finding.id], status, label: finding.rule_id });
      setTriageReason('');
      return;
    }
    try {
      await triageMutation.mutateAsync({
        findingId: finding.id,
        payload: { status, reason: `Updated status to ${status} from PQC scan view` },
      });
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to update finding triage status.'));
    }
  };

  const handleGroupTriage = async (
    groupKey: string,
    groupTitle: string,
    items: PqcFinding[],
    status: PqcFindingStatus,
  ) => {
    setActionError('');
    if (status === 'accepted_risk' || status === 'false_positive') {
      setTriagePrompt({
        findingIds: items.map((item) => item.id),
        status,
        label: `${groupTitle} (${items.length} ${items.length === 1 ? 'item' : 'items'})`,
      });
      setTriageReason('');
      return;
    }
    setBulkTriagingKey(groupKey);
    try {
      await Promise.all(
        items.map((item) =>
          triageMutation.mutateAsync({
            findingId: item.id,
            payload: { status, reason: `Bulk updated status to ${status} from PQC scan view` },
          }),
        ),
      );
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to update group triage status.'));
    } finally {
      setBulkTriagingKey(null);
    }
  };

  const handleConfirmTriageReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!triagePrompt || !triageReason.trim()) return;
    setActionError('');
    setBulkTriagingKey('modal');
    try {
      await Promise.all(
        triagePrompt.findingIds.map((findingId) =>
          triageMutation.mutateAsync({
            findingId,
            payload: { status: triagePrompt.status, reason: triageReason.trim() },
          }),
        ),
      );
      setTriagePrompt(null);
      setTriageReason('');
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to update finding triage status.'));
    } finally {
      setBulkTriagingKey(null);
    }
  };

  const readinessScore = readiness?.readiness_score ?? readiness?.score;
  const vulnerableCount =
    typeof readiness?.quantum_vulnerable_count === 'number'
      ? readiness.quantum_vulnerable_count
      : findings.filter(
          (f) => (f.assessment?.classification ?? f.details?.classification) === 'quantum_vulnerable',
        ).length;
  const safeOrHybridCount =
    typeof readiness?.quantum_safe_count === 'number'
      ? readiness.quantum_safe_count +
        (typeof readiness?.hybrid_count === 'number' ? readiness.hybrid_count : 0)
      : findings.filter((f) => {
          const c = f.assessment?.classification ?? f.details?.classification;
          return c === 'quantum_safe' || c === 'hybrid';
        }).length;

  const { earliestDeadline, affectedAlgorithms, resolvedCount, findingGroups } = useMemo(() => {
    let minDeadline: number | null = null;
    const algos = new Set<string>();
    let resolved = 0;

    type GroupBucket = {
      key: string;
      title: string;
      ruleId: string;
      algorithm: string | null;
      classification: string;
      severity: string;
      replacementAlgo: string | null;
      guidance: string | null;
      nonCode: boolean;
      items: PqcFinding[];
    };
    const groupMap = new Map<string, GroupBucket>();
    const severityRank: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

    for (const f of findings) {
      const deadline = f.assessment?.migration_deadline_year ?? null;
      if (deadline !== null && (minDeadline === null || deadline < minDeadline)) {
        minDeadline = deadline;
      }
      if (f.status === 'fixed' || f.status === 'accepted_risk' || f.status === 'false_positive') {
        resolved += 1;
      }
      const occ = f.occurrence_id ? occById.get(f.occurrence_id) : undefined;
      const meta = getFindingMeta(f, occ, scan?.source);
      if (meta.algorithm) algos.add(meta.algorithm);

      const groupKey = `${f.rule_id}::${meta.algorithm ?? ''}::${meta.classification}`;
      const existing = groupMap.get(groupKey);
      if (existing) {
        existing.items.push(f);
        if ((severityRank[f.severity.toLowerCase()] ?? 0) > (severityRank[existing.severity.toLowerCase()] ?? 0)) {
          existing.severity = f.severity;
        }
        if (!existing.replacementAlgo && meta.replacementAlgo) existing.replacementAlgo = meta.replacementAlgo;
        if (!existing.guidance && meta.guidance) existing.guidance = meta.guidance;
        if (meta.nonCode) existing.nonCode = true;
      } else {
        groupMap.set(groupKey, {
          key: groupKey,
          title: meta.title,
          ruleId: f.rule_id,
          algorithm: meta.algorithm,
          classification: meta.classification,
          severity: f.severity,
          replacementAlgo: meta.replacementAlgo,
          guidance: meta.guidance,
          nonCode: meta.nonCode,
          items: [f],
        });
      }
    }

    return {
      earliestDeadline: minDeadline,
      affectedAlgorithms: Array.from(algos),
      resolvedCount: resolved,
      findingGroups: Array.from(groupMap.values()),
    };
  }, [findings, occById, scan?.source]);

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
          <div className="text-xs text-rose-700 dark:text-rose-400">
            {extractApiError(scanError, 'Failed to load scan.')}
          </div>
        ) : scan ? (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <StatusBadge status={scan.status} />
                <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  {scan.source}
                </h1>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                Stage: <span className="font-semibold text-[var(--text-secondary)]">{formatStageLabel(scan.stage)}</span>
                {scan.created_at ? ` • Scanned ${new Date(scan.created_at).toLocaleString()}` : ''}
              </p>
            </div>

            {readinessScore !== undefined && (
              <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex-wrap">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">PQC Readiness</div>
                  <div className="text-xl font-black font-mono text-indigo-600 dark:text-indigo-400">
                    {readinessScore}%
                  </div>
                </div>
                {readiness?.grade && (
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold border border-indigo-500/30">
                    Grade {readiness.grade}
                  </span>
                )}
                <div className="flex items-center gap-2 pl-3 border-l border-[var(--border-subtle)] text-[11px] font-mono">
                  <span className="text-rose-700 dark:text-rose-400 font-semibold">
                    {vulnerableCount} vulnerable
                  </span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {safeOrHybridCount} safe/hybrid
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {actionError && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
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
          <span>Action Items &amp; Fixes ({findingsCount})</span>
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
          <span>Crypto Inventory ({occurrencesCount} occurrences / {assetsCount} assets)</span>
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
          <span>Reports &amp; Exports</span>
        </button>
      </div>

      {tab === 'findings' && (
        <div className="flex flex-col gap-4">
          {/* Executive Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Quantum Risk
              </div>
              <div
                className={`text-lg font-extrabold mt-1 ${
                  vulnerableCount > 0
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {vulnerableCount > 0 ? `${vulnerableCount} At Risk` : 'All Clear'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {vulnerableCount > 0 ? 'Vulnerable to quantum attacks' : 'No quantum-weak items'}
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Earliest Deadline
              </div>
              <div className="text-lg font-extrabold font-mono text-[var(--text-primary)] mt-1">
                {earliestDeadline ?? '—'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Upgrade before this year
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Affected Algorithms
              </div>
              <div className="text-lg font-extrabold text-[var(--text-primary)] mt-1 truncate">
                {affectedAlgorithms.length > 0
                  ? `${affectedAlgorithms.length} (${affectedAlgorithms.join(', ')})`
                  : '0'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Unique algorithms flagged
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Progress
              </div>
              <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                {resolvedCount} of {findings.length} Resolved
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Fixed or triaged items
              </div>
            </div>
          </div>

          {/* Filters & View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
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

            <div className="inline-flex rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                className={`h-7 px-2.5 rounded-md text-xs font-semibold cursor-pointer ${
                  viewMode === 'grouped'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Grouped ({findingGroups.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('flat')}
                className={`h-7 px-2.5 rounded-md text-xs font-semibold cursor-pointer ${
                  viewMode === 'flat'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Items ({findings.length})
              </button>
            </div>
          </div>

          {findingsLoading ? (
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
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
            </div>
          ) : findings.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-8 text-center text-xs text-[var(--text-muted)]">
              No action items matched for this scan.
            </div>
          ) : viewMode === 'grouped' ? (
            <div className="flex flex-col gap-3">
              {findingGroups.map((group) => {
                const isExpanded = Boolean(expandedGroups[group.key]);
                const repFinding = group.items[0];
                const sigCounts = new Map<string, number>();
                const rowMetaList = group.items.map((f) => {
                  const occ = f.occurrence_id ? occById.get(f.occurrence_id) : undefined;
                  const meta = getFindingMeta(f, occ, scan?.source);
                  const asset = assetById.get(f.asset_id);
                  const differentiator = getFindingDifferentiator(occ, asset, meta.locationLabel);
                  const sig = `${meta.locationLabel ?? f.rule_id}::${differentiator ?? ''}`;
                  sigCounts.set(sig, (sigCounts.get(sig) ?? 0) + 1);
                  return { f, meta, differentiator, sig };
                });
                const sigSeen = new Map<string, number>();

                return (
                  <div
                    key={group.key}
                    className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden"
                  >
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          setExpandedGroups((prev) => ({ ...prev, [group.key]: !isExpanded }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setExpandedGroups((prev) => ({ ...prev, [group.key]: !isExpanded }));
                          }
                        }}
                        className="flex flex-col gap-1.5 min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          {isExpanded ? (
                            <ChevronDown size={15} className="text-[var(--text-muted)] shrink-0" />
                          ) : (
                            <ChevronRight size={15} className="text-[var(--text-muted)] shrink-0" />
                          )}
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {group.title}
                          </span>
                          <SeverityBadge severity={group.severity} />
                          {group.classification && (
                            <ClassificationBadge classification={group.classification} />
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-semibold text-[var(--text-secondary)]">
                            {group.items.length} {group.items.length === 1 ? 'occurrence' : 'occurrences'}
                          </span>
                          {group.replacementAlgo && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              Upgrade to {group.replacementAlgo}
                            </span>
                          )}
                        </div>
                        {group.guidance && (
                          <p className="text-xs text-[var(--text-secondary)] m-0 pl-6 line-clamp-2">
                            {group.guidance}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0 pl-6 lg:pl-0">
                        <select
                          value=""
                          aria-label={`Bulk triage ${group.title}`}
                          onChange={(e) => {
                            const nextStatus = e.target.value as PqcFindingStatus | '';
                            if (nextStatus) {
                              handleGroupTriage(group.key, group.title, group.items, nextStatus);
                            }
                          }}
                          disabled={bulkTriagingKey === group.key || triageMutation.isPending}
                          className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
                        >
                          <option value="" disabled>
                            {bulkTriagingKey === group.key ? 'Updating…' : 'Triage all…'}
                          </option>
                          <option value="open">Open</option>
                          <option value="in_review">In Review</option>
                          <option value="accepted_risk">Accepted Risk</option>
                          <option value="false_positive">False Positive</option>
                          <option value="fixed">Fixed</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGroups((prev) => ({ ...prev, [group.key]: !isExpanded }))
                          }
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                        >
                          <span>
                            {isExpanded
                              ? 'Hide'
                              : `Show ${group.items.length} ${group.items.length === 1 ? 'occurrence' : 'occurrences'}`}
                          </span>
                        </button>
                        {repFinding && (
                          <button
                            type="button"
                            onClick={() => handleOpenCodeFix(repFinding)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                          >
                            {group.nonCode ? <BookOpen size={12} /> : <Sparkles size={12} />}
                            <span>{group.nonCode ? 'Upgrade Guide' : 'AI Code-Fix'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30">
                        {rowMetaList.map(({ f, meta, differentiator, sig }) => {
                          const totalSame = sigCounts.get(sig) ?? 1;
                          const seenIndex = (sigSeen.get(sig) ?? 0) + 1;
                          sigSeen.set(sig, seenIndex);
                          return (
                            <div
                              key={f.id}
                              className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                            >
                              <div className="flex flex-col gap-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-mono font-semibold text-[var(--text-primary)] truncate">
                                    {meta.locationLabel ?? f.rule_id}
                                  </span>
                                  {totalSame > 1 && (
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[10px] text-[var(--text-muted)]">
                                      #{seenIndex}
                                    </span>
                                  )}
                                  {differentiator && (
                                    <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[11px] text-[var(--text-secondary)] truncate max-w-md">
                                      {differentiator}
                                    </span>
                                  )}
                                  {f.assessment && (
                                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                      Risk: {f.assessment.quantum_risk_score}/100
                                      {f.assessment.migration_deadline_year
                                        ? ` • Deadline: ${f.assessment.migration_deadline_year}`
                                        : ''}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <select
                                  value={f.status}
                                  onChange={(e) => handleQuickTriage(f, e.target.value as PqcFindingStatus)}
                                  disabled={triageMutation.isPending}
                                  className="h-8 px-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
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
                                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                                >
                                  <Eye size={12} />
                                  <span>Details</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenCodeFix(f)}
                                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                                >
                                  {meta.nonCode ? <BookOpen size={12} /> : <Sparkles size={12} />}
                                  <span>{meta.nonCode ? 'Upgrade Guide' : 'AI Code-Fix'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (() => {
            const flatSigCounts = new Map<string, number>();
            const flatRows = findings.map((f) => {
              const occ = f.occurrence_id ? occById.get(f.occurrence_id) : undefined;
              const meta = getFindingMeta(f, occ, scan?.source);
              const asset = assetById.get(f.asset_id);
              const differentiator = getFindingDifferentiator(occ, asset, meta.locationLabel);
              const sig = `${meta.title}::${meta.locationLabel ?? f.rule_id}::${differentiator ?? ''}`;
              flatSigCounts.set(sig, (flatSigCounts.get(sig) ?? 0) + 1);
              return { f, meta, differentiator, sig };
            });
            const flatSigSeen = new Map<string, number>();

            return (
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
                <div className="divide-y divide-[var(--border-subtle)]">
                  {flatRows.map(({ f, meta, differentiator, sig }) => {
                    const totalSame = flatSigCounts.get(sig) ?? 1;
                    const seenIndex = (flatSigSeen.get(sig) ?? 0) + 1;
                    flatSigSeen.set(sig, seenIndex);
                    return (
                      <div key={f.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <SeverityBadge severity={f.severity} />
                            <span className="text-xs font-bold text-[var(--text-primary)]">
                              {meta.title}
                            </span>
                            {totalSame > 1 && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] text-[var(--text-muted)]">
                                #{seenIndex}
                              </span>
                            )}
                            {meta.algorithm && (
                              <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                                {meta.algorithm}
                              </span>
                            )}
                            {meta.replacementAlgo && (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                → {meta.replacementAlgo}
                              </span>
                            )}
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
                          {(meta.locationLabel || differentiator) && (
                            <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-[var(--text-secondary)]">
                              {meta.locationLabel && (
                                <span className="truncate">
                                  Location: <span className="text-[var(--text-primary)]">{meta.locationLabel}</span>
                                </span>
                              )}
                              {differentiator && (
                                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] truncate max-w-md">
                                  {differentiator}
                                </span>
                              )}
                            </div>
                          )}
                          {meta.guidance && (
                            <p className="text-xs text-[var(--text-secondary)] m-0 line-clamp-2">{meta.guidance}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={f.status}
                            onChange={(e) => handleQuickTriage(f, e.target.value as PqcFindingStatus)}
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
                            <span>Details</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenCodeFix(f)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                          >
                            {meta.nonCode ? <BookOpen size={12} /> : <Sparkles size={12} />}
                            <span>{meta.nonCode ? 'Upgrade Guide' : 'AI Code-Fix'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Scan Occurrences ({occurrencesCount})
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">
                Specific file paths, lines, and network endpoints where crypto was found in this scan.
              </p>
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
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] font-semibold text-[var(--text-secondary)]">
                        {formatTypeLabel(occ.location_type)}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        {formatLocationLabel(occ.location) ?? occ.asset_id.slice(0, 8)}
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
            <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Scan Crypto Assets ({assetsCount})
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">
                Deduplicated crypto inventory tracked across the project.
              </p>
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
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] font-semibold text-[var(--text-muted)]">
                        {formatTypeLabel(asset.asset_type)}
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
        onGenerate={(targetPqc) => {
          if (selectedFinding) handleGenerateCodeFix(selectedFinding, targetPqc);
        }}
        onRegenerate={(targetPqc) => {
          if (selectedFinding) handleGenerateCodeFix(selectedFinding, targetPqc);
        }}
        onTargetChange={(targetPqc) => {
          if (!selectedFinding) return;
          const cached =
            queryClient.getQueryData<PqcCodeFixResponse>(
              pqcKeys.codeFix(projectId, selectedFinding.id, targetPqc),
            ) ?? null;
          setCodeFix(cached);
          setCodeFixError('');
        }}
      />

      {inspectedFinding && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <SeverityBadge severity={inspectedFinding.severity} />
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {getFindingMeta(inspectedFinding).title}
                  </span>
                  {inspectedFinding.assessment && (
                    <ClassificationBadge classification={inspectedFinding.assessment.classification} />
                  )}
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Rule: {inspectedFinding.rule_id}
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
              <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
                {inspectError}
              </div>
            ) : (() => {
              const occ = inspectedDetail?.occurrence;
              const loc = (occ?.location ?? {}) as Record<string, unknown>;
              const ev = (occ?.evidence ?? {}) as Record<string, unknown>;
              const classifier = (ev.classifier ?? {}) as Record<string, unknown>;
              const risk = (ev.risk ?? {}) as Record<string, unknown>;
              const meta = (ev.metadata ?? {}) as Record<string, unknown>;
              const details = (inspectedDetail?.details ?? inspectedFinding.details ?? {}) as Record<string, unknown>;
              const detailsLoc = (details.location ?? {}) as Record<string, unknown>;
              const remediation = (details.remediation ?? {}) as Record<string, unknown>;
              const remediationLibs =
                remediation.libraries && typeof remediation.libraries === 'object'
                  ? (remediation.libraries as Record<string, unknown>)
                  : null;
              const snippet = typeof ev.snippet === 'string' ? ev.snippet : null;
              const source = typeof loc.source === 'string' ? loc.source : null;
              const lineStart = typeof loc.line_start === 'number' ? loc.line_start : null;
              const lineEnd = typeof loc.line_end === 'number' ? loc.line_end : null;
              const endpointTarget =
                typeof detailsLoc.host === 'string'
                  ? `${detailsLoc.host}${detailsLoc.port != null ? `:${String(detailsLoc.port)}` : ''}${typeof detailsLoc.tls_version === 'string' ? ` (${detailsLoc.tls_version})` : ''}`
                  : null;
              const locationLabel = source
                ? `${source}${lineStart !== null ? `:${lineStart}${lineEnd && lineEnd !== lineStart ? `-${lineEnd}` : ''}` : ''}`
                : endpointTarget;
              const locationType =
                occ?.location_type ??
                (typeof details.location_type === 'string' ? details.location_type : 'asset');
              const rec =
                typeof classifier.recommendation === 'string'
                  ? classifier.recommendation
                  : typeof remediation.guidance === 'string'
                    ? remediation.guidance
                    : null;
              const algorithmValue = classifier.algorithm ?? details.algorithm ?? meta.algorithm;
              const classifierValue =
                classifier.model_id ??
                classifier.model ??
                (inspectedDetail?.assessment?.policy_pack_id
                  ? formatPolicyPackLabel(inspectedDetail.assessment.policy_pack_id)
                  : null) ??
                (typeof details.classification === 'string'
                  ? formatTypeLabel(details.classification)
                  : null);
              const assetTypeValue =
                meta.key_type ?? meta.algorithm ?? occ?.location_type ?? details.location_type;
              const confidence =
                typeof classifier.confidence === 'number'
                  ? `${(classifier.confidence * 100).toFixed(2)}%`
                  : null;

              return (
                <div className="flex flex-col gap-3 text-xs">
                  {rec && (
                    <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 p-3.5 flex flex-col gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                        What&apos;s Wrong &amp; Recommended Action
                      </span>
                      <p className="m-0 text-xs text-[var(--text-primary)] leading-relaxed">{rec}</p>
                    </div>
                  )}

                  {locationLabel && (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Affected Location ({formatTypeLabel(locationType)})
                        </span>
                        <span className="font-mono text-xs text-[var(--text-primary)] break-all">
                          {locationLabel}
                        </span>
                      </div>
                      {inspectedDetail?.assessment && (
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[11px] font-semibold text-[var(--text-secondary)]">
                          {formatPolicyPackLabel(inspectedDetail.assessment.policy_pack_id)}
                        </span>
                      )}
                    </div>
                  )}

                  {(typeof remediation.replacement_algorithm === 'string' ||
                    typeof remediation.hybrid_option === 'string' ||
                    typeof remediation.standard === 'string' ||
                    (remediationLibs && Object.keys(remediationLibs).length > 0)) && (
                    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 flex flex-col gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Upgrade Path
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {typeof remediation.replacement_algorithm === 'string' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Target: {remediation.replacement_algorithm}
                          </span>
                        )}
                        {typeof remediation.hybrid_option === 'string' && (
                          <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)]">
                            Hybrid: {remediation.hybrid_option}
                          </span>
                        )}
                        {typeof remediation.standard === 'string' && (
                          <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)]">
                            {remediation.standard}
                          </span>
                        )}
                      </div>
                      {remediationLibs && Object.keys(remediationLibs).length > 0 && (
                        <div className="grid grid-cols-1 gap-1.5 pt-1.5 border-t border-[var(--border-subtle)]">
                          {Object.entries(remediationLibs).map(([lib, minVer]) => (
                            <div key={lib} className="text-[11px] font-mono text-[var(--text-secondary)] break-words">
                              <span className="text-[var(--text-muted)]">{lib}:</span> {String(minVer)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Algorithm</div>
                      <div className="font-mono font-semibold text-[var(--text-primary)] truncate">
                        {String(algorithmValue ?? '—')}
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
                        {String(classifierValue ?? '—')}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Key / Asset Type</div>
                      <div className="font-mono text-[var(--text-secondary)] truncate">
                        {formatTypeLabel(typeof assetTypeValue === 'string' ? assetTypeValue : null)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                      <div className="text-[10px] text-[var(--text-muted)]">Status</div>
                      <div className="font-mono text-[var(--text-secondary)] uppercase">
                        {inspectedFinding.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>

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

                  {typeof meta.fingerprint_sha256 === 'string' && (
                    <div className="text-[11px] font-mono text-[var(--text-muted)] break-all px-1">
                      SHA-256: {meta.fingerprint_sha256}
                    </div>
                  )}

                  <details className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5">
                    <summary className="text-[11px] font-semibold text-[var(--text-muted)] cursor-pointer">
                      Technical Details (Raw JSON)
                    </summary>
                    <pre className="mt-2 mb-0 text-[10px] font-mono text-[var(--text-secondary)] whitespace-pre-wrap break-all">
                      {JSON.stringify(inspectedDetail ?? inspectedFinding, null, 2)}
                    </pre>
                  </details>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              {(() => {
                const modalNonCode = isNonCodeFinding(
                  inspectedFinding,
                  inspectedDetail?.occurrence ??
                    (inspectedFinding.occurrence_id
                      ? occById.get(inspectedFinding.occurrence_id)
                      : undefined),
                  scan?.source,
                );
                return (
                  <button
                    type="button"
                    onClick={() => {
                      const f = inspectedFinding;
                      setInspectedFinding(null);
                      handleOpenCodeFix(f);
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    {modalNonCode ? <BookOpen size={12} /> : <Sparkles size={12} />}
                    <span>{modalNonCode ? 'Upgrade Guide' : 'AI Code-Fix'}</span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {triagePrompt && (
        <div className="fixed inset-0 z-[1010] flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleConfirmTriageReason}
            className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl p-5 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  {triagePrompt.status === 'accepted_risk' ? 'Accept Risk' : 'Mark as False Positive'}
                </h3>
                <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5 m-0">
                  {triagePrompt.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTriagePrompt(null);
                  setTriageReason('');
                }}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <label className="flex flex-col gap-1.5 text-xs text-[var(--text-secondary)]">
              <span>Provide a triage reason</span>
              <textarea
                rows={3}
                required
                autoFocus
                value={triageReason}
                onChange={(e) => setTriageReason(e.target.value)}
                placeholder={
                  triagePrompt.status === 'accepted_risk'
                    ? 'Explain why this quantum risk is accepted (e.g. compensating controls, scheduled decommission)...'
                    : 'Explain why this detection is a false positive...'
                }
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTriagePrompt(null);
                  setTriageReason('');
                }}
                className="h-8 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!triageReason.trim() || triageMutation.isPending || bulkTriagingKey === 'modal'}
                className="h-8 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
              >
                {triageMutation.isPending || bulkTriagingKey === 'modal' ? 'Saving...' : 'Confirm Status'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
