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

  useEffect(() => {
    if (!auditId) return;
    let mounted = true;
    firmwareService.getEntropy(auditId)
      .then(data => {
        if (mounted) setEntropy(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [auditId]);

  return { entropy, loading };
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

  useEffect(() => {
    if (!auditId) return;
    let mounted = true;
    firmwareService.getMitigations(auditId)
      .then(data => {
        if (mounted) setMitigations(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [auditId]);

  return { mitigations, loading };
}

export function useFirmwareSbom(auditId?: string) {
  const [sbom, setSbom] = useState<FirmwareSBOMPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auditId) return;
    let mounted = true;
    firmwareService.getSbom(auditId)
      .then(data => {
        if (mounted) setSbom(data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [auditId]);

  return { sbom, loading };
}
