'use client';

import React from 'react';
import { DownloadSimple as Download, Code, Sparkle as Sparkles } from '@phosphor-icons/react';
import ReportFormatButton from './ReportFormatButton';
import ReportFindingRow from './ReportFindingRow';
import { Spinner } from '../EngagementBadges';

export default function ReportControlsSidebar({
  execSummary,
  draftingExec,
  onDraftExecSummary,
  onSwitchToEdit,
  fmtState,
  fmtError,
  onGenerateFormat,
  onDownloadFormat,
  includedAuto,
  includedManual,
  autoFindings,
  manualFindings,
  sortedAutoFindings,
  sortedManualFindings,
  onSelectAllAuto,
  onDeselectAllAuto,
  onSelectAllManual,
  onDeselectAllManual,
  onToggleAuto,
  onToggleManual,
}: {
  execSummary: string;
  draftingExec: boolean;
  onDraftExecSummary: () => void;
  onSwitchToEdit: () => void;
  fmtState: Record<string, "idle" | "loading" | "done" | "error">;
  fmtError: Record<string, string>;
  onGenerateFormat: (fmt: string) => void;
  onDownloadFormat: (fmt: string) => void;
  includedAuto: Set<string>;
  includedManual: Set<string>;
  autoFindings: any[];
  manualFindings: any[];
  sortedAutoFindings: any[];
  sortedManualFindings: any[];
  onSelectAllAuto: () => void;
  onDeselectAllAuto: () => void;
  onSelectAllManual: () => void;
  onDeselectAllManual: () => void;
  onToggleAuto: (id: string) => void;
  onToggleManual: (id: string) => void;
}) {
  const totalIncluded = includedAuto.size + includedManual.size;

  return (
    <div style={{ width: 320, display: "flex", flexDirection: "column", overflow: "hidden", background: "var(--bg-elevated)" }}>
      <div style={{ flex: 1, overflow: "auto", padding: "20px 16px" }}>

        {/* Export section */}
        <div style={{ marginBottom: 24 }}>
          <p style={{
            fontSize: 9, fontWeight: 800, color: "var(--text-muted)",
            textTransform: "uppercase", letterSpacing: "0.1em",
            marginBottom: 12,
          }}>
            Export Report
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { fmt: "docx", label: "Download DOCX", icon: <Download size={13} />, variant: "primary" as const },
              { fmt: "html", label: "Download HTML", icon: <Code size={13} /> },
            ].map(({ fmt, label, icon, variant }) => (
              <div key={fmt}>
                <ReportFormatButton
                  label={label}
                  icon={icon}
                  variant={variant}
                  loading={fmtState[fmt] === "loading"}
                  done={fmtState[fmt] === "done"}
                  disabled={fmtState[fmt] !== "done" && totalIncluded === 0}
                  onClick={() =>
                    fmtState[fmt] === "done"
                      ? onDownloadFormat(fmt)
                      : onGenerateFormat(fmt)
                  }
                />
                {fmtState[fmt] === "error" && (
                  <p style={{ fontSize: 10, color: "var(--sev-critical)", marginTop: 4, paddingLeft: 2 }}>
                    {fmtError[fmt]}
                  </p>
                )}
              </div>
            ))}
          </div>
          {totalIncluded === 0 && (
            <p style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 8 }}>
              Select at least one finding to generate a report.
            </p>
          )}
        </div>

        <div style={{ height: 1, background: "var(--border-default)", marginBottom: 20 }} />

        {/* Executive summary quick draft */}
        <div style={{ marginBottom: 24 }}>
          <p style={{
            fontSize: 9, fontWeight: 800, color: "var(--text-muted)",
            textTransform: "uppercase", letterSpacing: "0.1em",
            marginBottom: 12,
          }}>
            Executive Summary
          </p>
          {execSummary ? (
            <div style={{
              fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.7,
              background: "var(--bg-card)", border: "1px solid var(--border-default)",
              borderRadius: 6, padding: "10px 12px", maxHeight: 120,
              overflow: "hidden", position: "relative",
            }}>
              {execSummary.slice(0, 240)}{execSummary.length > 240 ? "…" : ""}
              <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0, height: 36,
                background: "linear-gradient(transparent, var(--bg-card))",
              }} />
            </div>
          ) : (
            <div style={{
              fontSize: 11, color: "var(--text-muted)", fontStyle: "italic",
              background: "var(--bg-card)", border: "1px dashed var(--border-default)",
              borderRadius: 6, padding: "12px", textAlign: "center",
            }}>
              No executive summary yet
            </div>
          )}
          <button
            type="button"
            onClick={onDraftExecSummary}
            disabled={draftingExec}
            style={{
              width: "100%", marginTop: 8,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              padding: "8px", borderRadius: 6, cursor: "pointer",
              border: "1px solid var(--accent-border)",
              background: "var(--accent-subtle)", color: "var(--accent-primary)",
              fontSize: 11, fontWeight: 600,
            }}
          >
            {draftingExec ? <Spinner size={12} /> : <Sparkles size={12} />}
            {draftingExec ? "Drafting…" : "Draft with AI"}
          </button>
          {execSummary && (
            <button
              type="button"
              onClick={onSwitchToEdit}
              style={{
                width: "100%", marginTop: 6,
                padding: "7px", borderRadius: 6, cursor: "pointer",
                border: "1px solid var(--border-default)",
                background: "transparent", color: "var(--text-muted)",
                fontSize: 11, fontWeight: 600,
              }}
            >
              Edit →
            </button>
          )}
        </div>

        <div style={{ height: 1, background: "var(--border-default)", marginBottom: 20 }} />

        {/* Automated findings checklist */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <p style={{
              fontSize: 9, fontWeight: 800, color: "var(--text-muted)",
              textTransform: "uppercase", letterSpacing: "0.1em",
            }}>
              Automated ({includedAuto.size} / {autoFindings.length})
            </p>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                onClick={onSelectAllAuto}
                style={{ fontSize: 10, color: "var(--accent-primary)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
              >
                All
              </button>
              <button
                type="button"
                onClick={onDeselectAllAuto}
                style={{ fontSize: 10, color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
              >
                None
              </button>
            </div>
          </div>

          {sortedAutoFindings.length === 0 ? (
            <div style={{
              padding: "14px 12px", textAlign: "center",
              border: "1px dashed var(--border-default)", borderRadius: 6,
            }}>
              <span style={{ fontSize: 11, color: "var(--text-muted)" }}>No automated findings — link a scan first</span>
            </div>
          ) : (
            sortedAutoFindings.map((f, i) => (
              <ReportFindingRow
                key={f.id}
                finding={f}
                index={i + 1}
                included={includedAuto.has(f.id)}
                onToggle={() => onToggleAuto(f.id)}
              />
            ))
          )}
        </div>

        <div style={{ height: 1, background: "var(--border-default)", marginBottom: 20 }} />

        {/* Manual findings checklist */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <p style={{
              fontSize: 9, fontWeight: 800, color: "var(--text-muted)",
              textTransform: "uppercase", letterSpacing: "0.1em",
            }}>
              Manual ({includedManual.size} / {manualFindings.length})
            </p>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                onClick={onSelectAllManual}
                style={{ fontSize: 10, color: "var(--accent-primary)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
              >
                All
              </button>
              <button
                type="button"
                onClick={onDeselectAllManual}
                style={{ fontSize: 10, color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
              >
                None
              </button>
            </div>
          </div>

          {sortedManualFindings.length === 0 ? (
            <div style={{
              padding: "14px 12px", textAlign: "center",
              border: "1px dashed var(--border-default)", borderRadius: 6,
            }}>
              <span style={{ fontSize: 11, color: "var(--text-muted)" }}>No manual findings yet</span>
            </div>
          ) : (
            sortedManualFindings.map((f, i) => (
              <ReportFindingRow
                key={f.id}
                finding={f}
                index={i + 1}
                included={includedManual.has(f.id)}
                onToggle={() => onToggleManual(f.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
