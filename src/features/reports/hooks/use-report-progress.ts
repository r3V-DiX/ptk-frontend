/**
 * src/features/reports/hooks/use-report-progress.ts
 *
 * React hook for consuming the real-time report generation progress SSE stream.
 *
 * When `active` is true, opens a connection to GET /api/v2/scans/{id}/report-progress
 * and streams progress events until the report is done, failed, or the component unmounts.
 *
 * Falls back gracefully when SSE is unavailable — the existing `useReportStatus` polling
 * hook continues to handle delivery in that case.
 */

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  streamReportProgress,
  type ReportProgressEvent,
} from '../services/reports.service';

export type ReportProgressStage =
  | 'idle'
  | 'queued'
  | 'validating'
  | 'snapshot'
  | 'rendering'
  | 'uploading'
  | 'done'
  | 'failed'
  | 'none';

export interface UseReportProgressResult {
  /** Current pipeline stage label */
  stage: ReportProgressStage;
  /** 0–100 completion percentage */
  percent: number;
  /** Human-readable status message from the server */
  message: string;
  /** True while a stream is open and receiving events */
  isStreaming: boolean;
  /** Non-null when an error occurred (stream unavailable or render failure) */
  streamError: string | null;
  /** Reset all state back to idle — call after successful download */
  reset: () => void;
}

export function useReportProgress(
  scanId: string | undefined | null,
  /** Set to true when report generation has been triggered */
  active: boolean
): UseReportProgressResult {
  const [stage, setStage]           = useState<ReportProgressStage>('idle');
  const [percent, setPercent]       = useState(0);
  const [message, setMessage]       = useState('');
  const [isStreaming, setStreaming]  = useState(false);
  const [streamError, setError]     = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    setStage('idle');
    setPercent(0);
    setMessage('');
    setStreaming(false);
    setError(null);
  }, []);

  useEffect(() => {
    if (!active || !scanId) return;

    // Abort any in-flight stream before starting a new one
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStage('queued');
    setPercent(0);
    setMessage('Waiting for report worker...');
    setStreaming(true);
    setError(null);

    streamReportProgress(
      scanId,
      {
        onProgress: (event: ReportProgressEvent) => {
          setStage(event.stage as ReportProgressStage);
          setPercent(event.percent ?? 0);
          setMessage(event.message ?? '');
        },
        onDone: () => {
          setStage('done');
          setPercent(100);
          setMessage('Report ready to download.');
          setStreaming(false);
        },
        onError: (msg: string) => {
          // Only set error when SSE actually failed (not abort)
          if (!controller.signal.aborted) {
            setError(msg);
            setStreaming(false);
          }
        },
      },
      controller.signal
    );

    return () => {
      controller.abort();
      abortRef.current = null;
    };
  }, [scanId, active]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return { stage, percent, message, isStreaming, streamError, reset };
}
