// Path: src/features/pqc/hooks.ts
// TanStack Query hooks for PQC projects, targets, scans, inventory, findings, diffs, and code-fix.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pqcApi } from './api';
import type {
  GitValidationRequest,
  PqcCodeFixRequest,
  PqcFinding,
  PqcFindingTriageRequest,
  PqcProjectCreate,
  PqcProjectUpdate,
} from './types';

export const PQC_QUERY_KEYS = {
  all: ['pqc'] as const,
  projects: () => ['pqc', 'projects'] as const,
  project: (projectId: string) => ['pqc', 'project', projectId] as const,
  targets: (projectId: string) => ['pqc', 'targets', projectId] as const,
  scans: (projectId: string) => ['pqc', 'scans', projectId] as const,
  scan: (scanId: string) => ['pqc', 'scan', scanId] as const,
  diff: (projectId: string, scanId: string, baselineScanId?: string) =>
    ['pqc', 'diff', projectId, scanId, baselineScanId ?? 'auto'] as const,
  readiness: (projectId: string, scanId: string) => ['pqc', 'readiness', projectId, scanId] as const,
  assets: (projectId: string) => ['pqc', 'assets', projectId] as const,
  occurrences: (projectId: string, scanId?: string) => ['pqc', 'occurrences', projectId, scanId ?? 'all'] as const,
  findings: (projectId: string, scanId?: string, severity?: string, status?: string) =>
    ['pqc', 'findings', projectId, scanId ?? 'all', severity ?? 'all', status ?? 'all'] as const,
  finding: (findingId: string) => ['pqc', 'finding', findingId] as const,
  codeFix: (projectId: string, findingId: string, targetPqc: string) =>
    ['pqc', 'code-fix', projectId, findingId, targetPqc] as const,
};

export const pqcKeys = PQC_QUERY_KEYS;

/**
 * Picks a sensible default PQC target algorithm for a finding:
 * 'ML-DSA-65' for signature algorithms (ECDSA, RSA, DSA, Ed25519),
 * otherwise 'ML-KEM-768' for key exchange / encryption.
 */
export function getDefaultTargetPqc(
  finding?: Pick<PqcFinding, 'rule_id' | 'details'> | null,
): string {
  if (!finding) return 'ML-KEM-768';
  const alg = typeof finding.details?.algorithm === 'string' ? finding.details.algorithm : '';
  const haystack = `${finding.rule_id ?? ''} ${alg}`.toLowerCase();
  if (/(ecdsa|ed25519|rsa|dsa)/i.test(haystack)) {
    return 'ML-DSA-65';
  }
  return 'ML-KEM-768';
}

export function usePqcProjects(enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.projects(),
    queryFn: () => pqcApi.listProjects(50, 0),
    enabled,
  });
}

export function usePqcProject(projectId: string, enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.project(projectId),
    queryFn: () => pqcApi.getProject(projectId),
    enabled: Boolean(projectId) && enabled,
  });
}

export function useCreatePqcProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PqcProjectCreate) => pqcApi.createProject(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.projects() });
    },
  });
}

export function useUpdatePqcProject(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PqcProjectUpdate) => pqcApi.updateProject(projectId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.project(projectId) });
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.projects() });
    },
  });
}

export function useUpdatePqcRiskContext(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PqcProjectUpdate) => pqcApi.updateRiskContext(projectId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.project(projectId) });
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.projects() });
    },
  });
}

export function useDeletePqcProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => pqcApi.deleteProject(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.projects() });
    },
  });
}

export function usePqcTargets(projectId: string, enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.targets(projectId),
    queryFn: () => pqcApi.listTargets(projectId, 100, 0),
    enabled: Boolean(projectId) && enabled,
  });
}

export function useCreateEndpointTarget(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { label: string; endpoint: string; port?: number }) =>
      pqcApi.createEndpointTarget(projectId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.targets(projectId) });
    },
  });
}

export function useCreateGitTarget(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      label: string;
      repo_url: string;
      branch?: string;
      provider?: 'github' | 'gitlab';
      token?: string;
    }) => pqcApi.createGitTarget(projectId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.targets(projectId) });
    },
  });
}

export function useValidateGitRepo() {
  return useMutation({
    mutationFn: (payload: GitValidationRequest) => pqcApi.validateGitRepo(payload),
  });
}

