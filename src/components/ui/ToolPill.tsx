// Path: src/components/ui/ToolPill.tsx
// Shared primitive — used in dashboard/page.tsx, targets/[id]/page.tsx,
// scans/[id]/page.tsx, scans/page.tsx

import React from 'react';
import { getTool, getToolDisplayName, TOOLS } from '@/lib/config/tools';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

interface ToolPillProps {
  name: string;
}

export default function ToolPill({ name }: ToolPillProps) {
  const tool = getTool(name, TOOLS);
  const c     = tool?.color ?? 'var(--text-muted)';
  const label = getToolDisplayName(name, TOOLS);
  return (
    <span
      style={{
        ...mono,
        fontSize:        9,
        padding:         '2px 6px',
        borderRadius:    2,
        color:           c,
        backgroundColor: `${c}15`,
        border:          `1px solid ${c}30`,
        whiteSpace:      'nowrap',
        flexShrink:      0,
      }}
    >
      {label}
    </span>
  );
}
