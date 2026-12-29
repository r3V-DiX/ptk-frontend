'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Database, Star, Lock, Gem, Crosshair } from 'lucide-react';
import { TS_CANVAS_NODE_STYLES, TS_TYPOGRAPHY } from '../../constants/theme';

export const DatastoreNode = memo(function DatastoreNode({
  data,
  selected,
}: {
  data: any;
  selected?: boolean;
}) {
  const isCrownJewel = Boolean(data.isCrownJewel || data.sensitivity_score >= 4);
  const isChokePoint = Boolean(data.isChokePoint);
  const isInActivePath = Boolean(data.isInActivePath);
  const isLocked = (data.locked_fields || []).length > 0;
  const stack = data.technology_stack || [];

  return (
    <div
      className={`${TS_CANVAS_NODE_STYLES.datastore} relative w-[210px] p-3 transition-all duration-200 ${
        isInActivePath
          ? 'ring-2 ring-[var(--sev-critical)] ring-offset-2 ring-offset-[var(--bg-primary)] shadow-lg'
          : selected
            ? 'ring-2 ring-[var(--sev-medium)] ring-offset-2 ring-offset-[var(--bg-primary)] shadow-md'
            : 'hover:shadow-sm'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--sev-medium)]"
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
          <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] shrink-0">
            <Database className="size-3.5" />
          </div>
          <div className="truncate">
            <span className="text-[13px] font-semibold text-[var(--text-primary)] block truncate" title={data.name}>
              {data.name}
            </span>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block font-medium">
              Datastore
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isCrownJewel && (
            <span
              title="Crown Jewel Asset"
              className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[9.5px] font-bold bg-[var(--sev-critical-subtle)] text-[var(--sev-critical)] border border-[var(--sev-critical-border)]"
            >
              <Gem className="size-3" />
              <span>JEWEL</span>
            </span>
          )}
          {isChokePoint && (
            <span
              title="Choke Point Dominator"
              className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[9.5px] font-bold bg-[var(--sev-high-subtle)] text-[var(--sev-high)] border border-[var(--sev-high-border)]"
            >
              <Crosshair className="size-3" />
            </span>
          )}
          {isLocked && (
            <span title="Locked against scan overwrites" className="text-[var(--text-muted)]">
              <Lock className="size-3.5" />
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] text-[11px]">
        <span className={TS_TYPOGRAPHY.eyebrow}>
          Sensitivity: {data.sensitivity_score}/5
        </span>
        <span className="font-mono text-[10px] text-[var(--text-muted)] truncate max-w-[90px]">
          {stack.length > 0 ? stack.join(', ') : 'SQL'}
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--sev-medium)]"
      />
    </div>
  );
});
