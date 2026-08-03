"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/contexts/toast-context";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Download,
  Check,
  AlertTriangle,
  RefreshCw,
  Eye,
  Pencil,
  Code,
} from "lucide-react";
import {
  EngagementsService,
  type Engagement,
} from "@/features/engagements/services/engagements.service";

// ─── Severity config (CSS variables) ─────────────────────────────────────────
const SEV: Record<string, { color: string; bg: string; label: string }> = {
  critical: { color: "var(--sev-critical)", bg: "var(--sev-critical-bg)",  label: "Critical" },
  high:     { color: "var(--sev-high)",     bg: "var(--sev-high-bg)",     label: "High"     },
  medium:   { color: "var(--sev-medium)",   bg: "var(--sev-medium-bg)",   label: "Medium"   },
  low:      { color: "var(--sev-low)",      bg: "var(--sev-low-bg)",      label: "Low"      },
  info:     { color: "var(--sev-info)",     bg: "var(--sev-info-bg)",     label: "Info"     },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Spinner({ size = 14, color = "var(--accent-primary)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--border-default)" strokeWidth="2" />
      <path d="M8 2a6 6 0 016 6" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </svg>
  );
}

function Skeleton({ w = "100%", h = 14 }: { w?: string | number; h?: number }) {
  return (
    <div className="skeleton" style={{ width: w, height: h, borderRadius: 4 }} />
  );
}

function SevBadge({ sev }: { sev: string }) {
  const s = SEV[sev] ?? SEV.info;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 4, fontSize: 10, fontWeight: 700,
      color: s.color, background: s.bg,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color }} />
      {s.label}
    </span>
  );
}

