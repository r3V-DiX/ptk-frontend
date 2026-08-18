export const SEV = {
  critical: { color: "var(--sev-critical)", bg: "var(--sev-critical-bg)", border: "var(--sev-critical-border)", label: "Critical" },
  high:     { color: "var(--sev-high)",     bg: "var(--sev-high-bg)",     border: "var(--sev-high-border)",     label: "High"     },
  medium:   { color: "var(--sev-medium)",   bg: "var(--sev-medium-bg)",   border: "var(--sev-medium-border)",   label: "Medium"   },
  low:      { color: "var(--sev-low)",      bg: "var(--sev-low-bg)",      border: "var(--sev-low-border)",      label: "Low"      },
  info:     { color: "var(--sev-info)",     bg: "var(--sev-info-bg)",     border: "var(--sev-info-border)",     label: "Info"     },
} as const;

export const STATUS_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  scoping:   { color: "var(--status-scoping-color)",   bg: "var(--status-scoping-bg)",   border: "var(--status-scoping-border)"   },
  active:    { color: "var(--status-active-color)",    bg: "var(--status-active-bg)",    border: "var(--status-active-border)"    },
  review:    { color: "var(--status-review-color)",    bg: "var(--status-review-bg)",    border: "var(--status-review-border)"    },
  delivered: { color: "var(--status-delivered-color)", bg: "var(--status-delivered-bg)", border: "var(--status-delivered-border)" },
  archived:  { color: "var(--status-archived-color)", bg: "var(--status-archived-bg)",  border: "var(--status-archived-border)"  },
};

export const TYPE_LABELS: Record<string, string> = {
  pentest:                "Penetration Test",
  vulnerability_assessment: "Vulnerability Assessment",
  red_team:               "Red Team",
  code_review:            "Code Review",
  bug_bounty:             "Bug Bounty",
};

export interface ManualFinding {
  id: string;
  title: string;
  severity: string;
  status: string;
  target?: string;
  owasp_category?: string;
  cwe_id?: string;
  created_at: string;
}
