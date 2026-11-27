'use client';

import React, { memo } from 'react';
import { Shield } from 'lucide-react';
import { TS_TYPOGRAPHY } from '../../constants/theme';

export const BoundaryGroupNode = memo(function BoundaryGroupNode({
  data,
}: {
  data: any;
}) {
  const boundaryType = data.boundary_type || 'vpc';
  const borderColor =
    boundaryType === 'dmz'
      ? 'border-[var(--accent-primary)]/40'
      : boundaryType === 'data_tier'
        ? 'border-[var(--sev-medium)]/40'
        : 'border-[var(--border-strong)]';

  const badgeBg =
    boundaryType === 'dmz'
      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
      : boundaryType === 'data_tier'
        ? 'bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] border-[var(--sev-medium-border)]'
        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]';

  return (
    <div
      className={`pointer-events-none relative rounded-2xl border-2 border-dashed ${borderColor} bg-[var(--bg-card)]/10 backdrop-blur-[1px]`}
      style={{
        width: data.bounds?.width || 360,
        height: data.bounds?.height || 420,
      }}
    >
      <div className={`absolute -top-3 left-4 flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs ${badgeBg}`}>
        <Shield className="size-3" />
        <span className={TS_TYPOGRAPHY.eyebrow}>{data.name}</span>
      </div>
    </div>
  );
});
