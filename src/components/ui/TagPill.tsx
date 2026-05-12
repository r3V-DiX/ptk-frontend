// Path: src/components/ui/TagPill.tsx
// Shared primitive — used in targets/[id]/page.tsx, targets/page.tsx

import React from 'react';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

interface TagPillProps {
  tag: string;
}

export default function TagPill({ tag }: TagPillProps) {
  return (
    <span
      style={{
        ...mono,
        fontSize:        10,
        padding:         '2px 8px',
        borderRadius:    2,
        color:           'var(--accent)',
        backgroundColor: 'var(--accent-dim)',
        border:          '1px solid var(--accent-border)',
        whiteSpace:      'nowrap',
        flexShrink:      0,
      }}
    >
      {tag}
    </span>
  );
}