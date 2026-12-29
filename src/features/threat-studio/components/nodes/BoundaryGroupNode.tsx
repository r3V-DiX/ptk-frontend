'use client';

import React, { memo } from 'react';
import { Shield, Globe, Database, Layers, Cpu } from 'lucide-react';

export const BoundaryGroupNode = memo(function BoundaryGroupNode({
  data,
}: {
  data: any;
}) {
  const boundaryType = String(data.boundary_type || 'vpc').toLowerCase();

  // Distinct border & tinting depending on boundary security classification
  let borderColor = 'border-[var(--border-strong)]';
  let badgeBg = 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]';
  let IconComponent = Layers;

  if (boundaryType === 'dmz' || boundaryType === 'internet' || boundaryType === 'public') {
    borderColor = 'border-[var(--accent-primary)]/45';
    badgeBg = 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]';
    IconComponent = boundaryType === 'internet' || boundaryType === 'public' ? Globe : Shield;
  } else if (
    boundaryType === 'data_tier' ||
    boundaryType === 'datastore' ||
    boundaryType === 'database'
  ) {
    borderColor = 'border-[var(--sev-medium)]/45';
    badgeBg = 'bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] border-[var(--sev-medium-border)]';
    IconComponent = Database;
  } else if (
    boundaryType === 'device' ||
    boundaryType === 'firmware' ||
    boundaryType === 'hardware'
  ) {
    borderColor = 'border-purple-500/40';
    badgeBg = 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30';
    IconComponent = Cpu;
  } else {
    // VPC / App Tier / Corporate LAN / Internal
    borderColor = 'border-[var(--border-strong)]';
    badgeBg = 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]';
    IconComponent = Layers;
  }

  const width = data.bounds?.width || 360;
  const height = data.bounds?.height || 480;

  return (
    <div
      className={`pointer-events-none relative rounded-2xl border-2 border-dashed ${borderColor} bg-[var(--bg-card)]/10 backdrop-blur-[1px] transition-colors`}
      style={{
        width,
        height,
      }}
    >
      <div
        className={`pointer-events-auto absolute -top-3.5 left-4 flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-semibold shadow-xs select-none ${badgeBg}`}
        title={`Trust Boundary: ${data.name} (${data.boundary_type})`}
      >
        <IconComponent className="size-3.5 shrink-0" />
        <span className="font-mono tracking-wide text-[10.5px] uppercase font-bold whitespace-nowrap">
          {data.name}
        </span>
      </div>
    </div>
  );
});
