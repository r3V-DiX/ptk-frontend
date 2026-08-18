'use client';

import React from 'react';
import { Check } from '@phosphor-icons/react';
import { SevBadge } from '../EngagementBadges';

export default function ReportFindingRow({
  finding,
  index,
  included,
  onToggle,
}: {
  finding: any;
  index: number;
  included: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: "flex", alignItems: "flex-start", gap: 10,
        padding: "9px 12px", borderRadius: 6, cursor: "pointer",
        background: included ? "var(--accent-subtle)" : "transparent",
        border: `1px solid ${included ? "var(--accent-border)" : "var(--border-default)"}`,
        marginBottom: 6, transition: "all 0.12s",
      }}
    >
      <div style={{
        width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${included ? "var(--accent-primary)" : "var(--border-strong)"}`,
        background: included ? "var(--accent-primary)" : "transparent", flexShrink: 0, marginTop: 1,
        display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.12s",
      }}>
        {included && <Check size={10} color="var(--text-inverse)" />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
          <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>#{index}</span>
          <SevBadge sev={finding.severity} />
        </div>
        <div style={{ fontSize: 11, color: included ? "var(--text-primary)" : "var(--text-secondary)", lineHeight: 1.4, fontWeight: 500 }}>
          {finding.title}
        </div>
      </div>
    </div>
  );
}
