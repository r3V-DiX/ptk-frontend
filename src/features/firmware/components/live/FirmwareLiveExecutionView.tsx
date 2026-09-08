'use client';

import React, { useEffect, useState, useMemo } from 'react';
import type { FirmwareAudit } from '../../types';
import { ExecutionStatusHeader } from './ExecutionStatusHeader';
import { ExecutionStagePipeline } from './ExecutionStagePipeline';
import { ExecutionTelemetryConsole } from './ExecutionTelemetryConsole';

export interface FirmwareLiveExecutionViewProps {
  audit: FirmwareAudit | null;
  isStreaming?: boolean;
  connectionMode?: 'ws' | 'sse' | 'polling' | 'idle';
  onRefresh?: () => void;
}

export function FirmwareLiveExecutionView({
  audit,
  isStreaming = false,
  connectionMode = 'ws',
}: FirmwareLiveExecutionViewProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Live timer for elapsed time
  useEffect(() => {
    if (!audit?.started_at || audit?.status === 'completed' || audit?.status === 'failed') {
      return;
    }
    const startTime = new Date(audit.started_at).getTime();
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
      setElapsedSeconds(elapsed);
    }, 500);

    return () => clearInterval(interval);
  }, [audit?.started_at, audit?.status]);

  const progress = audit?.progress_percentage ?? 15;
  const currentStageName = audit?.current_stage ?? 'Initializing Execution Pipeline...';
  const rawLogs = useMemo(() => audit?.execution_logs ?? [], [audit?.execution_logs]);

  // Extract micro-telemetry insights from logs
  const telemetryInsights = useMemo(() => {
    let filesFound = 0;
    let sha256Preview = '';
    let secretsFound = audit?.secrets_count ?? 0;
    let mitigationsFound = audit?.binary_mitigations_pass_rate ?? 0;
    let cvesFound = audit?.total_cves ?? 0;

    for (const log of rawLogs) {
      const msg = log.message;
      if (msg.includes('Extracted') && msg.includes('files')) {
        const match = msg.match(/Extracted\s+([\d,]+)\s+files/i);
        if (match) filesFound = parseInt(match[1].replace(/,/g, ''), 10);
      }
      if (msg.includes('SHA-256:') || msg.includes('SHA256:')) {
        const match = msg.match(/SHA-?256:\s*([a-fA-F0-9]{8})/i);
        if (match) sha256Preview = match[1];
      }
      if (msg.includes('secrets discovered') || msg.includes('secret findings')) {
        const match = msg.match(/(\d+)\s+secret/i);
        if (match) secretsFound = Math.max(secretsFound, parseInt(match[1], 10));
      }
    }

    return {
      filesFound,
      sha256Preview,
      secretsFound,
      mitigationsFound,
      cvesFound,
    };
  }, [rawLogs, audit?.secrets_count, audit?.binary_mitigations_pass_rate, audit?.total_cves]);

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      <ExecutionStatusHeader
        audit={audit}
        isStreaming={isStreaming}
        elapsedSeconds={elapsedSeconds}
        progress={progress}
        currentStageName={currentStageName}
        connectionMode={connectionMode}
      />

      <ExecutionStagePipeline
        audit={audit}
        progress={progress}
        telemetryInsights={telemetryInsights}
      />

      <ExecutionTelemetryConsole logs={rawLogs} auditId={audit?.id} />
    </div>
  );
}

export default FirmwareLiveExecutionView;
