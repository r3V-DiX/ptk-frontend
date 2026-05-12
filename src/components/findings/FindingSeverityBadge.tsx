// src/components/findings/FindingSeverityBadge.tsx
// Single source of truth for ALL severity badges across Pentoolkit.
// NEVER recreate severity styling inline — always use this component.

import React from "react";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

interface FindingSeverityBadgeProps {
  severity: Severity | string;
  showDot?: boolean;   // default true — shows colored dot before label
  size?: "sm" | "md";  // sm = compact for tables, md = default
  className?: string;
}

const SEVERITY_CONFIG: Record<
  Severity,
  { label: string; bg: string; border: string; text: string; dot: string }
> = {
  critical: {
    label: "Critical",
    bg:     "var(--sev-critical-bg)",
    border: "var(--sev-critical-border)",
    text:   "var(--sev-critical-text)",
    dot:    "var(--sev-critical-dot)",
  },
  high: {
    label: "High",
    bg:     "var(--sev-high-bg)",
    border: "var(--sev-high-border)",
    text:   "var(--sev-high-text)",
    dot:    "var(--sev-high-dot)",
  },
  medium: {
    label: "Medium",
    bg:     "var(--sev-medium-bg)",
    border: "var(--sev-medium-border)",
    text:   "var(--sev-medium-text)",
    dot:    "var(--sev-medium-dot)",
  },
  low: {
    label: "Low",
    bg:     "var(--sev-low-bg)",
    border: "var(--sev-low-border)",
    text:   "var(--sev-low-text)",
    dot:    "var(--sev-low-dot)",
  },
  info: {
    label: "Info",
    bg:     "var(--sev-info-bg)",
    border: "var(--sev-info-border)",
    text:   "var(--sev-info-text)",
    dot:    "var(--sev-info-dot)",
  },
};

// Normalize incoming severity strings (handles uppercase from API)
function normalizeSeverity(value: string): Severity {
  const lower = value.toLowerCase() as Severity;
  return lower in SEVERITY_CONFIG ? lower : "info";
}

export function FindingSeverityBadge({
  severity,
  showDot = true,
  size = "md",
  className = "",
}: FindingSeverityBadgeProps) {
  const key = normalizeSeverity(severity);
  const config = SEVERITY_CONFIG[key];

  const padding  = size === "sm" ? "2px 7px" : "3px 9px";
  const fontSize = size === "sm" ? "var(--text-xs)" : "var(--text-sm)";
  const dotSize  = size === "sm" ? "5px" : "6px";

  return (
    <span
      className={className}
      style={{
        display:       "inline-flex",
        alignItems:    "center",
        gap:           "5px",
        padding,
        fontSize,
        fontWeight:    "var(--font-medium)" as React.CSSProperties["fontWeight"],
        fontFamily:    "var(--font-sans)",
        lineHeight:    1,
        color:         config.text,
        background:    config.bg,
        border:        `1px solid ${config.border}`,
        borderRadius:  "var(--radius-pill)",
        whiteSpace:    "nowrap",
        letterSpacing: "0.01em",
      }}
    >
      {showDot && (
        <span
          style={{
            width:        dotSize,
            height:       dotSize,
            borderRadius: "50%",
            background:   config.dot,
            flexShrink:   0,
          }}
        />
      )}
      {config.label}
    </span>
  );
}

// Convenience: just the colored dot (for use in table row indicators)
export function SeverityDot({
  severity,
  size = 8,
}: {
  severity: Severity | string;
  size?: number;
}) {
  const key = normalizeSeverity(severity);
  const config = SEVERITY_CONFIG[key];
  return (
    <span
      style={{
        display:      "inline-block",
        width:        size,
        height:       size,
        borderRadius: "50%",
        background:   config.dot,
        flexShrink:   0,
      }}
    />
  );
}

export default FindingSeverityBadge;
