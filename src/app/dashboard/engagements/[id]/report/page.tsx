"use client";

import { useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  PencilSimple as Pencil,
  ArrowsClockwise as RefreshCw,
} from "@phosphor-icons/react";
import { Spinner } from "@/components/engagements/EngagementBadges";
import { SEV } from "@/components/engagements/types";
import ReportExecSummaryEditor from "@/components/engagements/report/ReportExecSummaryEditor";
import ReportStructurePreview from "@/components/engagements/report/ReportStructurePreview";
import ReportControlsSidebar from "@/components/engagements/report/ReportControlsSidebar";
import { useReportBuilderData } from "@/components/engagements/report/hooks/useReportBuilderData";

export default function ReportBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const {
    engagement,
    autoFindings,
    manualFindings,
    includedAuto,
    setIncludedAuto,
    includedManual,
    setIncludedManual,
    loading,
    pageError,
    execSummary,
    setExecSummary,
    draftingExec,
    savingExec,
    execSaved,
    fmtState,
    fmtError,
    previewMode,
    setPreviewMode,
    previewHtml,
    loadingPreview,
    loadPreview,
    draftExecSummary,
    saveExecSummary,
    generateFormat,
    downloadFormat,
    toggleAuto,
    toggleManual,
    sevOrder,
    allFindings,
    sortedAutoFindings,
    sortedManualFindings,
    counts,
    includedCount,
    allSorted,
    allIncluded,
  } = useReportBuilderData(id);

  if (loading) {
    return (
      <div style={{ background: "var(--bg-primary)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <Spinner size={24} />
          <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Loading report builder…</span>
        </div>
      </div>
    );
  }

  if (pageError || !engagement) {
    return (
      <div style={{ padding: 40, background: "var(--bg-primary)", minHeight: "100vh", color: "var(--sev-critical)", fontSize: 13 }}>
        {pageError || "Engagement not found."}
      </div>
    );
  }

  return (
    <div style={{ background: "var(--bg-primary)", minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* ── Top Bar ─────────────────────────────────────────────────────────── */}
      <div style={{
        background: "var(--bg-card)",
        borderBottom: "1px solid var(--border-default)",
        padding: "12px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href={`/dashboard/engagements/${id}`}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              color: "var(--text-muted)", textDecoration: "none", fontSize: 12,
              padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border-default)",
              transition: "all 0.12s",
            }}
          >
            <ArrowLeft size={12} />
            Back
          </Link>

          <div style={{ width: 1, height: 20, background: "var(--border-default)" }} />

          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>{engagement.name}</div>
            <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 1 }}>Report Builder</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Severity summary chips */}
          {sevOrder.filter(s => (counts[s] ?? 0) > 0).map(s => (
            <span key={s} style={{
              fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 4,
              color: SEV[s as keyof typeof SEV]?.color, background: SEV[s as keyof typeof SEV]?.bg,
            }}>
              {counts[s]} {s.charAt(0).toUpperCase() + s.slice(1)}
            </span>
          ))}
          <div style={{ width: 1, height: 20, background: "var(--border-default)" }} />
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{includedCount} / {allFindings.length} findings included</span>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* ── Left: Preview ─────────────────────────────────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", borderRight: "1px solid var(--border-default)" }}>

          {/* Preview toolbar */}
          <div style={{
            background: "var(--bg-card)", borderBottom: "1px solid var(--border-default)",
            padding: "8px 16px", display: "flex", alignItems: "center", gap: 8, flexShrink: 0,
          }}>
            <button
              type="button"
              onClick={() => setPreviewMode("preview")}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "5px 12px", borderRadius: 5, cursor: "pointer", fontSize: 11, fontWeight: 600,
                border: `1px solid ${previewMode === "preview" ? "var(--accent-primary)" : "var(--border-default)"}`,
                background: previewMode === "preview" ? "var(--accent-subtle)" : "transparent",
                color: previewMode === "preview" ? "var(--accent-primary)" : "var(--text-muted)",
              }}
            >
              <Eye size={12} /> Preview
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("edit")}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "5px 12px", borderRadius: 5, cursor: "pointer", fontSize: 11, fontWeight: 600,
                border: `1px solid ${previewMode === "edit" ? "var(--accent-primary)" : "var(--border-default)"}`,
                background: previewMode === "edit" ? "var(--accent-subtle)" : "transparent",
                color: previewMode === "edit" ? "var(--accent-primary)" : "var(--text-muted)",
              }}
            >
              <Pencil size={12} /> Edit Summary
            </button>

            <div style={{ flex: 1 }} />

            <button
              type="button"
              onClick={loadPreview}
              disabled={loadingPreview}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "5px 10px", borderRadius: 5, cursor: "pointer", fontSize: 11,
                border: "1px solid var(--border-default)", background: "transparent", color: "var(--text-muted)",
              }}
            >
              {loadingPreview ? <Spinner size={11} /> : <RefreshCw size={11} />}
              Refresh
            </button>
          </div>

          {/* Preview panel */}
          <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
            {previewMode === "preview" ? (
              loadingPreview ? (
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "center",
                  height: "100%", flexDirection: "column", gap: 14,
                }}>
                  <Spinner size={22} />
                  <span style={{ color: "var(--text-muted)", fontSize: 12 }}>Rendering preview…</span>
                </div>
              ) : previewHtml ? (
                <iframe
                  ref={iframeRef}
                  srcDoc={previewHtml}
                  style={{ width: "100%", height: "100%", border: "none", background: "var(--bg-card)" }}
                  title="Report Preview"
                />
              ) : (
                /* Static structured preview when no HTML available */
                <div style={{ height: "100%", overflow: "auto", padding: 32 }}>
                  <ReportStructurePreview
                    engagement={engagement}
                    findings={allSorted}
                    included={allIncluded}
                    counts={counts}
                  />
                </div>
              )
            ) : (
              /* Edit mode — executive summary */
              <div style={{ height: "100%", overflow: "auto", padding: 28 }}>
                <ReportExecSummaryEditor
                  value={execSummary}
                  onChange={setExecSummary}
                  onDraft={draftExecSummary}
                  onSave={saveExecSummary}
                  drafting={draftingExec}
                  saving={savingExec}
                  saved={execSaved}
                />
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Controls ───────────────────────────────────────────────── */}
        <ReportControlsSidebar
          execSummary={execSummary}
          draftingExec={draftingExec}
          onDraftExecSummary={draftExecSummary}
          onSwitchToEdit={() => setPreviewMode("edit")}
          fmtState={fmtState}
          fmtError={fmtError}
          onGenerateFormat={generateFormat}
          onDownloadFormat={downloadFormat}
          includedAuto={includedAuto}
          includedManual={includedManual}
          autoFindings={autoFindings}
          manualFindings={manualFindings}
          sortedAutoFindings={sortedAutoFindings}
          sortedManualFindings={sortedManualFindings}
          onSelectAllAuto={() => setIncludedAuto(new Set(autoFindings.map((f: any) => f.id)))}
          onDeselectAllAuto={() => setIncludedAuto(new Set())}
          onSelectAllManual={() => setIncludedManual(new Set(manualFindings.map((f: any) => f.id)))}
          onDeselectAllManual={() => setIncludedManual(new Set())}
          onToggleAuto={toggleAuto}
          onToggleManual={toggleManual}
        />
      </div>
    </div>
  );
}
