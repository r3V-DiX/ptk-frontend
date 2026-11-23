// src/components/scans/ScanStatusBadge.tsx
// Single source of truth for ALL scan status badges across Pentoolkit.
// NEVER recreate scan status styling inline — always use this component.

import React from "react";

export type ScanStatus =
  | "queued"
  | "initializing"
  | "running"
  | "merging"
  | "cancelling"
  | "completed"
  | "done"
  | "failed"
  | "error"
  | "cancelled"
  | "timeout"
  | "pending"
  | "paused";

interface ScanStatusBadgeProps {
  status: ScanStatus | string;
  showDot?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; border: string; text: string; dot: string; pulse?: boolean }
> = {
  queued: {
    label:  "Queued",
    bg:     "var(--status-neutral-bg)",
    border: "var(--border-default)",
    text:   "var(--status-neutral)",
    dot:    "var(--status-neutral)",
  },
  initializing: {
    label:  "Initializing",
    bg:     "var(--status-neutral-bg)",
    border: "var(--border-default)",
    text:   "var(--status-neutral)",
    dot:    "var(--status-neutral)",
    pulse:  true,
  },
  running: {
    label:  "Running",
    bg:     "var(--status-success-bg)",
    border: "var(--success-border)",
    text:   "var(--status-success)",
    dot:    "var(--status-success)",
    pulse:  true,
  },
  merging: {
    label:  "Consolidating",
    bg:     "rgba(147, 51, 234, 0.12)",
    border: "rgba(147, 51, 234, 0.3)",
    text:   "#c084fc",
    dot:    "#a855f7",
    pulse:  true,
  },
  cancelling: {
    label:  "Cancelling",
    bg:     "var(--status-neutral-bg)",
    border: "var(--border-default)",
    text:   "var(--text-secondary)",
    dot:    "var(--text-secondary)",
  },
  pending: {
    label:  "Pending",
    bg:     "var(--status-neutral-bg)",
    border: "var(--border-default)",
    text:   "var(--status-neutral)",
    dot:    "var(--status-neutral)",
  },
  done: {
    label:  "Completed",
    bg:     "var(--status-success-bg)",
    border: "var(--success-border)",
    text:   "var(--status-success)",
    dot:    "var(--status-success)",
  },
  completed: {
    label:  "Completed",
    bg:     "var(--status-success-bg)",
    border: "var(--success-border)",
    text:   "var(--status-success)",
    dot:    "var(--status-success)",
  },
  failed: {
    label:  "Failed",
    bg:     "var(--status-error-bg)",
    border: "var(--danger-border)",
    text:   "var(--status-error)",
    dot:    "var(--status-error)",
  },
  error: {
    label:  "Error",
    bg:     "var(--status-error-bg)",
    border: "var(--danger-border)",
    text:   "var(--status-error)",
    dot:    "var(--status-error)",
  },
  cancelled: {
    label:  "Cancelled",
    bg:     "var(--status-neutral-bg)",
    border: "var(--border-default)",
    text:   "var(--text-muted)",
    dot:    "var(--text-muted)",
  },
  timeout: {
    label:  "Timeout",
    bg:     "var(--status-warning-bg)",
    border: "var(--warning-border)",
    text:   "var(--status-warning)",
    dot:    "var(--status-warning)",
  },
  paused: {
    label:  "Paused",
    bg:     "var(--status-neutral-bg)",
    border: "var(--border-default)",
    text:   "var(--text-secondary)",
    dot:    "var(--text-secondary)",
  },
};

function normalizeStatus(value: string): string {
  const lower = value.toLowerCase();
  return lower in STATUS_CONFIG ? lower : "queued";
}

export function ScanStatusBadge({
  status,
  showDot = true,
  size = "md",
  className = "",
}: ScanStatusBadgeProps) {
  const key    = normalizeStatus(status);
  const config = STATUS_CONFIG[key];

  const padding  = size === "sm" ? "2px 7px" : "3px 9px";
  const fontSize = size === "sm" ? "var(--text-xs)" : "var(--text-sm)";
  const dotSize  = size === "sm" ? "5px" : "6px";

  return (
    <span
      className={className}
      style={{
        display:    "inline-flex",
        alignItems: "center",
        gap:        "5px",
        padding,
        fontSize,
        fontWeight: "var(--font-medium)" as React.CSSProperties["fontWeight"],
        fontFamily: "var(--font-sans)",
        lineHeight: 1,
        color:      config.text,
        background: config.bg,
        border:     `1px solid ${config.border}`,
        borderRadius: "var(--radius-pill)",
        whiteSpace: "nowrap",
      }}
    >
      {showDot && (
        <span
          className={config.pulse ? "scan-pulse" : undefined}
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

export default ScanStatusBadge;
