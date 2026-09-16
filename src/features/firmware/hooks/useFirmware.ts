/**
 * src/features/firmware/hooks/useFirmware.ts
 *
 * React hooks for data fetching, live audit polling, and mutations in the Firmware Lab.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from '@/contexts/websocket-context';
import { logger } from '@/lib/utils/logger';
import { extractApiError } from '@/lib/utils/api-error';
import { firmwareService } from '../services/firmware.service';
import type {
  FirmwareAsset,
  FirmwareAudit,
  FirmwareEntropyData,
  FirmwareFinding,
  FirmwareBinaryMitigation,
  FirmwareSBOMPackage,
  FirmwareStats,
  FirmwareAIInsight,
  FileContentResponse,
  HexDumpResponse,
  DisassemblyResponse,
  WorkspaceStatusResponse,
} from '../types';

export function useFirmwareStats() {
  const [stats, setStats] = useState<FirmwareStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getStats();
      setStats(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to load firmware stats.'));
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
      setError(null);
      const data = await firmwareService.listAssets(filters);
      setAssets(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to load firmware assets.'));
    } finally {
      setLoading(false);
    }
  }, [filters?.vendor, filters?.architecture]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  return { assets, loading, error, refetch: fetchAssets };
}

export function useFirmwareAudit(auditId?: string, options: { poll?: boolean; stream?: boolean } = { poll: true, stream: true }) {
  const [audit, setAudit] = useState<FirmwareAudit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [connectionMode, setConnectionMode] = useState<'ws' | 'sse' | 'polling' | 'idle'>('idle');

  const { subscribe, isConnected } = useWebSocket();

  const fetchAudit = useCallback(async () => {
    if (!auditId) return;
    try {
      const data = await firmwareService.getAudit(auditId);
      setAudit(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to load firmware audit.'));
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  // Real-Time Telemetry: WebSocket (Primary) -> SSE (Secondary Fallback) -> Polling (Final Fallback)
  useEffect(() => {
    if (!auditId) return;
    const isTerminal = audit?.status === 'completed' || audit?.status === 'failed' || audit?.status === 'cancelled';
    if (isTerminal) {
      setIsStreaming(false);
      setConnectionMode('idle');
      return;
    }

    if (options.stream === false) {
      return;
    }

    let eventSource: EventSource | null = null;
    let fallbackTimer: NodeJS.Timeout | null = null;
    let unsubWs: (() => void) | null = null;

    const startPollingFallback = () => {
      setConnectionMode('polling');
      if (options.poll === false || fallbackTimer) return;
      fallbackTimer = setInterval(() => {
        fetchAudit();
      }, 2500);
    };

    const startSseFallback = () => {
      try {
        setConnectionMode('sse');
        const streamUrl = firmwareService.getAuditStreamUrl(auditId);
        eventSource = new EventSource(streamUrl, { withCredentials: true });

        eventSource.onopen = () => {
          setIsStreaming(true);
          if (fallbackTimer) {
            clearInterval(fallbackTimer);
            fallbackTimer = null;
          }
        };

        eventSource.addEventListener('snapshot', (event: MessageEvent) => {
          try {
            const snapshot = JSON.parse(event.data);
            setAudit((prev) => (prev ? { ...prev, ...snapshot } : snapshot));
          } catch (err) {
            logger.warn('[Firmware] Failed to parse SSE snapshot frame', { auditId, err });
          }
        });

        eventSource.addEventListener('stage_change', (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            setAudit((prev) => (prev ? { ...prev, ...data } : prev));
          } catch (err) {
            logger.warn('[Firmware] Failed to parse SSE stage_change frame', { auditId, err });
          }
        });

        eventSource.addEventListener('log', (event: MessageEvent) => {
          try {
            const logEntry = JSON.parse(event.data);
            setAudit((prev) => {
              if (!prev) return prev;
              const existingLogs = prev.execution_logs || [];
              return {
                ...prev,
                execution_logs: [...existingLogs, logEntry],
              };
            });
          } catch (err) {
            logger.warn('[Firmware] Failed to parse SSE log frame', { auditId, err });
          }
        });

        eventSource.addEventListener('completed', (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            setAudit((prev) => (prev ? { ...prev, ...data, status: 'completed' } : prev));
          } catch (err) {
            logger.warn('[Firmware] Failed to parse SSE completed frame, fetching audit via REST', { auditId, err });
            fetchAudit();
          }
          setIsStreaming(false);
          eventSource?.close();
        });

        eventSource.addEventListener('failed', (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            setAudit((prev) => (prev ? { ...prev, ...data, status: 'failed' } : prev));
          } catch (err) {
            logger.warn('[Firmware] Failed to parse SSE failed frame, fetching audit via REST', { auditId, err });
            fetchAudit();
          }
          setIsStreaming(false);
          eventSource?.close();
        });

        eventSource.onerror = (err) => {
          logger.warn('[Firmware] SSE connection failed, falling back to REST polling', { auditId, err });
          setIsStreaming(false);
          eventSource?.close();
          startPollingFallback();
        };
      } catch (err) {
        logger.warn('[Firmware] Failed to initialize SSE stream, falling back to REST polling', { auditId, err });
        setIsStreaming(false);
        startPollingFallback();
      }
    };

    // 1. If WebSocket is connected, subscribe to firmware channel
    if (isConnected) {
      setConnectionMode('ws');
      setIsStreaming(true);
      unsubWs = subscribe(`firmware:${auditId}`, (payload: any) => {
        if (!payload) return;
        // Support both direct payloads and ws_manager wrapped notifications {event: "notification", data: {event: ...}}
        const rawData = payload.data !== undefined ? payload.data : payload;
        const eventName = (typeof rawData === 'object' && rawData?.event) ? rawData.event : payload.event;
        const data = (typeof rawData === 'object' && rawData?.data !== undefined) ? rawData.data : rawData;

        if (eventName === 'stage_change') {
          setAudit((prev) => (prev ? { ...prev, ...data } : prev));
        } else if (eventName === 'log') {
          setAudit((prev) => {
            if (!prev) return prev;
            const existingLogs = prev.execution_logs || [];
            return {
              ...prev,
              execution_logs: [...existingLogs, data],
            };
          });
        } else if (eventName === 'completed') {
          setAudit((prev) => (prev ? { ...prev, ...data, status: 'completed' } : prev));
          setIsStreaming(false);
          fetchAudit();
        } else if (eventName === 'failed' || eventName === 'cancelled') {
          setAudit((prev) => (prev ? { ...prev, ...data, status: eventName } : prev));
          setIsStreaming(false);
          fetchAudit();
        } else if (eventName === 'snapshot') {
          setAudit((prev) => (prev ? { ...prev, ...data } : data));
        }
      });
    } else {
      // 2. WebSocket not active/supported; fall back to SSE
      startSseFallback();
    }

    return () => {
      setIsStreaming(false);
      if (unsubWs) {
        unsubWs();
      }
      if (eventSource) {
        eventSource.close();
      }
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
      }
    };
  }, [auditId, audit?.status, options.stream, options.poll, isConnected, subscribe, fetchAudit]);

  return { audit, loading, error, isStreaming, connectionMode, refetch: fetchAudit };
}

export function useFirmwareEntropy(auditId?: string) {
  const [entropy, setEntropy] = useState<FirmwareEntropyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntropy = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getEntropy(auditId);
      setEntropy(data);
      setError(null);
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to load entropy analysis.');
      setError(msg);
      logger.warn('[Firmware] Failed to load entropy data', { auditId, err });
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchEntropy();
  }, [fetchEntropy]);

  return { entropy, loading, error, refetch: fetchEntropy };
}

export function useFirmwareFindings(auditId?: string) {
  const [findings, setFindings] = useState<FirmwareFinding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFindings = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getFindings(auditId);
      setFindings(data);
      setError(null);
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to load firmware findings.');
      setError(msg);
      logger.warn('[Firmware] Failed to load findings data', { auditId, err });
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchFindings();
  }, [fetchFindings]);

  return { findings, loading, error, refetch: fetchFindings };
}

export function useFirmwareMitigations(auditId?: string) {
  const [mitigations, setMitigations] = useState<FirmwareBinaryMitigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMitigations = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getMitigations(auditId);
      setMitigations(data);
      setError(null);
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to load binary mitigations.');
      setError(msg);
      logger.warn('[Firmware] Failed to load mitigations data', { auditId, err });
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchMitigations();
  }, [fetchMitigations]);

  return { mitigations, loading, error, refetch: fetchMitigations };
}

export function useFirmwareSbom(auditId?: string) {
  const [sbom, setSbom] = useState<FirmwareSBOMPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSbom = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getSbom(auditId);
      setSbom(data);
      setError(null);
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to load software bill of materials (SBOM).');
      setError(msg);
      logger.warn('[Firmware] Failed to load SBOM data', { auditId, err });
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchSbom();
  }, [fetchSbom]);

  return { sbom, loading, error, refetch: fetchSbom };
}

export function useFirmwareFilesystemTree(auditId?: string) {
  const [tree, setTree] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTree = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getFilesystemTree(auditId);
      setTree(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to load filesystem tree.'));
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
  const [fileData, setFileData] = useState<FileContentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContent = useCallback(async () => {
    if (!auditId || !filePath) {
      setFileData(null);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getFileContent(auditId, filePath);
      setFileData(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to read file content.'));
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

export function useFirmwareFileHex(
  auditId?: string,
  filePath?: string,
  offset: number = 0,
  length: number = 4096
) {
  const [hexData, setHexData] = useState<HexDumpResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHex = useCallback(
    async (customOffset?: number, customLength?: number) => {
      if (!auditId || !filePath) {
        setHexData(null);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const curOffset = customOffset !== undefined ? customOffset : offset;
        const curLength = customLength !== undefined ? customLength : length;
        const data = await firmwareService.getFileHex(auditId, filePath, curOffset, curLength);
        setHexData(data);
        setError(null);
      } catch (err: unknown) {
        setError(extractApiError(err, 'Failed to read hex dump.'));
        setHexData(null);
      } finally {
        setLoading(false);
      }
    },
    [auditId, filePath, offset, length]
  );

  useEffect(() => {
    fetchHex();
  }, [fetchHex]);

  return { hexData, loading, error, fetchHex, refetch: fetchHex };
}

export function useFirmwareFileDisassembly(
  auditId?: string,
  filePath?: string,
  offset: number = 0,
  limit: number = 200
) {
  const [disasmData, setDisasmData] = useState<DisassemblyResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDisassembly = useCallback(
    async (customOffset?: number, customLimit?: number) => {
      if (!auditId || !filePath) {
        setDisasmData(null);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const curOffset = customOffset !== undefined ? customOffset : offset;
        const curLimit = customLimit !== undefined ? customLimit : limit;
        const data = await firmwareService.getFileDisassembly(auditId, filePath, curOffset, curLimit);
        setDisasmData(data);
        setError(null);
      } catch (err: unknown) {
        setError(extractApiError(err, 'Failed to disassemble file.'));
        setDisasmData(null);
      } finally {
        setLoading(false);
      }
    },
    [auditId, filePath, offset, limit]
  );

  useEffect(() => {
    fetchDisassembly();
  }, [fetchDisassembly]);

  return { disasmData, loading, error, fetchDisassembly, refetch: fetchDisassembly };
}

export function useFirmwareWorkspaceStatus(auditId?: string) {
  const [status, setStatus] = useState<WorkspaceStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    if (!auditId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getWorkspaceStatus(auditId);
      setStatus(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to load workspace status.'));
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  return { status, loading, error, refetch: fetchStatus };
}

export function useFirmwareAIInsights(auditId?: string, enabled = true) {
  const [insights, setInsights] = useState<FirmwareAIInsight | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = useCallback(async () => {
    if (!auditId || !enabled) return;
    try {
      setLoading(true);
      setError(null);
      const data = await firmwareService.getAIInsights(auditId);
      setInsights(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to load AI insights.'));
    } finally {
      setLoading(false);
    }
  }, [auditId, enabled]);

  const regenerate = useCallback(async () => {
    if (!auditId) return;
    try {
      setRegenerating(true);
      setError(null);
      const data = await firmwareService.regenerateAIInsights(auditId);
      setInsights(data);
      setError(null);
    } catch (err: unknown) {
      setError(extractApiError(err, 'Failed to regenerate AI insights.'));
    } finally {
      setRegenerating(false);
    }
  }, [auditId]);

  useEffect(() => {
    if (enabled) {
      fetchInsights();
    }
  }, [fetchInsights, enabled]);

  return {
    insights,
    loading,
    regenerating,
    error,
    refetch: fetchInsights,
    regenerate,
  };
}



