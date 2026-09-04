/**
 * src/features/firmware/hooks/useFirmware.ts
 *
 * React hooks for data fetching, live audit polling, and mutations in the Firmware Lab.
 */

import { useState, useEffect, useCallback } from 'react';
import { firmwareService } from '../services/firmware.service';
import type {
  FirmwareAsset,
  FirmwareAudit,
  FirmwareEntropyData,
  FirmwareFinding,
  FirmwareBinaryMitigation,
  FirmwareSBOMPackage,
  FirmwareStats,
} from '../types';

export function useFirmwareStats() {
  const [stats, setStats] = useState<FirmwareStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const data = await firmwareService.getStats();
      setStats(data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, error, refetch: fetchStats };
}

export function useFirmwareAssets(filters?: { vendor?: string; architecture?: string }) {
  const [assets, setAssets] = useState<FirmwareAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      const data = await firmwareService.listAssets(filters);
      setAssets(data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load firmware assets');
    } finally {
      setLoading(false);
    }
  }, [filters?.vendor, filters?.architecture]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  return { assets, loading, error, refetch: fetchAssets };
}

export function useFirmwareAudit(auditId?: string, options: { poll: boolean } = { poll: true }) {
  const [audit, setAudit] = useState<FirmwareAudit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAudit = useCallback(async () => {
    if (!auditId) return;
    try {
      const data = await firmwareService.getAudit(auditId);
      setAudit(data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load audit');
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  // Live polling while in progress
  useEffect(() => {
    if (!options.poll || !auditId) return;
    if (audit?.status === 'completed' || audit?.status === 'failed' || audit?.status === 'cancelled') {
      return;
    }

    const timer = setInterval(() => {
      fetchAudit();
    }, 2500);

    return () => clearInterval(timer);
  }, [options.poll, auditId, audit?.status, fetchAudit]);

  return { audit, loading, error, refetch: fetchAudit };
}

export function useFirmwareEntropy(auditId?: string) {
  const [entropy, setEntropy] = useState<FirmwareEntropyData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchEntropy = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      const data = await firmwareService.getEntropy(auditId);
      setEntropy(data);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchEntropy();
  }, [fetchEntropy]);

  return { entropy, loading, refetch: fetchEntropy };
}

export function useFirmwareFindings(auditId?: string) {
  const [findings, setFindings] = useState<FirmwareFinding[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFindings = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      const data = await firmwareService.getFindings(auditId);
      setFindings(data);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchFindings();
  }, [fetchFindings]);

  return { findings, loading, refetch: fetchFindings };
}

export function useFirmwareMitigations(auditId?: string) {
  const [mitigations, setMitigations] = useState<FirmwareBinaryMitigation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMitigations = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      const data = await firmwareService.getMitigations(auditId);
      setMitigations(data);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchMitigations();
  }, [fetchMitigations]);

  return { mitigations, loading, refetch: fetchMitigations };
}

export function useFirmwareSbom(auditId?: string) {
  const [sbom, setSbom] = useState<FirmwareSBOMPackage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSbom = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      const data = await firmwareService.getSbom(auditId);
      setSbom(data);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchSbom();
  }, [fetchSbom]);

  return { sbom, loading, refetch: fetchSbom };
}

export function useFirmwareFilesystemTree(auditId?: string) {
  const [tree, setTree] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTree = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      const data = await firmwareService.getFilesystemTree(auditId);
      setTree(data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load filesystem tree');
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  return { tree, loading, error, refetch: fetchTree };
}

export function useFirmwareFileContent(auditId?: string, filePath?: string) {
  const [fileData, setFileData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContent = useCallback(async () => {
    if (!auditId || !filePath) {
      setFileData(null);
      return;
    }
    try {
      setLoading(true);
      const data = await firmwareService.getFileContent(auditId, filePath);
      setFileData(data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to read file content');
      setFileData(null);
    } finally {
      setLoading(false);
    }
  }, [auditId, filePath]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  return { fileData, loading, error, refetch: fetchContent };
}

export function useFirmwareWorkspaceStatus(auditId?: string) {
  const [status, setStatus] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      const data = await firmwareService.getWorkspaceStatus(auditId);
      setStatus(data);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  return { status, loading, refetch: fetchStatus };
}


