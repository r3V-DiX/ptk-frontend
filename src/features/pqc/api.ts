// Path: src/features/pqc/api.ts
// Authenticated API client for /api/v2/pqc/* endpoints via PTK's ptkClient.

import ptkClient from '@/lib/api/client';
import type {
  GitValidationRequest,
  GitValidationResponse,
  PqcCodeFixRequest,
  PqcCodeFixResponse,
  PqcCryptoAssetPage,
  PqcExportFormat,
  PqcFindingDetail,
  PqcFindingListResponse,
  PqcFindingTriageRequest,
  PqcOccurrencePage,
  PqcProject,
  PqcProjectCreate,
  PqcProjectPage,
  PqcProjectUpdate,
  PqcReadinessResponse,
  PqcScan,
  PqcScanDiff,
  PqcScanPage,
  PqcTarget,
  PqcTargetPage,
} from './types';

const PQC_BASE = '/api/v2/pqc';

function parseFilename(disposition: unknown, fallback: string): string {
  if (typeof disposition !== 'string' || !disposition) return fallback;
  const utf8 = disposition.match(/filename\*=(?:UTF-8|utf-8)''([^;\s]+)/i);
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      // fall through
    }
  }
  const quoted = disposition.match(/filename="([^"]+)"/i);
  if (quoted?.[1]) return quoted[1].trim();
  const unquoted = disposition.match(/filename=([^;\s]+)/i);
  if (unquoted?.[1]) return unquoted[1].trim();
  return fallback;
}

