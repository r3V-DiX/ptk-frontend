/**
 * src/features/firmware/services/firmware.service.ts
 *
 * API Service for IoT & Firmware Security Lab.
 */

import { ptkClient as apiClient } from '@/lib/api/client';
import type {
  FirmwareAsset,
  FirmwareAudit,
  FirmwareEntropyData,
  FirmwareFinding,
  FirmwareBinaryMitigation,
  FirmwareSBOMPackage,
  FirmwareStats,
  FirmwareComplianceMatrix,
  ComplianceOverview,
} from '../types';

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
   * Upload a new firmware image (.bin, .img, .hex, etc.)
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
   * Initialize a resumable chunked upload session for large firmware images (4GB+)
   */
  async initChunkedUpload(params: {
    filename: string;
    total_size: number;
    chunk_size?: number;
    vendor?: string;
    device_model?: string;
    version?: string;
    architecture?: string;
    auto_audit?: boolean;
  }): Promise<{
    upload_id: string;
    chunk_size: number;
    total_chunks: number;
    total_size: number;
    expires_at: string;
  }> {
    const res = await apiClient.post('/api/v2/firmware/upload/chunked/init', params);
    return res.data;
  },

  /**
   * Upload an individual chunk part
   */
  async uploadChunk(
    uploadId: string,
    chunkIndex: number,
    chunkBlob: Blob,
    chunkHash?: string
  ): Promise<{
    upload_id: string;
    chunk_index: number;
    chunk_size: number;
    uploaded_chunks_count: number;
    total_chunks: number;
    progress_percentage: number;
    chunk_sha256: string;
  }> {
    const formData = new FormData();
    formData.append('chunk_index', chunkIndex.toString());
    if (chunkHash) {
      formData.append('chunk_hash', chunkHash);
    }
    formData.append('file', chunkBlob, `chunk_${chunkIndex}.part`);

    const res = await apiClient.put(`/api/v2/firmware/upload/chunked/${uploadId}/chunk`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  /**
   * Query chunked upload status for resumption
   */
  async getChunkedUploadStatus(uploadId: string): Promise<{
    upload_id: string;
    filename: string;
    total_size: number;
    received_bytes: number;
    chunk_size: number;
    total_chunks: number;
    uploaded_chunks: number[];
    missing_chunks: number[];
    is_complete: boolean;
    expires_at: string;
  }> {
    const res = await apiClient.get(`/api/v2/firmware/upload/chunked/${uploadId}/status`);
    return res.data;
  },

  /**
   * Finalize chunked upload and trigger binary assembly & audit
   */
  async finalizeChunkedUpload(uploadId: string, autoAudit: boolean = true): Promise<FirmwareAsset> {
    const res = await apiClient.post<FirmwareAsset>(
      `/api/v2/firmware/upload/chunked/${uploadId}/finalize`,
      { auto_audit: autoAudit }
    );
    return res.data;
  },

  /**
   * Abort chunked upload session and purge temporary chunks
   */
  async abortChunkedUpload(uploadId: string): Promise<{ status: string; upload_id: string }> {
    const res = await apiClient.delete(`/api/v2/firmware/upload/chunked/${uploadId}`);
    return res.data;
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
   * Fetch real-time compliance evaluation for a specific firmware audit
   */
  async getAuditCompliance(auditId: string): Promise<FirmwareComplianceMatrix> {
    const res = await apiClient.get<FirmwareComplianceMatrix>(`/api/v2/firmware/audits/${auditId}/compliance`);
    return res.data;
  },

  /**
   * Fetch organization-wide compliance posture across all firmware assets
   */
  async getComplianceOverview(): Promise<ComplianceOverview> {
    const res = await apiClient.get<ComplianceOverview>('/api/v2/firmware/compliance/overview');
    return res.data;
  },
};


