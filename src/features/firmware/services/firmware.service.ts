/**
 * src/features/firmware/services/firmware.service.ts
 *
 * API Service for IoT & Firmware Security Lab.
 */

import { ptkClient as apiClient, getApiBaseUrl } from '@/lib/api/client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';
import type {
  FirmwareAsset,
  FirmwareAudit,
  FirmwareEntropyData,
  FirmwareFinding,
  FirmwareBinaryMitigation,
  FirmwareSBOMPackage,
  FirmwareStats,
  FileTreeNode,
  FileContentResponse,
  HexDumpResponse,
  DisassemblyResponse,
  WorkspaceStatusResponse,
  ChunkedUploadInitRequest,
  ChunkedUploadInitResponse,
  ChunkUploadResponse,
  ChunkedUploadStatusResponse,
  FirmwareAIInsight,
  FirmwareCopilotResponse,
  RemediationSimulationResponse,
} from '../types';
import { validateFirmwareFile } from '../utils/firmwareValidation';

export const firmwareService = {
  /**
   * Fetch overview metrics for the firmware dashboard
   */
  async getStats(): Promise<FirmwareStats> {
    const res = await apiClient.get<FirmwareStats>('/api/v2/firmware/stats');
    return res.data;
  },

  /**
   * List uploaded firmware assets
   */
  async listAssets(params?: { vendor?: string; architecture?: string }): Promise<FirmwareAsset[]> {
    const res = await apiClient.get<FirmwareAsset[]>('/api/v2/firmware/assets', { params });
    return res.data;
  },

  /**
   * Fetch a single firmware asset
   */
  async getAsset(assetId: string): Promise<FirmwareAsset> {
    const res = await apiClient.get<FirmwareAsset>(`/api/v2/firmware/assets/${assetId}`);
    return res.data;
  },

  /**
   * Upload a new firmware image (.bin, .img, .hex, etc.) via direct single-stream
   */
  async uploadFirmware(formData: FormData): Promise<FirmwareAsset> {
    const res = await apiClient.post<FirmwareAsset>('/api/v2/firmware/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  /**
   * Initialize a chunked upload session for large firmware images (up to 4GB+)
   */
  async initChunkedUpload(params: ChunkedUploadInitRequest): Promise<ChunkedUploadInitResponse> {
    const res = await apiClient.post<ChunkedUploadInitResponse>('/api/v2/firmware/upload/chunked/init', params);
    return res.data;
  },

  /**
   * Upload an individual chunk fragment for a chunked upload session
   */
  async uploadChunk(
    uploadId: string,
    chunkIndex: number,
    chunkBlob: Blob,
    onProgress?: (loaded: number, total: number) => void,
    signal?: AbortSignal
  ): Promise<ChunkUploadResponse> {
    const formData = new FormData();
    formData.append('chunk_index', chunkIndex.toString());
    formData.append('file', chunkBlob, `chunk_${chunkIndex}.part`);

    const res = await apiClient.put<ChunkUploadResponse>(
      `/api/v2/firmware/upload/chunked/${uploadId}/chunk`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        signal,
        onUploadProgress: (evt) => {
          if (onProgress && evt.total) {
            onProgress(evt.loaded, evt.total);
          }
        },
      }
    );
    return res.data;
  },

  /**
   * Query status of a chunked upload session
   */
  async getChunkedUploadStatus(uploadId: string): Promise<ChunkedUploadStatusResponse> {
    const res = await apiClient.get<ChunkedUploadStatusResponse>(`/api/v2/firmware/upload/chunked/${uploadId}/status`);
    return res.data;
  },

  /**
   * Finalize a completed chunked upload: merges chunks, registers asset, and launches initial audit
   */
  async finalizeChunkedUpload(uploadId: string, autoAudit: boolean = true): Promise<FirmwareAsset> {
    const res = await apiClient.post<FirmwareAsset>(
      `/api/v2/firmware/upload/chunked/${uploadId}/finalize`,
      { auto_audit: autoAudit },
      { timeout: 120_000 }
    );
    return res.data;
  },

  /**
   * Abort an active chunked upload session and purge temporary chunks from disk
   */
  async abortChunkedUpload(uploadId: string): Promise<{ status: string; upload_id: string }> {
    const res = await apiClient.delete<{ status: string; upload_id: string }>(
      `/api/v2/firmware/upload/chunked/${uploadId}/abort`
    );
    return res.data;
  },

  /**
   * High-level resilient chunked upload workflow with byte-accurate progress tracking,
   * speed estimation, automatic retry on network glitches, and cancellation cleanup.
   */
  async uploadFirmwareChunked(options: {
    file: File;
    vendor?: string;
    deviceModel?: string;
    version?: string;
    architecture?: string;
    autoAudit?: boolean;
    chunkSize?: number;
    onProgress?: (info: {
      percent: number;
      bytesUploaded: number;
      totalBytes: number;
      speedBytesPerSec: number;
      chunkIndex: number;
      totalChunks: number;
      stage: 'init' | 'uploading' | 'finalizing' | 'complete';
    }) => void;
    signal?: AbortSignal;
  }): Promise<FirmwareAsset> {
    const {
      file,
      vendor,
      deviceModel,
      version,
      architecture,
      autoAudit = true,
      chunkSize = 5 * 1024 * 1024, // 5MB chunks
      onProgress,
      signal,
    } = options;

    const validation = validateFirmwareFile(file);
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid firmware file selected.');
    }

    const totalSize = file.size;
    const totalChunks = Math.max(1, Math.ceil(totalSize / chunkSize));

    onProgress?.({
      percent: 0,
      bytesUploaded: 0,
      totalBytes: totalSize,
      speedBytesPerSec: 0,
      chunkIndex: 0,
      totalChunks,
      stage: 'init',
    });

    // 1. Initialize session
    const session = await this.initChunkedUpload({
      filename: file.name,
      total_size: totalSize,
      chunk_size: chunkSize,
      vendor: vendor?.trim() || undefined,
      device_model: deviceModel?.trim() || undefined,
      version: version?.trim() || undefined,
      architecture: architecture && architecture !== 'Auto-Detect' ? architecture : undefined,
      auto_audit: autoAudit,
    });

    const uploadId = session.upload_id;
    let completedBytes = 0;
    const startTime = Date.now();

    try {
      // 2. Upload chunks sequentially with retry mechanism
      for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
        if (signal?.aborted) {
          await this.abortChunkedUpload(uploadId).catch(() => {});
          throw new Error('Upload cancelled by user');
        }

        const start = chunkIdx * chunkSize;
        const end = Math.min(start + chunkSize, totalSize);
        const chunkBlob = file.slice(start, end);
        const thisChunkSize = end - start;

        let attempt = 0;
        const maxAttempts = 3;
        let success = false;
        let lastError: any = null;

        while (attempt < maxAttempts && !success) {
          attempt++;
          try {
            let chunkLoaded = 0;
            await this.uploadChunk(
              uploadId,
              chunkIdx,
              chunkBlob,
              (loaded) => {
                chunkLoaded = Math.min(loaded, thisChunkSize);
                const currentTotalUploaded = completedBytes + chunkLoaded;
                const elapsedSec = (Date.now() - startTime) / 1000;
                const speed = elapsedSec > 0 ? currentTotalUploaded / elapsedSec : 0;
                const pct = Math.min(96, Math.round((currentTotalUploaded / totalSize) * 96));

                onProgress?.({
                  percent: pct,
                  bytesUploaded: currentTotalUploaded,
                  totalBytes: totalSize,
                  speedBytesPerSec: speed,
                  chunkIndex: chunkIdx + 1,
                  totalChunks,
                  stage: 'uploading',
                });
              },
              signal
            );
            success = true;
          } catch (err: any) {
            lastError = err;
            if (signal?.aborted) {
              await this.abortChunkedUpload(uploadId).catch(() => {});
              throw new Error('Upload cancelled by user');
            }
            if (attempt < maxAttempts) {
              // Wait briefly before retrying chunk
              await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
            }
          }
        }

        if (!success) {
          await this.abortChunkedUpload(uploadId).catch(() => {});
          throw (
            lastError ||
            new Error(`Failed to upload chunk ${chunkIdx + 1} of ${totalChunks} after ${maxAttempts} attempts`)
          );
        }

        completedBytes += thisChunkSize;
        const elapsedSec = (Date.now() - startTime) / 1000;
        const speed = elapsedSec > 0 ? completedBytes / elapsedSec : 0;
        const pct = Math.min(96, Math.round((completedBytes / totalSize) * 96));

        onProgress?.({
          percent: pct,
          bytesUploaded: completedBytes,
          totalBytes: totalSize,
          speedBytesPerSec: speed,
          chunkIndex: chunkIdx + 1,
          totalChunks,
          stage: 'uploading',
        });
      }

      // 3. Finalize
      onProgress?.({
        percent: 98,
        bytesUploaded: totalSize,
        totalBytes: totalSize,
        speedBytesPerSec: 0,
        chunkIndex: totalChunks,
        totalChunks,
        stage: 'finalizing',
      });

      const asset = await this.finalizeChunkedUpload(uploadId, autoAudit);

      onProgress?.({
        percent: 100,
        bytesUploaded: totalSize,
        totalBytes: totalSize,
        speedBytesPerSec: 0,
        chunkIndex: totalChunks,
        totalChunks,
        stage: 'complete',
      });

      return asset;
    } catch (err) {
      if (signal?.aborted) {
        await this.abortChunkedUpload(uploadId).catch(() => {});
      }
      throw err;
    }
  },

  /**
   * Delete a firmware asset and purge its file from disk
   */
  async deleteAsset(assetId: string): Promise<{ status: string; asset_id: string }> {
    const res = await apiClient.delete<{ status: string; asset_id: string }>(`/api/v2/firmware/assets/${assetId}`);
    return res.data;
  },

  /**
   * Launch a new security audit for an asset
   */
  async launchAudit(assetId: string, profile: string = 'deep'): Promise<FirmwareAudit> {
    const res = await apiClient.post<FirmwareAudit>(
      `/api/v2/firmware/assets/${assetId}/audits`,
      { profile },
      { timeout: 60_000 }
    );
    return res.data;
  },

  /**
   * List all audits for the organization
   */
  async listAudits(params?: { asset_id?: string; status?: string }): Promise<FirmwareAudit[]> {
    const res = await apiClient.get<FirmwareAudit[]>('/api/v2/firmware/audits', { params });
    return res.data;
  },

  /**
   * Fetch audit status & summary
   */
  async getAudit(auditId: string): Promise<FirmwareAudit> {
    const res = await apiClient.get<FirmwareAudit>(`/api/v2/firmware/audits/${auditId}`);
    return res.data;
  },

  getAuditStreamUrl(auditId: string): string {
    const baseUrl = getApiBaseUrl();
    const token = sessionStore.getBearerToken();
    const orgId = sessionStore.getActiveOrgId() || orgStore.getOrgId();
    const params = new URLSearchParams();
    if (token) params.set('token', token);
    if (orgId && orgId !== 'personal') params.set('org_id', orgId);
    const qs = params.toString();
    return `${baseUrl}/api/v2/firmware/audits/${auditId}/stream${qs ? `?${qs}` : ''}`;
  },

  /**
   * Fetch Shannon block entropy curve data points
   */
  async getEntropy(auditId: string): Promise<FirmwareEntropyData> {
    const res = await apiClient.get<FirmwareEntropyData>(`/api/v2/firmware/audits/${auditId}/entropy`);
    return res.data;
  },

  /**
   * Fetch findings discovered during audit
   */
  async getFindings(auditId: string, params?: { severity?: string; category?: string }): Promise<FirmwareFinding[]> {
    const res = await apiClient.get<FirmwareFinding[]>(`/api/v2/firmware/audits/${auditId}/findings`, { params });
    return res.data;
  },

  /**
   * Fetch ELF binary exploit mitigations (checksec)
   */
  async getMitigations(auditId: string): Promise<FirmwareBinaryMitigation[]> {
    const res = await apiClient.get<FirmwareBinaryMitigation[]>(`/api/v2/firmware/audits/${auditId}/mitigations`);
    return res.data;
  },

  /**
   * Fetch Software Bill of Materials (SBOM) packages
   */
  async getSbom(auditId: string): Promise<FirmwareSBOMPackage[]> {
    const res = await apiClient.get<FirmwareSBOMPackage[]>(`/api/v2/firmware/audits/${auditId}/sbom`);
    return res.data;
  },

  /**
   * Fetch hierarchical directory tree structure of the extracted firmware rootfs
   */
  async getFilesystemTree(auditId: string): Promise<FileTreeNode[]> {
    const res = await apiClient.get<FileTreeNode[]>(`/api/v2/firmware/audits/${auditId}/tree`);
    return res.data;
  },

  /**
   * Read inline text or script content with traversal protection
   */
  async getFileContent(auditId: string, path: string): Promise<FileContentResponse> {
    const res = await apiClient.get<FileContentResponse>(`/api/v2/firmware/audits/${auditId}/file`, {
      params: { path },
    });
    return res.data;
  },

  /**
   * Read chunked hex dump for binary or raw inspection with byte offsets
   */
  async getFileHex(
    auditId: string,
    path: string,
    offset: number = 0,
    length: number = 4096
  ): Promise<HexDumpResponse> {
    const res = await apiClient.get<HexDumpResponse>(`/api/v2/firmware/audits/${auditId}/file/hex`, {
      params: { path, offset, length },
    });
    return res.data;
  },

  /**
   * Read disassembled machine instructions for ELF binaries
   */
  async getFileDisassembly(
    auditId: string,
    path: string,
    offset: number = 0,
    limit: number = 200
  ): Promise<DisassemblyResponse> {
    const res = await apiClient.get<DisassemblyResponse>(`/api/v2/firmware/audits/${auditId}/file/disassembly`, {
      params: { path, offset, limit },
    });
    return res.data;
  },

  /**
   * Download an individual raw binary or file from rootfs
   */
  async downloadFile(auditId: string, path: string, filename?: string): Promise<void> {
    const res = await apiClient.get(`/api/v2/firmware/audits/${auditId}/download-file`, {
      params: { path },
      responseType: 'blob',
    });
    const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename || path.split('/').pop() || 'firmware_file.bin';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 30_000);
  },

  /**
   * Download complete rootfs compressed bundle (.tar.gz)
   */
  async downloadRootfs(auditId: string): Promise<void> {
    const res = await apiClient.get(`/api/v2/firmware/audits/${auditId}/download-rootfs`, {
      responseType: 'blob',
      timeout: 120_000,
    });
    const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: 'application/gzip' });
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `rootfs_${auditId.slice(-8)}.tar.gz`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 30_000);
  },

  /**
   * Query workspace status and retention TTL
   */
  async getWorkspaceStatus(auditId: string): Promise<WorkspaceStatusResponse> {
    const res = await apiClient.get<WorkspaceStatusResponse>(`/api/v2/firmware/audits/${auditId}/workspace-status`);
    return res.data;
  },

  /**
   * Download or preview audit reports & SBOM exports (HTML, CycloneDX, SPDX)
   */
  async downloadReport(auditId: string, format: 'html' | 'cyclonedx' | 'spdx'): Promise<void> {
    const res = await apiClient.get(`/api/v2/firmware/audits/${auditId}/report/${format}`, {
      responseType: 'blob',
      timeout: 60_000,
    });

    const isHtml = format === 'html';
    const contentType = isHtml ? 'text/html' : 'application/json';
    const extension = isHtml ? 'html' : 'json';
    const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: contentType });
    const blobUrl = window.URL.createObjectURL(blob);

    if (isHtml) {
      window.open(blobUrl, '_blank', 'noopener');
    } else {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `firmware_audit_${auditId.slice(-8)}_${format}.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
    }, 30_000);
  },

  /**
   * Download a complete audit deliverable bundle containing executive HTML report,
   * CycloneDX 1.5 JSON, SPDX 2.3 JSON, and compliance evaluation matrix as a ZIP archive.
   */
  async downloadReportBundle(auditId: string, filename?: string): Promise<void> {
    const res = await apiClient.get(`/api/v2/firmware/audits/${auditId}/report/bundle`, {
      responseType: 'blob',
      timeout: 90_000,
    });
    const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: 'application/zip' });
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename || `firmware_audit_${auditId.slice(-8)}_bundle.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
    }, 30_000);
  },

  /**
   * Fetch dynamic, clause-level regulatory compliance evaluation for an audit
   */
  async getCompliance(auditId: string): Promise<any> {
    const res = await apiClient.get(`/api/v2/firmware/audits/${auditId}/compliance`);
    return res.data;
  },

  /**
   * Fetch organization-wide compliance overview across all firmware assets
   */
  async getComplianceOverview(): Promise<any> {
    const res = await apiClient.get('/api/v2/firmware/compliance/overview');
    return res.data;
  },

  /**
   * Fetch Claude Bedrock AI security intelligence, compound attack chains, and remediation blueprint
   */
  async getAIInsights(auditId: string): Promise<FirmwareAIInsight> {
    const res = await apiClient.get<FirmwareAIInsight>(`/api/v2/firmware/audits/${auditId}/ai/insights`);
    return res.data;
  },

  /**
   * Force re-synthesis of AI intelligence and attack chains using Claude Bedrock
   */
  async regenerateAIInsights(auditId: string): Promise<FirmwareAIInsight> {
    const res = await apiClient.post<FirmwareAIInsight>(
      `/api/v2/firmware/audits/${auditId}/ai/generate`,
      null,
      { params: { force: true } }
    );
    return res.data;
  },

  /**
   * Interactive firmware copilot chat query
   */
  async askCopilot(
    auditId: string,
    question: string,
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<FirmwareCopilotResponse> {
    const res = await apiClient.post<FirmwareCopilotResponse>(`/api/v2/firmware/audits/${auditId}/ai/chat`, {
      question,
      history,
    });
    return res.data;
  },

  /**
   * Simulate remediation score boost and grade progression
   */
  async simulateRemediation(
    auditId: string,
    resolvedRemediationIds: string[]
  ): Promise<RemediationSimulationResponse> {
    const res = await apiClient.post<RemediationSimulationResponse>(
      `/api/v2/firmware/audits/${auditId}/simulate-score`,
      { resolved_remediation_ids: resolvedRemediationIds }
    );
    return res.data;
  },
};