export function useUploadZipTarget(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => pqcApi.uploadZipTarget(projectId, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.targets(projectId) });
    },
  });
}

export function useDeletePqcTarget(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (targetId: string) => pqcApi.deleteTarget(projectId, targetId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.targets(projectId) });
    },
  });
}

export function useTriggerPqcScan(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (targetId: string) => pqcApi.triggerTargetScan(projectId, targetId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.scans(projectId) });
    },
  });
}

export function useSubmitCertificateScan(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { file: File; keystorePassword?: string }) =>
      pqcApi.submitCertificateScan(projectId, vars.file, vars.keystorePassword),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.scans(projectId) });
    },
  });
}

export function usePqcScans(projectId: string, enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.scans(projectId),
    queryFn: () => pqcApi.listScans(projectId, 50, 0),
    enabled: Boolean(projectId) && enabled,
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      const hasActive = items.some((s) => s.status === 'queued' || s.status === 'running');
      return hasActive ? 3000 : false;
    },
  });
}

export function usePqcScan(scanId: string, enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.scan(scanId),
    queryFn: () => pqcApi.getScan(scanId),
    enabled: Boolean(scanId) && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'queued' || status === 'running' ? 3000 : false;
    },
  });
}

export function useCancelPqcScan(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (scanId: string) => pqcApi.cancelScan(scanId),
    onSuccess: (scan) => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.scan(scan.id) });
      if (projectId) {
        qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.scans(projectId) });
      }
    },
  });
}

export function usePqcScanDiff(projectId: string, scanId: string, baselineScanId?: string, enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.diff(projectId, scanId, baselineScanId),
    queryFn: () => pqcApi.getScanDiff(projectId, scanId, baselineScanId),
    enabled: Boolean(projectId && scanId) && enabled,
  });
}

export function usePqcScanReadiness(projectId: string, scanId: string, enabled = true) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.readiness(projectId, scanId),
    queryFn: () => pqcApi.getScanReadiness(projectId, scanId),
    enabled: Boolean(projectId && scanId) && enabled,
    retry: 1,
  });
}

/** Poll interval (ms) used while a scan is queued/running so results appear once it finishes. */
export const PQC_ACTIVE_SCAN_POLL_MS = 3000;

export function usePqcProjectAssets(projectId: string, enabled = true, refetchInterval: number | false = false) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.assets(projectId),
    queryFn: () => pqcApi.listProjectAssets(projectId, 100, 0),
    enabled: Boolean(projectId) && enabled,
    refetchInterval,
  });
}

export function usePqcOccurrences(
  projectId: string,
  scanId?: string,
  enabled = true,
  refetchInterval: number | false = false,
) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.occurrences(projectId, scanId),
    queryFn: () => pqcApi.listProjectOccurrences(projectId, scanId, 100, 0),
    enabled: Boolean(projectId) && enabled,
    refetchInterval,
  });
}

export function usePqcFindings(
  projectId: string,
  filters?: { scan_id?: string; severity?: string; status?: string },
  enabled = true,
  refetchInterval: number | false = false,
) {
  return useQuery({
    queryKey: PQC_QUERY_KEYS.findings(projectId, filters?.scan_id, filters?.severity, filters?.status),
    queryFn: () => pqcApi.listFindings(projectId, { ...filters, limit: 100, offset: 0 }),
    enabled: Boolean(projectId) && enabled,
    refetchInterval,
  });
}

export function useTriagePqcFinding(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { findingId: string; payload: PqcFindingTriageRequest }) =>
      pqcApi.triageFinding(vars.findingId, vars.payload),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: PQC_QUERY_KEYS.finding(updated.id) });
      qc.invalidateQueries({ queryKey: ['pqc', 'findings', projectId] });
    },
  });
}

export function useGeneratePqcCodeFix(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { findingId: string; payload?: PqcCodeFixRequest }) =>
      pqcApi.generateCodeFix(projectId, vars.findingId, vars.payload),
    onSuccess: (data, vars) => {
      const targetPqc = vars.payload?.target_pqc ?? 'ML-KEM-768';
      qc.setQueryData(pqcKeys.codeFix(projectId, vars.findingId, targetPqc), data);
    },
  });
}
