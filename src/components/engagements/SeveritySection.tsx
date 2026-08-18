'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CaretDown as ChevronDown, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { SEV, type ManualFinding } from './types';

export default function SeveritySection({
  sev,
  findings,
  onRefresh,
}: {
  sev: string;
  findings: ManualFinding[];
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(true);
  if (findings.length === 0) return null;
  const s = SEV[sev as keyof typeof SEV] ?? SEV.info;

  return (
    <div style={{ border: "1px solid var(--border-default)", borderRadius: 8, overflow: "hidden", marginBottom: 6 }}>
      {/* Section header */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          width: "100%", padding: "9px 14px", background: "var(--bg-elevated)", border: "none",
          cursor: "pointer", display: "flex", alignItems: "center", gap: 8, textAlign: "left",
          borderBottom: open ? "1px solid var(--border-default)" : "none",
        }}
      >
        {open
          ? <ChevronDown size={13} color="var(--text-muted)" />
          : <ChevronRight size={13} color="var(--text-muted)" />}
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
        <span style={{ fontSize: 11, fontWeight: 700, color: s.color, textTransform: "uppercase", letterSpacing: "0.07em" }}>
          {s.label}
        </span>
        <span style={{
          fontSize: 11, fontWeight: 600, color: s.color,
          background: s.bg, border: `1px solid ${s.border}`,
          padding: "0px 6px", borderRadius: 10,
        }}>
          {findings.length}
        </span>
      </button>

      {open && (
        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <thead>
            <tr style={{ background: "var(--bg-elevated)" }}>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)" }}>Title</th>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 160 }}>Endpoint</th>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 90 }}>OWASP</th>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 80 }}>Status</th>
              <th style={{ padding: "6px 14px", textAlign: "right", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 60 }}></th>
            </tr>
          </thead>
          <tbody>
            {findings.map((f, i) => (
              <tr
                key={f.id}
                style={{ borderBottom: i < findings.length - 1 ? "1px solid var(--border-default)" : "none", transition: "background 0.1s", cursor: "default" }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <td style={{ padding: "10px 14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <span style={{ fontSize: 13, color: "var(--text-primary)", fontWeight: 500 }}>
                    {f.title}
                  </span>
                </td>
                <td style={{ padding: "10px 14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                    {f.target ?? "—"}
                  </span>
                </td>
                <td style={{ padding: "10px 14px" }}>
                  {f.owasp_category
                    ? <span style={{ fontSize: 10, padding: "2px 6px", borderRadius: 3, background: "var(--accent-subtle)", color: "var(--accent-primary)", border: "1px solid var(--accent-border)", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{f.owasp_category}</span>
                    : <span style={{ fontSize: 11, color: "var(--text-muted)" }}>—</span>
                  }
                </td>
                <td style={{ padding: "10px 14px" }}>
                  <span style={{
                    fontSize: 11, fontWeight: 600,
                    color: f.status === "open" ? "var(--sev-critical)" : f.status === "fixed" ? "var(--status-success)" : "var(--text-muted)",
                  }}>
                    {f.status.replace("_", " ")}
                  </span>
                </td>
                <td style={{ padding: "10px 14px", textAlign: "right" }}>
                  <Link href={`/dashboard/manual-findings/${f.id}`}
                    style={{ fontSize: 11, color: "var(--accent-primary)", textDecoration: "none", fontWeight: 600, whiteSpace: "nowrap" }}>
                    Edit →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
