'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Globe } from 'lucide-react';
import { TS_CANVAS_NODE_STYLES, TS_TYPOGRAPHY } from '../../constants/theme';

export const ExternalEntityNode = memo(function ExternalEntityNode({
  data,
  selected,
}: {
  data: any;
  selected?: boolean;
}) {
  return (
    <div
      className={`${TS_CANVAS_NODE_STYLES.external_entity} relative w-[200px] p-3 transition-all duration-200 ${
        selected ? 'ring-2 ring-[var(--sev-critical)] ring-offset-2 ring-offset-[var(--bg-primary)] shadow-md' : 'hover:shadow-sm'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--sev-critical)]"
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

      <div className="flex items-center gap-2 mb-1.5">
        <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] shrink-0">
          <Globe className="size-3.5" />
        </div>
        <div className="truncate">
          <span className="text-[13px] font-semibold text-[var(--text-primary)] block truncate" title={data.name}>
            {data.name}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block font-medium">
            Untrusted Origin
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] text-[11px]">
        <span className={TS_TYPOGRAPHY.eyebrow}>
          Public Internet
        </span>
        <span className="text-[10px] font-mono text-[var(--sev-critical-text)]">
          Zero Trust
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!size-2.5 !border-2 !border-[var(--bg-card)] !bg-[var(--sev-critical)]"
      />
    </div>
  );
});