function triggerBlobDownload(blobData: Blob | ArrayBuffer | string, filename: string, contentType?: string): void {
  const blob =
    blobData instanceof Blob
      ? blobData
      : new Blob([blobData], { type: contentType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const EXPORT_EXTENSIONS: Record<PqcExportFormat, string> = {
  cbom: 'cdx.json',
  sarif: 'sarif.json',
  docx: 'docx',
  pdf: 'pdf',
  csv: 'csv',
  xlsx: 'xlsx',
};

export const pqcApi = {
  // ── Projects ────────────────────────────────────────────────────────────────
  async listProjects(limit = 50, offset = 0): Promise<PqcProjectPage> {
    const res = await ptkClient.get<PqcProjectPage>(`${PQC_BASE}/projects`, {
      params: { limit, offset },
    });
    return res.data;
  },

  async createProject(payload: PqcProjectCreate): Promise<PqcProject> {
    const res = await ptkClient.post<PqcProject>(`${PQC_BASE}/projects`, payload);
    return res.data;
  },

  async getProject(projectId: string): Promise<PqcProject> {
    const res = await ptkClient.get<PqcProject>(`${PQC_BASE}/projects/${encodeURIComponent(projectId)}`);
    return res.data;
  },

  async updateProject(projectId: string, payload: PqcProjectUpdate): Promise<PqcProject> {
    const res = await ptkClient.patch<PqcProject>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}`,
      payload,
    );
    return res.data;
  },

  async updateRiskContext(projectId: string, payload: PqcProjectUpdate): Promise<PqcProject> {
    const res = await ptkClient.put<PqcProject>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/risk-context`,
      payload,
    );
    return res.data;
  },

  async deleteProject(projectId: string): Promise<void> {
    await ptkClient.delete(`${PQC_BASE}/projects/${encodeURIComponent(projectId)}`);
  },

  // ── Targets ─────────────────────────────────────────────────────────────────
  async listTargets(projectId: string, limit = 50, offset = 0): Promise<PqcTargetPage> {
    const res = await ptkClient.get<PqcTargetPage>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/targets`,
      { params: { limit, offset } },
    );
    return res.data;
  },

  async createEndpointTarget(
    projectId: string,
    payload: { label: string; endpoint: string; port?: number },
  ): Promise<PqcTarget> {
    const res = await ptkClient.post<PqcTarget>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/targets/endpoints`,
      {
        type: 'endpoint',
        label: payload.label,
        location: payload.endpoint,
        endpoint: payload.endpoint,
        port: payload.port ?? 443,
      },
    );
    return res.data;
  },

  async createGitTarget(
    projectId: string,
    payload: {
      label: string;
      repo_url: string;
      branch?: string;
      provider?: 'github' | 'gitlab';
      token?: string;
    },
  ): Promise<PqcTarget> {
    const res = await ptkClient.post<PqcTarget>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/targets/git`,
      {
        type: 'repository',
        label: payload.label,
        location: payload.repo_url,
        repo_url: payload.repo_url,
        branch: payload.branch || 'main',
        provider: payload.provider || 'github',
        ...(payload.token ? { token: payload.token } : {}),
      },
    );
    return res.data;
  },

  async validateGitRepo(payload: GitValidationRequest): Promise<GitValidationResponse> {
    const res = await ptkClient.post<GitValidationResponse>(`${PQC_BASE}/targets/git/validate`, payload);
    return res.data;
  },

  async uploadZipTarget(projectId: string, file: File): Promise<PqcTarget> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    const res = await ptkClient.post<PqcTarget>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/targets/zip`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-Filename': file.name,
        },
        timeout: 120_000,
      },
    );
    return res.data;
  },

  async deleteTarget(projectId: string, targetId: string): Promise<void> {
    await ptkClient.delete(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/targets/${encodeURIComponent(targetId)}`,
    );
  },

  async triggerTargetScan(projectId: string, targetId: string): Promise<PqcScan> {
    const res = await ptkClient.post<PqcScan>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/targets/${encodeURIComponent(targetId)}/scans`,
    );
    return res.data;
  },

  // ── Scans & Certificate Upload ──────────────────────────────────────────────
  async submitCertificateScan(
    projectId: string,
    file: File,
    keystorePassword?: string,
  ): Promise<PqcScan> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    const headers: Record<string, string> = {
      'Content-Type': 'multipart/form-data',
      'X-Filename': file.name,
    };
    if (keystorePassword) {
      headers['X-Keystore-Password'] = keystorePassword;
    }
    const res = await ptkClient.post<PqcScan>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/certificate-scans`,
      formData,
      { headers, timeout: 120_000 },
    );
    return res.data;
  },

  async listScans(projectId: string, limit = 50, offset = 0): Promise<PqcScanPage> {
    const res = await ptkClient.get<PqcScanPage>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/scans`,
      { params: { limit, offset } },
    );
    return res.data;
  },

  async getScan(scanId: string): Promise<PqcScan> {
    const res = await ptkClient.get<PqcScan>(`${PQC_BASE}/scans/${encodeURIComponent(scanId)}`);
    return res.data;
  },

  async cancelScan(scanId: string): Promise<PqcScan> {
    const res = await ptkClient.post<PqcScan>(`${PQC_BASE}/scans/${encodeURIComponent(scanId)}/cancel`);
    return res.data;
  },

  async rescan(projectId: string, scanId: string): Promise<PqcScan> {
    const res = await ptkClient.post<PqcScan>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/scans/${encodeURIComponent(scanId)}/rescan`,
    );
    return res.data;
  },

  async getScanDiff(
    projectId: string,
    scanId: string,
    baselineScanId?: string,
  ): Promise<PqcScanDiff> {
    const res = await ptkClient.get<PqcScanDiff>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/scans/${encodeURIComponent(scanId)}/diff`,
      { params: baselineScanId ? { baseline_scan_id: baselineScanId } : undefined },
    );
    return res.data;
  },

  async getScanReadiness(projectId: string, scanId: string): Promise<PqcReadinessResponse> {
    const res = await ptkClient.get<PqcReadinessResponse>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/scans/${encodeURIComponent(scanId)}/readiness`,
    );
    return res.data;
  },

  // ── Inventory, Findings & Code-Fix ──────────────────────────────────────────
  async listProjectAssets(projectId: string, limit = 100, offset = 0): Promise<PqcCryptoAssetPage> {
    const res = await ptkClient.get<PqcCryptoAssetPage>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/assets`,
      { params: { limit, offset } },
    );
    return res.data;
  },

  async listProjectOccurrences(
    projectId: string,
    scanId?: string,
    limit = 100,
    offset = 0,
  ): Promise<PqcOccurrencePage> {
    const res = await ptkClient.get<PqcOccurrencePage>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/occurrences`,
      { params: { ...(scanId ? { scan_id: scanId } : {}), limit, offset } },
    );
    return res.data;
  },

  async listFindings(
    projectId: string,
    params?: { scan_id?: string; severity?: string; status?: string; limit?: number; offset?: number },
  ): Promise<PqcFindingListResponse> {
    const res = await ptkClient.get<PqcFindingListResponse>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/findings`,
      { params },
    );
    return res.data;
  },

  async getFinding(findingId: string): Promise<PqcFindingDetail> {
    const res = await ptkClient.get<PqcFindingDetail>(
      `${PQC_BASE}/findings/${encodeURIComponent(findingId)}`,
    );
    return res.data;
  },

  async triageFinding(findingId: string, payload: PqcFindingTriageRequest): Promise<PqcFindingDetail> {
    const res = await ptkClient.post<PqcFindingDetail>(
      `${PQC_BASE}/findings/${encodeURIComponent(findingId)}/triage`,
      payload,
    );
    return res.data;
  },

  async generateCodeFix(
    projectId: string,
    findingId: string,
    payload?: PqcCodeFixRequest,
  ): Promise<PqcCodeFixResponse> {
    const res = await ptkClient.post<PqcCodeFixResponse>(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/findings/${encodeURIComponent(findingId)}/code-fix`,
      payload ?? {},
      { timeout: 120_000 },
    );
    return res.data;
  },

  // ── Exports (Blob Download) ─────────────────────────────────────────────────
  async downloadScanExport(
    projectId: string,
    scanId: string,
    format: PqcExportFormat,
  ): Promise<void> {
    const ext = EXPORT_EXTENSIONS[format];
    const fallbackName = `pqc-${scanId.slice(0, 8)}.${ext}`;
    const res = await ptkClient.get(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/scans/${encodeURIComponent(scanId)}/export/${format}`,
      {
        params: format === 'cbom' ? { download: true } : undefined,
        responseType: 'blob',
        timeout: 120_000,
      },
    );
    const disp = res.headers?.['content-disposition'];
    const filename = parseFilename(disp, fallbackName);
    const ct = typeof res.headers?.['content-type'] === 'string' ? res.headers['content-type'] : undefined;
    triggerBlobDownload(res.data, filename, ct);
  },

  async downloadDiffExport(
    projectId: string,
    scanId: string,
    format: 'docx' | 'pdf',
    baselineScanId?: string,
  ): Promise<void> {
    const fallbackName = `pqc-diff-${scanId.slice(0, 8)}.${format}`;
    const res = await ptkClient.get(
      `${PQC_BASE}/projects/${encodeURIComponent(projectId)}/scans/${encodeURIComponent(scanId)}/diff/export/${format}`,
      {
        params: baselineScanId ? { baseline_scan_id: baselineScanId } : undefined,
        responseType: 'blob',
        timeout: 120_000,
      },
    );
    const disp = res.headers?.['content-disposition'];
    const filename = parseFilename(disp, fallbackName);
    const ct = typeof res.headers?.['content-type'] === 'string' ? res.headers['content-type'] : undefined;
    triggerBlobDownload(res.data, filename, ct);
  },
};
