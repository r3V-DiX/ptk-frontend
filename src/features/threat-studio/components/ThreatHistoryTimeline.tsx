'use client';

import React, { useState } from 'react';
import { History, ChevronDown, ChevronRight, Loader2, AlertCircle, Calendar } from 'lucide-react';
import { useThreatHistory } from '../api/useThreatModels';
import { timeAgo } from '../utils/formatters';

interface ThreatHistoryTimelineProps {
  modelId: string;
  threatId: string;
}

export function ThreatHistoryTimeline({ modelId, threatId }: ThreatHistoryTimelineProps) {
  const [expanded, setExpanded] = useState(false);
  const { data, isLoading, isError, refetch } = useThreatHistory(modelId, expanded ? threatId : null);
  const items = data?.items ?? [];

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5">
          <History className="size-3.5 text-[var(--accent-primary-text)]" />
          Status History
        </span>
        {expanded ? <ChevronDown className="size-3.5 text-[var(--text-muted)]" /> : <ChevronRight className="size-3.5 text-[var(--text-muted)]" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-1 border-t border-[var(--border-subtle)] space-y-2">
          {isLoading && (
            <div className="flex items-center gap-2 py-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="size-3.5 animate-spin" /> Loading history...
            </div>
          )}

          {isError && (
            <div className="flex items-center justify-between gap-2 py-1.5 text-xs text-[var(--sev-critical-text)]">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="size-3.5 shrink-0" /> Failed to load history
              </span>
              <button type="button" onClick={() => refetch()} className="underline cursor-pointer">
                Retry
              </button>
            </div>
          )}

          {!isLoading && !isError && items.length === 0 && (
            <p className="text-[11px] text-[var(--text-muted)] py-1">No state transitions recorded yet.</p>
          )}

          {!isLoading && !isError && items.length > 0 && (
            <ul className="space-y-2">
              {items.map((item, idx) => (
                <li key={`${item.set_at ?? idx}-${item.state}`} className="text-[11px] border-l-2 border-[var(--border-strong)] pl-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[var(--text-primary)] capitalize">
                      {item.state.replace(/_/g, ' ')}
                    </span>
                    {item.set_at && (
                      <span className="text-[10px] text-[var(--text-muted)]">{timeAgo(item.set_at)}</span>
                    )}
                  </div>
                  {item.reason && (
                    <p className="text-[var(--text-secondary)] break-words line-clamp-3">{item.reason}</p>
                  )}
                  {item.expires_at && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--sev-medium-text)]">
                      <Calendar className="size-3" /> Expires {item.expires_at.slice(0, 10)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
