import React, { useState } from "react";
import { Card } from "./buttons";

// ─────────────────────────────────────────────────────────────────────────────
// FORM LAYOUT HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function FormSection({
  title,
  children,
}: {
  title?:   string;
  children: React.ReactNode;
}) {
  return (
    <Card style={{ marginBottom: 12 }}>
      {title && (
        <p style={{
          fontSize:      10,
          fontWeight:    600,
          color:         'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          margin:        '0 0 14px',
          paddingBottom: 10,
          borderBottom:  '1px solid var(--border-subtle)',
        }}>
          {title}
        </p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {children}
      </div>
    </Card>
  );
}

export function FormGrid({
  cols = 2,
  children,
}: {
  cols?:    number;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap:                 12,
    }}>
      {children}
    </div>
  );
}

