'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Trash as Trash2,
  CaretDown as ChevronDown,
  X,
  Tag,
  Buildings as Building2,
  Calendar,
} from '@phosphor-icons/react';
import type { Engagement } from '@/features/engagements/services/engagements.service';
import type { Client } from '@/features/client/services/clients.service';
import { StatusBadge } from './EngagementBadges';
import { TYPE_LABELS } from './types';

const inputStyle: React.CSSProperties = {
  width: "100%", border: "1px solid var(--border-default)", borderRadius: 6,
  padding: "7px 11px", fontSize: 13, color: "var(--text-primary)", background: "var(--bg-card)",
  outline: "none", boxSizing: "border-box", transition: "border-color 0.12s",
};

export default function EngagementHeaderCard({
  engagement,
  client,
  id,
  onUpdateStatus,
  onOpenDelete,
}: {
  engagement: Engagement;
  client: Client | null;
  id: string;
  onUpdateStatus: (status: string) => Promise<void>;
  onOpenDelete: () => void;
}) {
  const [editingStatus, setEditingStatus] = useState(false);

  return (
    <div style={{
      backgroundColor: "var(--bg-card)", border: "1px solid var(--border-default)",
      borderRadius: 10, marginBottom: 20, overflow: "hidden",
    }}>
      <div style={{ height: 3, background: "var(--accent-primary)", width: "100%" }} />
      <div style={{ padding: "20px 22px" }}>
        {/* Row 1 — Title + Report Builder */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.025em", lineHeight: 1.2 }}>
            {engagement.name}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <Link
              href={`/dashboard/engagements/${id}/report`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", background: "var(--bg-elevated)", border: "1px solid var(--border-default)", borderRadius: 6, color: "var(--text-secondary)", fontSize: 12, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap", transition: "all 0.12s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}
            >
              <FileText size={13} />
              Report Builder
            </Link>
            <button
              type="button"
              onClick={onOpenDelete}
              title="Delete engagement"
              style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "8px 12px", background: "transparent", border: "1px solid var(--border-default)", borderRadius: 6, color: "var(--text-muted)", fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.12s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--sev-high-border)"; (e.currentTarget as HTMLElement).style.color = "var(--sev-high-text)"; (e.currentTarget as HTMLElement).style.background = "var(--sev-high-bg)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)"; (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; (e.currentTarget as HTMLElement).style.background = "transparent"; }}
            >
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        </div>

        {/* Row 2 — Status + meta chips */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {editingStatus ? (
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <select
                autoFocus defaultValue={engagement.status}
                onChange={e => { onUpdateStatus(e.target.value); setEditingStatus(false); }}
                style={{ ...inputStyle, width: "auto", fontSize: 11, padding: "3px 8px", borderColor: "var(--accent-primary)" }}
              >
                {["scoping","active","review","delivered","archived"].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setEditingStatus(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}
              >
                <X size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingStatus(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "4px 8px 4px 4px", border: "1px solid var(--border-default)",
                borderRadius: 6, background: "var(--bg-elevated)", cursor: "pointer",
                transition: "border-color 0.15s",
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = "var(--accent-border)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)")}
            >
              <StatusBadge status={engagement.status} />
              <ChevronDown size={12} color="var(--text-muted)" />
            </button>
          )}

          <div style={{ width: 1, height: 16, background: "var(--border-default)" }} />
          <span style={{ fontSize: 12, color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Tag size={12} color="var(--text-muted)" />
            {TYPE_LABELS[engagement.type] ?? engagement.type}
          </span>
          {client && (
            <span style={{ fontSize: 12, color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Building2 size={12} color="var(--text-muted)" />
              {client.name}
            </span>
          )}
          {engagement.start_date && (
            <span style={{ fontSize: 12, color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Calendar size={12} color="var(--text-muted)" />
              {new Date(engagement.start_date).toLocaleDateString()} – {engagement.end_date ? new Date(engagement.end_date).toLocaleDateString() : "TBD"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
