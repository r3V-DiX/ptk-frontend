'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { ShieldCheck, Lock, Crosshair } from 'lucide-react';
import { TS_CANVAS_NODE_STYLES, TS_TYPOGRAPHY } from '../../constants/theme';

export const GatewayNode = memo(function GatewayNode({
  data,
  selected,
}: {
  data: any;
  selected?: boolean;
}) {
  const isLocked = (data.locked_fields || []).length > 0;
  const isChokePoint = Boolean(data.isChokePoint);
  const isInActivePath = Boolean(data.isInActivePath);
  const provenance = data.provenance || 'scan_verified';
  const freshness = data.freshness_status;
  const ageDays = data.evidence_age_days;
  const confidence =
    data.effective_confidence !== undefined
      ? Math.round(data.effective_confidence * 100)
      : data.confidence !== undefined
        ? Math.round(data.confidence * 100)
        : provenance === 'scan_verified'
          ? 95
          : 80;

  const renderProvenanceBadge = () => {
    if (provenance === 'scan_verified') {
      if (freshness === 'expired') {
        return (
          <span
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--sev-high)] bg-[var(--sev-high-subtle)] px-1.5 py-0.5 rounded border border-[var(--sev-high-border)]"
            title={`Evidence Expired (${ageDays ?? 30}d old) · Decayed to ${confidence}%`}
          >
            <span className="size-1.5 rounded-full bg-[var(--sev-high)]" />
            Expired · {ageDays ?? 30}d
          </span>
        );
      }
      if (freshness === 'stale') {
        return (
          <span
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--sev-medium)] bg-[var(--sev-medium-subtle)] px-1.5 py-0.5 rounded border border-[var(--sev-medium-border)]"
            title={`Evidence Stale (${ageDays}d old) · Decayed to ${confidence}%`}
          >
            <span className="size-1.5 rounded-full bg-[var(--sev-medium)]" />
            Stale · {ageDays}d
          </span>
        );
      }
      return (
        <span
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] px-1.5 py-0.5 rounded"
          title={`Scan Verified · ${confidence}% confidence`}
        >
          <span className="size-1.5 rounded-full bg-[var(--accent-primary)]" />
          {confidence}% Verified
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-muted)] bg-[var(--bg-elevated)] px-1.5 py-0.5 rounded"
        title={`Inferred · ${confidence}% confidence`}
      >
        {confidence}% Inferred
      </span>
    );
  };

  return (
    <div
      className={`${TS_CANVAS_NODE_STYLES.gateway} relative w-[210px] p-3 transition-all duration-200 ${
        isInActivePath
          ? 'ring-2 ring-[var(--sev-critical)] ring-offset-2 ring-offset-[var(--bg-primary)] shadow-lg'
          : selected
            ? 'ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-primary)] shadow-md'
            : 'hover:shadow-sm'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--accent-primary)]"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!size-2 !bg-[var(--accent-primary)] !border-[var(--bg-card)] !border-2 opacity-60 hover:opacity-100 transition-opacity"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!size-2 !bg-[var(--accent-primary)] !border-[var(--bg-card)] !border-2 opacity-60 hover:opacity-100 transition-opacity"
      />

      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--accent-primary-text)] shrink-0">
            <ShieldCheck className="size-3.5" />
          </div>
          <div className="truncate">
            <span className="text-[13px] font-semibold text-[var(--text-primary)] block truncate" title={data.name}>
              {data.name}
            </span>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block font-medium">
              Edge Gateway
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isChokePoint && (
            <span
              title="Choke Point Dominator"
              className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[9.5px] font-bold bg-[var(--sev-high-subtle)] text-[var(--sev-high)] border border-[var(--sev-high-border)]"
            >
              <Crosshair className="size-3" />
              <span>CHOKE</span>
            </span>
          )}
          {isLocked && (
            <span title="Locked against scan overwrites" className="shrink-0 text-[var(--text-muted)]">
              <Lock className="size-3.5" />
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] text-[11px]">
        {renderProvenanceBadge()}
        <span className="text-[10px] font-mono text-[var(--status-success)]">
          Ingress Active
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--accent-primary)]"
      />
    </div>
  );
});
