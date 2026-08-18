'use client';

import React from 'react';
import { Check } from '@phosphor-icons/react';
import type { Engagement } from '@/features/engagements/services/engagements.service';
import { SEV } from '../types';
import { SevBadge } from '../EngagementBadges';

export default function ReportStructurePreview({
  engagement,
  findings,
  included,
  counts,
}: {
  engagement: Engagement;
  findings: any[];
  included: Set<string>;
  counts: Record<string, number>;
}) {
  const includedFindings = findings.filter(f => included.has(f.id));
  const total = includedFindings.length;

  const sections = [
    "Cover Page", "Table of Contents", "Engagement Policy",
    "Executive Summary", "Application Details", "Purpose",
    "Plan of Action", "Penetration Testing Approach",
    "Current Vulnerability Statistics", "Identified Vulnerabilities",
    `Details of Each Vulnerability (${total})`, "Tools Used",
  ];

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      {/* Mock cover */}
      <div style={{
        background: "linear-gradient(135deg, var(--bg-primary) 0%, var(--accent-secondary) 100%)",
        borderRadius: 12, padding: "40px 36px", marginBottom: 24,
        border: "1px solid var(--border-default)",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            width: 52, height: 52, borderRadius: 12,
            background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px", fontSize: 18, fontWeight: 900, color: "var(--accent-primary)",
          }}>PT</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: "var(--text-inverse)", marginBottom: 6 }}>
            Penetration Testing Report
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent-primary-text)", marginBottom: 8 }}>
            {engagement.report_title || engagement.name}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            {String(engagement.start_date || "—")} – {String(engagement.end_date || "—")}
          </div>
        </div>

        {/* Severity pills */}
        <div style={{ display: "flex", gap: 8, marginTop: 24, justifyContent: "center", flexWrap: "wrap" }}>
          {(["critical","high","medium","low","info"] as const).filter(s => (counts[s] ?? 0) > 0).map(s => (
            <div key={s} style={{
              background: SEV[s].bg, color: SEV[s].color,
              padding: "4px 12px", borderRadius: 6, fontSize: 12, fontWeight: 700,
            }}>
              {counts[s]} {s.charAt(0).toUpperCase() + s.slice(1)}
            </div>
          ))}
        </div>
      </div>

      {/* Section list */}
      <div style={{
        background: "var(--bg-card)", border: "1px solid var(--border-default)",
        borderRadius: 10, overflow: "hidden", marginBottom: 20,
      }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-default)" }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Report Structure — {sections.length} Sections
          </p>
        </div>
        {sections.map((s, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "10px 16px", borderBottom: i < sections.length - 1 ? "1px solid var(--border-default)" : "none",
          }}>
            <span style={{
              fontSize: 10, fontWeight: 800, color: "var(--accent-primary)",
              background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
              padding: "2px 7px", borderRadius: 3, minWidth: 26, textAlign: "center",
            }}>{i + 1}</span>
            <span style={{ fontSize: 12, color: "var(--text-primary)" }}>{s}</span>
            <Check size={12} color="var(--status-success)" style={{ marginLeft: "auto" }} />
          </div>
        ))}
      </div>

      {/* Finding preview */}
      {includedFindings.length > 0 && (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 10, overflow: "hidden" }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-default)" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Included Findings ({includedFindings.length})
            </p>
          </div>
          {includedFindings.slice(0, 8).map((f, i) => (
            <div key={f.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 16px", borderBottom: i < Math.min(8, includedFindings.length) - 1 ? "1px solid var(--border-default)" : "none",
            }}>
              <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)", minWidth: 22 }}>#{i + 1}</span>
              <SevBadge sev={f.severity} />
              <span style={{ fontSize: 11, color: "var(--text-primary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {f.title}
              </span>
            </div>
          ))}
          {includedFindings.length > 8 && (
            <div style={{ padding: "9px 16px", fontSize: 11, color: "var(--text-muted)", textAlign: "center" }}>
              + {includedFindings.length - 8} more findings
            </div>
          )}
        </div>
      )}
    </div>
  );
}
