'use client';

import React from 'react';
import { Check } from '@phosphor-icons/react';
import { Spinner } from '../EngagementBadges';

export default function ReportFormatButton({
  label,
  icon,
  loading,
  done,
  disabled,
  onClick,
  variant = "default",
}: {
  label: string;
  icon: React.ReactNode;
  loading?: boolean;
  done?: boolean;
  disabled?: boolean;
  onClick: () => void;
  variant?: "default" | "primary";
}) {
  const isPrimary = variant === "primary";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "10px 16px", borderRadius: 7, cursor: disabled || loading ? "not-allowed" : "pointer",
        border: `1px solid ${done ? "var(--status-success)" : isPrimary ? "var(--accent-primary)" : "var(--border-default)"}`,
        background: done ? "var(--status-success-bg)" : isPrimary ? "var(--accent-subtle)" : "var(--bg-card)",
        color: done ? "var(--status-success)" : isPrimary ? "var(--accent-primary)" : "var(--text-secondary)",
        fontSize: 12, fontWeight: 600, width: "100%",
        opacity: disabled ? 0.5 : 1, transition: "all 0.15s",
      }}
    >
      {loading ? <Spinner size={13} /> : done ? <Check size={13} /> : icon}
      <span>{loading ? "Generating…" : done ? "Ready to Download" : label}</span>
    </button>
  );
}
