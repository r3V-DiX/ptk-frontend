'use client';

import Link from 'next/link';
import { Link as Link2, Stack as Layers, LinkBreak as Unlink } from '@phosphor-icons/react';
import { Spinner } from './EngagementBadges';

export default function EngagementLinkedScans({
  linkedScans,
  loadingLinkedScans,
  linkedScansError,
  onOpenLinkModal,
  onOpenUnlinkConfirm,
  onRetry,
}: {
  linkedScans: any[];
  loadingLinkedScans: boolean;
  linkedScansError: boolean;
  onOpenLinkModal: () => void;
  onOpenUnlinkConfirm: (scanId: string) => void;
  onRetry: () => void;
}) {
  return (
    <>
      <div style={{ height: 1, background: "var(--border-default)", marginBottom: 22 }} />
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>Linked Scans</h2>
            <p style={{ margin: "4px 0 0", fontSize: 11, color: "var(--text-muted)" }}>
              {linkedScans.length} {linkedScans.length === 1 ? "scan" : "scans"} · automated findings pulled from linked scans
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLinkModal}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "8px 15px", background: "var(--bg-card)",
              border: "1px solid var(--border-default)",
              borderRadius: 6, color: "var(--text-primary)", fontSize: 12, fontWeight: 600,
              cursor: "pointer", transition: "border-color 0.12s",
            }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = "var(--accent-primary)")}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)")}
          >
            <Link2 size={13} />
            Link Scan
          </button>
        </div>

        {loadingLinkedScans ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-muted)", fontSize: 12 }}>
            <Spinner size={14} /> Loading scans…
          </div>
        ) : linkedScansError ? (
          <div style={{ border: "1px solid var(--danger-border)", borderRadius: 8, padding: "16px 18px", background: "var(--status-error-bg)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <span style={{ fontSize: 12, color: "var(--danger)" }}>Failed to load linked scans.</span>
            <button type="button" onClick={onRetry} style={{ fontSize: 11, fontWeight: 600, color: "var(--danger)", background: "none", border: "none", cursor: "pointer" }}>Retry →</button>
          </div>
        ) : linkedScans.length === 0 ? (
          <div style={{
            border: "1px dashed var(--border-default)", borderRadius: 8,
            padding: "40px 24px", textAlign: "center",
          }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: "var(--bg-elevated)", border: "1px solid var(--border-default)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
              <Layers size={18} color="var(--text-muted)" />
            </div>
            <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>No scans linked</p>
            <p style={{ margin: "0 0 16px", fontSize: 12, color: "var(--text-muted)" }}>
              Link a completed scan to include its automated findings in the report
            </p>
            <button
              type="button"
              onClick={onOpenLinkModal}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 18px", background: "var(--accent-primary)", border: "none", borderRadius: 6, color: "var(--text-inverse)", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
            >
              <Link2 size={13} /> Link Scan
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {linkedScans.map(scan => (
              <div key={scan.id} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "12px 14px", borderRadius: 8,
                border: "1px solid var(--border-default)", background: "var(--bg-card)",
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {scan.target}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 3,
                      background: scan.status === "completed" ? "var(--status-success-bg)" : "var(--bg-elevated)",
                      color: scan.status === "completed" ? "var(--status-success)" : "var(--text-muted)",
                      border: `1px solid ${scan.status === "completed" ? "var(--success-border)" : "var(--border-default)"}`,
                      textTransform: "uppercase", letterSpacing: "0.05em",
                    }}>
                      {scan.status}
                    </span>
                    {scan.findings_count != null && (
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {scan.findings_count} findings
                      </span>
                    )}
                    {scan.tools?.length > 0 && (
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {scan.tools.length} tool{scan.tools.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  href={`/dashboard/scans/${scan.id}`}
                  style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "5px 10px", borderRadius: 5,
                    border: "1px solid var(--border-default)", background: "transparent",
                    color: "var(--text-muted)", fontSize: 11,
                    textDecoration: "none", transition: "all 0.12s",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--accent-border)";
                    (e.currentTarget as HTMLElement).style.color = "var(--accent-primary)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)";
                    (e.currentTarget as HTMLElement).style.color = "var(--text-muted)";
                  }}
                >
                  View ↗
                </Link>
                <button
                  type="button"
                  onClick={() => onOpenUnlinkConfirm(scan.id)}
                  title="Unlink scan"
                  style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "5px 10px", borderRadius: 5,
                    border: "1px solid var(--border-default)", background: "transparent",
                    color: "var(--text-muted)", fontSize: 11, cursor: "pointer",
                    transition: "all 0.12s",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--sev-high-border)";
                    (e.currentTarget as HTMLElement).style.color = "var(--sev-high)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)";
                    (e.currentTarget as HTMLElement).style.color = "var(--text-muted)";
                  }}
                >
                  <Unlink size={11} /> Unlink
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