// ─── Finding Row (in sidebar checklist) ──────────────────────────────────────
function FindingRow({
  finding,
  index,
  included,
  onToggle,
}: {
  finding: any;
  index: number;
  included: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: "flex", alignItems: "flex-start", gap: 10,
        padding: "9px 12px", borderRadius: 6, cursor: "pointer",
        background: included ? "var(--accent-subtle)" : "transparent",
        border: `1px solid ${included ? "var(--accent-border)" : "var(--border-default)"}`,
        marginBottom: 6, transition: "all 0.12s",
      }}
    >
      <div style={{
        width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${included ? "var(--accent-primary)" : "var(--border-strong)"}`,
        background: included ? "var(--accent-primary)" : "transparent", flexShrink: 0, marginTop: 1,
        display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.12s",
      }}>
        {included && <Check size={10} color="var(--text-inverse)" />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
          <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>#{index}</span>
          <SevBadge sev={finding.severity} />
        </div>
        <div style={{ fontSize: 11, color: included ? "var(--text-primary)" : "var(--text-secondary)", lineHeight: 1.4, fontWeight: 500 }}>
          {finding.title}
        </div>
      </div>
    </div>
  );
}

// ─── Format Button ────────────────────────────────────────────────────────────
function FormatBtn({
  label, icon, loading, done, disabled, onClick, variant = "default",
}: {
  label: string; icon: React.ReactNode; loading?: boolean; done?: boolean;
  disabled?: boolean; onClick: () => void; variant?: "default" | "primary";
}) {
  const isPrimary = variant === "primary";
  return (
    <button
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
      {loading ? <Spinner size={13} color={isPrimary ? "var(--accent-primary)" : "var(--text-secondary)"} /> : done ? <Check size={13} /> : icon}
      <span>{loading ? "Generating…" : done ? "Ready to Download" : label}</span>
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type FormatState = "idle" | "loading" | "done" | "error";

export default function ReportBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const { error: toastError, success: toastSuccess } = useToast();

  const [engagement,     setEngagement]     = useState<Engagement | null>(null);
  const [autoFindings,   setAutoFindings]   = useState<any[]>([]);
  const [manualFindings, setManualFindings] = useState<any[]>([]);
  const [includedAuto,   setIncludedAuto]   = useState<Set<string>>(new Set());
  const [includedManual, setIncludedManual] = useState<Set<string>>(new Set());
  const [loading,        setLoading]        = useState(true);
  const [pageError,      setPageError]      = useState("");

  // Exec summary
  const [execSummary, setExecSummary]         = useState("");
  const [draftingExec, setDraftingExec]       = useState(false);
  const [savingExec,   setSavingExec]         = useState(false);
  const [execSaved,    setExecSaved]          = useState(false);

  // Format generation states
  const [fmtState, setFmtState] = useState<Record<string, FormatState>>({
    pdf: "idle", docx: "idle", html: "idle", json: "idle",
  });
  const [fmtError, setFmtError] = useState<Record<string, string>>({});

  // Preview
  const [previewMode,    setPreviewMode]    = useState<"preview" | "edit">("preview");
  const [previewHtml,    setPreviewHtml]    = useState<string>("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Load data
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [engRes, findingsRes] = await Promise.all([
          EngagementsService.get(id),
          EngagementsService.getFindingsForReport(id),
        ]);
        const eng = (engRes as any).data;
        const findData = (findingsRes as any).data ?? {};
        const auto   = Array.isArray(findData.automated) ? findData.automated : [];
        const manual = Array.isArray(findData.manual)    ? findData.manual    : [];
        setEngagement(eng);
        setAutoFindings(auto);
        setManualFindings(manual);
        setIncludedAuto(new Set(auto.map((f: any) => f.id)));
        setIncludedManual(new Set(manual.map((f: any) => f.id)));
        setExecSummary(eng.executive_summary || "");
      } catch {
        setPageError("Could not load engagement.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // Load HTML preview
  const loadPreview = useCallback(async () => {
    setLoadingPreview(true);
    try {
      const res = await EngagementsService.getReportData(id);
      const data = (res as any).data;
      if (data?.preview_html) {
        setPreviewHtml(data.preview_html);
      } else {
        setPreviewHtml("");
      }
    } catch {
      setPreviewHtml("");
    } finally {
      setLoadingPreview(false);
    }
  }, [id]);

  useEffect(() => {
    if (!loading) loadPreview();
  }, [loading, loadPreview]);

  async function draftExecSummary() {
    setDraftingExec(true);
    try {
      const res = await EngagementsService.draftSummary(id);
      const draft = (res as any).data?.draft ?? (res as any).data ?? "";
      setExecSummary(draft);
    } catch (e: any) {
      toastError('Draft failed', e?.response?.data?.detail ?? e?.message ?? 'Could not generate summary.');
    } finally {
      setDraftingExec(false);
    }
  }

  async function saveExecSummary() {
    setSavingExec(true);
    try {
      await EngagementsService.saveExecSummary(id, execSummary);
      setExecSaved(true);
      toastSuccess('Saved', 'Executive summary updated.');
      setTimeout(() => setExecSaved(false), 3000);
    } catch (e: any) {
      toastError('Save failed', e?.response?.data?.detail ?? e?.message ?? 'Could not save summary.');
    } finally {
      setSavingExec(false);
    }
  }

  async function generateFormat(fmt: string) {
    setFmtState(p => ({ ...p, [fmt]: "loading" }));
    setFmtError(p => ({ ...p, [fmt]: "" }));
    try {
      await EngagementsService.generateReport(
        id, fmt,
        Array.from(includedAuto),
        Array.from(includedManual),
      );
      setFmtState(p => ({ ...p, [fmt]: "done" }));
    } catch (e: any) {
      setFmtState(p => ({ ...p, [fmt]: "error" }));
      setFmtError(p => ({ ...p, [fmt]: e?.error?.detail ?? e?.message ?? "Generation failed." }));
    }
  }

  async function downloadFormat(fmt: string) {
    try {
      const res = await EngagementsService.downloadReport(id, fmt);
      const url = (res as any).data?.url ?? null;
      if (url) {
        window.open(url, "_blank");
      } else {
        toastError('Download failed', 'Report file not found. Please generate the report first.');
      }
    } catch (e: any) {
      toastError('Download failed', e?.response?.data?.detail ?? e?.message ?? 'Could not download report.');
    }
  }

  function toggleAuto(fid: string) {
    setIncludedAuto(prev => {
      const next = new Set(prev);
      next.has(fid) ? next.delete(fid) : next.add(fid);
      return next;
    });
  }

  function toggleManual(fid: string) {
    setIncludedManual(prev => {
      const next = new Set(prev);
      next.has(fid) ? next.delete(fid) : next.add(fid);
      return next;
    });
  }

  const sevOrder = ["critical", "high", "medium", "low", "info"];
  const allFindings = [...autoFindings, ...manualFindings];
  const sortedAutoFindings = [...autoFindings].sort(
    (a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity)
  );
  const sortedManualFindings = [...manualFindings].sort(
    (a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity)
  );
  const counts = sevOrder.reduce<Record<string, number>>((acc, s) => {
    acc[s] = allFindings.filter(f => f.severity === s).length;
    return acc;
  }, {});
  const includedCount = allFindings.filter(f =>
    includedAuto.has(f.id) || includedManual.has(f.id)
  ).length;
  // For ReportStructurePreview — merged list of included findings
  const allSorted = [...sortedAutoFindings, ...sortedManualFindings];
  const allIncluded = new Set([...includedAuto, ...includedManual]);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ background: "var(--bg-primary)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Spinner size={24} />
        <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Loading report builder…</span>
      </div>
    </div>
  );

  if (pageError || !engagement) return (
    <div style={{ padding: 40, background: "var(--bg-primary)", minHeight: "100vh", color: "var(--sev-critical)", fontSize: 13 }}>
      {pageError || "Engagement not found."}
    </div>
  );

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
          {sevOrder.filter(s => counts[s] > 0).map(s => (
            <span key={s} style={{
              fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 4,
              color: SEV[s].color, background: SEV[s].bg,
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
                  <ReportStructurePreview engagement={engagement} findings={allSorted} included={allIncluded} counts={counts} />
                </div>
              )
            ) : (
              /* Edit mode — executive summary */
              <div style={{ height: "100%", overflow: "auto", padding: 28 }}>
                <ExecSummaryEditor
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
                    <FormatBtn
                      label={fmtState[fmt] === "done" ? label.replace("Download", "Download") : label}
                      icon={icon}
                      variant={variant}
                      loading={fmtState[fmt] === "loading"}
                      done={fmtState[fmt] === "done"}
                      disabled={fmtState[fmt] !== "done" && includedAuto.size + includedManual.size === 0}
                      onClick={() =>
                        fmtState[fmt] === "done"
                          ? downloadFormat(fmt)
                          : generateFormat(fmt)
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
              {includedAuto.size + includedManual.size === 0 && (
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
                onClick={draftExecSummary}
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
                  onClick={() => setPreviewMode("edit")}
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
                    onClick={() => setIncludedAuto(new Set(autoFindings.map((f: any) => f.id)))}
                    style={{ fontSize: 10, color: "var(--accent-primary)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setIncludedAuto(new Set())}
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
                  <FindingRow
                    key={f.id}
                    finding={f}
                    index={i + 1}
                    included={includedAuto.has(f.id)}
                    onToggle={() => toggleAuto(f.id)}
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
                    onClick={() => setIncludedManual(new Set(manualFindings.map((f: any) => f.id)))}
                    style={{ fontSize: 10, color: "var(--accent-primary)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setIncludedManual(new Set())}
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
                  <FindingRow
                    key={f.id}
                    finding={f}
                    index={i + 1}
                    included={includedManual.has(f.id)}
                    onToggle={() => toggleManual(f.id)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Exec Summary Editor ──────────────────────────────────────────────────────

function ExecSummaryEditor({
  value, onChange, onDraft, onSave, drafting, saving, saved,
}: {
  value: string; onChange: (v: string) => void;
  onDraft: () => void; onSave: () => void;
  drafting: boolean; saving: boolean; saved: boolean;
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

// ─── Static Structure Preview ─────────────────────────────────────────────────

function ReportStructurePreview({
  engagement, findings, included, counts,
}: {
  engagement: Engagement; findings: any[]; included: Set<string>; counts: Record<string, number>;
}) {
  const includedFindings = findings.filter(f => included.has(f.id));
  const total = includedFindings.length;

  const sections = [
    "Cover Page", "Table of Contents", "Engagement Policy",
    "Executive Summary", "Application Details", "Purpose",
    "Plan of Action", "Penetration Testing Approach",
    "Current Vulnerability Statistics", "Identified Vulnerabilities",
    `Details of Each Vulnerability (${total})`, "Tools Used",
  ];

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      {/* Mock cover */}
      <div style={{
        background: "linear-gradient(135deg, var(--bg-primary) 0%, var(--accent-secondary) 100%)",
        borderRadius: 12, padding: "40px 36px", marginBottom: 24,
        border: "1px solid var(--border-default)",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            width: 52, height: 52, borderRadius: 12,
            background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px", fontSize: 18, fontWeight: 900, color: "var(--accent-primary)",
          }}>PT</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: "var(--text-inverse)", marginBottom: 6 }}>
            Penetration Testing Report
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent-primary-text)", marginBottom: 8 }}>
            {engagement.report_title || engagement.name}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            {String(engagement.start_date || "—")} – {String(engagement.end_date || "—")}
          </div>
        </div>

        {/* Severity pills */}
        <div style={{ display: "flex", gap: 8, marginTop: 24, justifyContent: "center", flexWrap: "wrap" }}>
          {(["critical","high","medium","low","info"] as const).filter(s => counts[s] > 0).map(s => (
            <div key={s} style={{
              background: SEV[s].bg, color: SEV[s].color,
              padding: "4px 12px", borderRadius: 6, fontSize: 12, fontWeight: 700,
            }}>
              {counts[s]} {s.charAt(0).toUpperCase() + s.slice(1)}
            </div>
          ))}
        </div>
      </div>

      {/* Section list */}
      <div style={{
        background: "var(--bg-card)", border: "1px solid var(--border-default)",
        borderRadius: 10, overflow: "hidden", marginBottom: 20,
      }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-default)" }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Report Structure — {sections.length} Sections
          </p>
        </div>
        {sections.map((s, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "10px 16px", borderBottom: i < sections.length - 1 ? "1px solid var(--border-default)" : "none",
          }}>
            <span style={{
              fontSize: 10, fontWeight: 800, color: "var(--accent-primary)",
              background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
              padding: "2px 7px", borderRadius: 3, minWidth: 26, textAlign: "center",
            }}>{i + 1}</span>
            <span style={{ fontSize: 12, color: "var(--text-primary)" }}>{s}</span>
            <Check size={12} color="var(--status-success)" style={{ marginLeft: "auto" }} />
          </div>
        ))}
      </div>

      {/* Finding preview */}
      {includedFindings.length > 0 && (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 10, overflow: "hidden" }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-default)" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Included Findings ({includedFindings.length})
            </p>
          </div>
          {includedFindings.slice(0, 8).map((f, i) => (
            <div key={f.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 16px", borderBottom: i < Math.min(8, includedFindings.length) - 1 ? "1px solid var(--border-default)" : "none",
            }}>
              <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)", minWidth: 22 }}>#{i + 1}</span>
              <SevBadge sev={f.severity} />
              <span style={{ fontSize: 11, color: "var(--text-primary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {f.title}
              </span>
            </div>
          ))}
          {includedFindings.length > 8 && (
            <div style={{ padding: "9px 16px", fontSize: 11, color: "var(--text-muted)", textAlign: "center" }}>
              + {includedFindings.length - 8} more findings
            </div>
          )}
        </div>
      )}
    </div>
  );
}
