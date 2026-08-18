'use client';

import React from 'react';
import { Sparkle as Sparkles, Check } from '@phosphor-icons/react';
import { Spinner } from '../EngagementBadges';

export default function ReportExecSummaryEditor({
  value,
  onChange,
  onDraft,
  onSave,
  drafting,
  saving,
  saved,
}: {
  value: string;
  onChange: (v: string) => void;
  onDraft: () => void;
  onSave: () => void;
  drafting: boolean;
  saving: boolean;
  saved: boolean;
}) {
  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-primary)", marginBottom: 4 }}>Executive Summary</h2>
        <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
          Write for a C-level audience — no jargon, focus on business risk and priorities.
        </p>
      </div>

      <div style={{
        background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
        borderRadius: 8, padding: "12px 16px", marginBottom: 16,
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <Sparkles size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
        <p style={{ fontSize: 11, color: "var(--text-secondary)", margin: 0 }}>
          Click <strong style={{ color: "var(--accent-primary)" }}>Draft with AI</strong> to generate a summary from your findings, then edit it here.
        </p>
      </div>

      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={16}
        placeholder="Write or generate an executive summary for this engagement…"
        style={{
          width: "100%", padding: "14px 16px", borderRadius: 8,
          border: "1px solid var(--border-default)", background: "var(--bg-card)",
          color: "var(--text-primary)", fontSize: 13, lineHeight: 1.7,
          resize: "vertical", outline: "none", fontFamily: "inherit",
          boxSizing: "border-box",
        }}
        onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
        onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
      />

      <div style={{ display: "flex", gap: 10, marginTop: 12, justifyContent: "flex-end" }}>
        <button
          type="button"
          onClick={onDraft}
          disabled={drafting}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "9px 18px", borderRadius: 6, cursor: "pointer",
            border: "1px solid var(--accent-border)",
            background: "var(--accent-subtle)", color: "var(--accent-primary)",
            fontSize: 12, fontWeight: 600,
          }}
        >
          {drafting ? <Spinner size={13} /> : <Sparkles size={13} />}
          {drafting ? "Drafting…" : "Draft with AI"}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "9px 20px", borderRadius: 6, cursor: "pointer",
            border: "none",
            background: saved ? "var(--status-success)" : "var(--accent-primary)",
            color: "var(--text-inverse)", fontSize: 12, fontWeight: 700,
            minWidth: 100, justifyContent: "center",
          }}
        >
          {saving ? <Spinner size={13} color="var(--text-inverse)" /> : saved ? <Check size={13} /> : null}
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}
