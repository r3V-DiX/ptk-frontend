'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Server, Lock, AlertCircle } from 'lucide-react';
import { TS_CANVAS_NODE_STYLES, TS_TYPOGRAPHY } from '../../constants/theme';

export const ProcessNode = memo(function ProcessNode({
  data,
  selected,
}: {
  data: any;
  selected?: boolean;
}) {
  const routes = data.clustered_endpoint_keys || [];
  const isLocked = (data.locked_fields || []).length > 0;
  const isUnauth = data.has_unauthenticated_routes;

  return (
    <div
      className={`${TS_CANVAS_NODE_STYLES.process} relative w-[210px] p-3 transition-all duration-200 ${
        selected ? 'ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-primary)] shadow-md' : 'hover:shadow-sm'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--accent-primary)]"
      />

      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] shrink-0">
            <Server className="size-3.5" />
          </div>
          <div className="truncate">
            <span className="text-[13px] font-semibold text-[var(--text-primary)] block truncate" title={data.name}>
              {data.name}
            </span>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block font-medium">
              Process
            </span>
          </div>
        </div>

        {isLocked && (
          <span title="Locked against scan overwrites" className="shrink-0 text-[var(--text-muted)]">
            <Lock className="size-3.5" />
          </span>
        )}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] text-[11px]">
        <span className={TS_TYPOGRAPHY.eyebrow}>
          {data.provenance || 'inferred'}
        </span>
        <div className="flex items-center gap-1.5">
          {isUnauth && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--sev-high)]" title="Contains unauthenticated endpoints">
              <AlertCircle className="size-3" /> Public
            </span>
          )}
          <span className={`${TS_TYPOGRAPHY.monoMetric} text-[11px] font-medium`}>
            {routes.length} routes
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--accent-primary)]"
      />
    </div>
  );
});
