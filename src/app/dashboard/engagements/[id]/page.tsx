"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  X,
  Trash2,
  Building2,
  Sparkles,
  ShieldAlert,
  ChevronDown,
  ChevronRight,
  Calendar,
  Tag,
  Lock,
  Layers,
  Link2,
  Unlink,
  Search,
} from "lucide-react";
import {
  EngagementsService,
  ManualFindingsService,
  type Engagement,
  type EngagementSummary,
} from "@/features/engagements/services/engagements.service";
import { listScans } from "@/features/scans/services/scans.service";
import { ClientsService, type Client } from "@/features/client/services/clients.service";
import { useSetBreadcrumb } from "@/contexts/breadcrumb-context";
import { useToast } from "@/contexts/toast-context";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

// ─── Severity config (CSS variable references) ───────────────────────────────
const SEV = {
  critical: { color: "var(--sev-critical)", bg: "var(--sev-critical-bg)", border: "var(--sev-critical-border)", label: "Critical" },
  high:     { color: "var(--sev-high)",     bg: "var(--sev-high-bg)",     border: "var(--sev-high-border)",     label: "High"     },
  medium:   { color: "var(--sev-medium)",   bg: "var(--sev-medium-bg)",   border: "var(--sev-medium-border)",   label: "Medium"   },
  low:      { color: "var(--sev-low)",      bg: "var(--sev-low-bg)",      border: "var(--sev-low-border)",      label: "Low"      },
  info:     { color: "var(--sev-info)",     bg: "var(--sev-info-bg)",     border: "var(--sev-info-border)",     label: "Info"     },
} as const;

const STATUS_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  scoping:   { color: "var(--status-scoping-color)",   bg: "var(--status-scoping-bg)",   border: "var(--status-scoping-border)"   },
  active:    { color: "var(--status-active-color)",    bg: "var(--status-active-bg)",    border: "var(--status-active-border)"    },
  review:    { color: "var(--status-review-color)",    bg: "var(--status-review-bg)",    border: "var(--status-review-border)"    },
  delivered: { color: "var(--status-delivered-color)", bg: "var(--status-delivered-bg)", border: "var(--status-delivered-border)" },
  archived:  { color: "var(--status-archived-color)", bg: "var(--status-archived-bg)",  border: "var(--status-archived-border)"  },
};

interface ManualFinding {
  id: string;
  title: string;
  severity: string;
  status: string;
  target?: string;
  owasp_category?: string;
  cwe_id?: string;
  created_at: string;
}

// ─── Micro components ──────────────────────────────────────────────────────────

function SevBadge({ sev }: { sev: string }) {
  const s = SEV[sev as keyof typeof SEV] ?? SEV.info;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 7px", borderRadius: 4, fontSize: 11, fontWeight: 600,
      color: s.color, background: s.bg, border: `1px solid ${s.border}`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color }} />
      {s.label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.scoping;
  return (
    <span style={{
      padding: "2px 9px", borderRadius: 4, fontSize: 11, fontWeight: 600,
      color: s.color, background: s.bg, border: `1px solid ${s.border}`,
      textTransform: "uppercase", letterSpacing: "0.04em",
    }}>
      {status.replace("_", " ")}
    </span>
  );
}

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--border-default)" strokeWidth="2" />
      <path d="M8 2a6 6 0 016 6" fill="none" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </svg>
  );
}

// ─── Input helpers ─────────────────────────────────────────────────────────────

const input: React.CSSProperties = {
  width: "100%", border: "1px solid var(--border-default)", borderRadius: 6,
  padding: "7px 11px", fontSize: 13, color: "var(--text-primary)", background: "var(--bg-card)",
  outline: "none", boxSizing: "border-box", transition: "border-color 0.12s",
};

const label: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: "var(--text-secondary)",
  textTransform: "uppercase", letterSpacing: "0.05em",
  marginBottom: 4, display: "block",
};

function Field({ l, children }: { l: string; children: React.ReactNode }) {
  return (
    <div>
      <span style={label}>{l}</span>
      {children}
    </div>
  );
}

function FInput({ l, ...rest }: { l: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [focused, setFocused] = useState(false);
  return (
    <Field l={l}>
      <input {...rest} style={{ ...input, borderColor: focused ? "var(--accent-primary)" : "var(--border-default)" }}
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={e => { setFocused(false); rest.onBlur?.(e); }} />
    </Field>
  );
}

function FTextarea({ l, rows = 3, ...rest }: { l: string; rows?: number } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [focused, setFocused] = useState(false);
  return (
    <Field l={l}>
      <textarea {...rest} rows={rows} style={{
        ...input, resize: "vertical", height: rows * 24 + 16,
        borderColor: focused ? "var(--accent-primary)" : "var(--border-default)",
      }}
        onFocus={e => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={e => { setFocused(false); rest.onBlur?.(e); }} />
    </Field>
  );
}

// ─── AI Finding Composer (centered modal) ────────────────────────────────────

function AIFindingComposer({
  engagementId, engagementName, onClose, onSaved,
}: {
  engagementId: string; engagementName: string;
  onClose: () => void; onSaved: () => void;
}) {
  const [step, setStep] = useState<"notes" | "review">("notes");
  const [rawNotes, setRawNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState<Record<string, any>>({});
  const f = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));

  async function generate() {
    if (rawNotes.trim().length < 10) { setErr("Add more detail (at least 10 characters)."); return; }
    setGenerating(true); setErr("");
    try {
      const res = await ManualFindingsService.aiDraft(engagementId, rawNotes, `Engagement: ${engagementName}`);
      const d = (res as any).data?.draft ?? (res as any).data ?? res;
      setForm({
        title:              d.title ?? "",
        severity:           d.severity ?? "medium",
        description:        d.description ?? "",
        prerequisites:      d.prerequisites ?? "",
        affected_endpoints: (d.affected_endpoints ?? []).join(", "),
        actual_result:      d.actual_result ?? "",
        expected_result:    d.expected_result ?? "",
        impact:             d.impact ?? "",
        steps_to_reproduce: Array.isArray(d.steps_to_reproduce) ? d.steps_to_reproduce.join("\n") : (d.steps_to_reproduce ?? ""),
        owasp_category:     d.owasp_category ?? "",
        cvss_score:         d.cvss_score ?? "",
        cvss_vector:        d.cvss_vector ?? "",
        cwe_id:             d.cwe_id ?? "",
        remediation_steps:  d.remediation_steps ?? d.remediation ?? "",
        references:         (d.references ?? []).join("\n"),
        tester_notes:       "",
      });
      setStep("review");
    } catch (e: any) {
      setErr(e?.error?.detail ?? e?.message ?? "AI generation failed. Check Bedrock credentials.");
    } finally { setGenerating(false); }
  }

  async function save(addAnother = false) {
    if (!form.title || !form.description) { setErr("Title and description are required."); return; }
    setSaving(true); setErr("");
    try {
      await ManualFindingsService.create(engagementId, {
        ...form,
        affected_endpoints: form.affected_endpoints
          ? form.affected_endpoints.split(",").map((s: string) => s.trim()).filter(Boolean)
          : [],
        references: form.references
          ? form.references.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : [],
        steps_to_reproduce: form.steps_to_reproduce ?? "",
        cvss_score: form.cvss_score ? parseFloat(form.cvss_score) : undefined,
      });
      addAnother ? (setStep("notes"), setRawNotes(""), setForm({})) : onSaved();
    } catch (e: any) {
      setErr(e?.error?.detail ?? e?.message ?? "Failed to save finding.");
    } finally { setSaving(false); }
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      background: "var(--bg-overlay)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24,
    }}>
      {/* Modal card */}
      <div style={{
        width: "100%", maxWidth: 620,
        maxHeight: "calc(100vh - 48px)",
        background: "var(--bg-card)",
        border: "1px solid var(--border-default)",
        borderRadius: 14,
        boxShadow: "var(--shadow-xl)",
        display: "flex", flexDirection: "column",
        overflow: "hidden",
      }}>
        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div style={{
          padding: "16px 20px", flexShrink: 0,
          borderBottom: "1px solid var(--border-default)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 7,
              background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Sparkles size={14} color="var(--accent-primary)" />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
                {step === "notes" ? "Add Finding" : "Review Finding"}
              </p>
              <p style={{ margin: 0, fontSize: 11, color: "var(--text-muted)" }}>
                {engagementName}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Step dots */}
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent-primary)" }} />
              <div style={{ width: 12, height: 1, background: step === "review" ? "var(--accent-primary)" : "var(--border-default)" }} />
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: step === "review" ? "var(--accent-primary)" : "var(--border-default)" }} />
            </div>
            <button
              onClick={onClose}
              style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border-default)", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* ── Body (scrollable) ────────────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px" }}>

          {err && (
            <div style={{ padding: "8px 12px", marginBottom: 14, background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", borderRadius: 6, color: "var(--sev-critical)", fontSize: 12 }}>
              {err}
            </div>
          )}

          {/* ── Step 1: Notes ──────────────────────────────────────────────── */}
          {step === "notes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Paste raw notes — tool output, observations, URLs. AI generates title, severity, CVSS, remediation and more.
              </p>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={label}>Raw Notes *</span>
                  <span style={{ fontSize: 10, color: rawNotes.length >= 10 ? "var(--status-success)" : "var(--text-muted)" }}>
                    {rawNotes.length} chars
                  </span>
                </div>
                <textarea
                  value={rawNotes}
                  onChange={e => setRawNotes(e.target.value)}
                  rows={10}
                  style={{ ...input, resize: "vertical", borderColor: "var(--border-default)", fontSize: 13, lineHeight: 1.6 }}
                  placeholder={"• OTP endpoint, unlimited attempts, Burp Intruder, all 200\n• /api/users/{id} IDOR, no auth check\n• SQLi in login: ' OR 1=1-- bypasses auth"}
                  onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
                  onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
                />
              </div>
            </div>
          )}

          {/* ── Step 2: Review ─────────────────────────────────────────────── */}
          {step === "review" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Title */}
              <div>
                <span style={label}>Title *</span>
                <input
                  value={form.title ?? ""}
                  onChange={e => f("title", e.target.value)}
                  style={{ ...input, fontWeight: 600, borderColor: "var(--border-default)" }}
                  onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
                  onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
                />
              </div>

              {/* Classification row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <span style={label}>Severity *</span>
                  <select
                    value={form.severity ?? "medium"}
                    onChange={e => f("severity", e.target.value)}
                    style={{ ...input, borderColor: "var(--border-default)" }}
                  >
                    {["critical","high","medium","low","info"].map(s => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span style={label}>CWE</span>
                  <input value={form.cwe_id ?? ""} onChange={e => f("cwe_id", e.target.value)} placeholder="CWE-307" style={{ ...input, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
                <div>
                  <span style={label}>OWASP</span>
                  <input value={form.owasp_category ?? ""} onChange={e => f("owasp_category", e.target.value)} placeholder="A07:2021" style={{ ...input, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
              </div>

              {/* CVSS row */}
              <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 10 }}>
                <div>
                  <span style={label}>CVSS</span>
                  <input value={form.cvss_score ?? ""} onChange={e => f("cvss_score", e.target.value)} placeholder="7.5" style={{ ...input, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
                <div>
                  <span style={label}>Vector</span>
                  <input value={form.cvss_vector ?? ""} onChange={e => f("cvss_vector", e.target.value)} placeholder="AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N" style={{ ...input, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
              </div>

              {/* Divider */}
              <div style={{ height: 1, background: "var(--border-default)" }} />

              {/* Endpoints */}
              <div>
                <span style={label}>Affected Endpoints</span>
                <input value={form.affected_endpoints ?? ""} onChange={e => f("affected_endpoints", e.target.value)} placeholder="/api/auth/otp/verify, /api/auth/login" style={{ ...input, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              {/* Description */}
              <div>
                <span style={label}>Description *</span>
                <textarea value={form.description ?? ""} onChange={e => f("description", e.target.value)} rows={4} style={{ ...input, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              {/* Impact */}
              <div>
                <span style={label}>Impact</span>
                <textarea value={form.impact ?? ""} onChange={e => f("impact", e.target.value)} rows={2} style={{ ...input, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              {/* Steps to reproduce */}
              <div>
                <span style={label}>Steps to Reproduce</span>
                <textarea value={form.steps_to_reproduce ?? ""} onChange={e => f("steps_to_reproduce", e.target.value)} rows={4} style={{ ...input, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              {/* Remediation */}
              <div>
                <span style={label}>Remediation</span>
                <textarea value={form.remediation_steps ?? ""} onChange={e => f("remediation_steps", e.target.value)} rows={3} style={{ ...input, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              {/* References */}
              <div>
                <span style={label}>References</span>
                <textarea value={form.references ?? ""} onChange={e => f("references", e.target.value)} rows={2} placeholder="One URL per line" style={{ ...input, resize: "vertical", borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 11 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ───────────────────────────────────────────────────────── */}
        <div style={{
          padding: "12px 20px", flexShrink: 0,
          borderTop: "1px solid var(--border-default)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "var(--bg-elevated)",
        }}>
          {step === "notes" ? (
            <>
              <button onClick={onClose} style={{ padding: "8px 14px", borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: "pointer", border: "1px solid var(--border-default)", background: "transparent", color: "var(--text-muted)" }}>
                Cancel
              </button>
              <button
                onClick={generate}
                disabled={generating || rawNotes.trim().length < 10}
                style={{
                  padding: "8px 20px", borderRadius: 6, fontSize: 12, fontWeight: 700,
                  cursor: rawNotes.trim().length < 10 ? "not-allowed" : "pointer",
                  border: "none", display: "inline-flex", alignItems: "center", gap: 6,
                  background: generating ? "var(--accent-subtle)" : "var(--accent-primary)",
                  color: generating ? "var(--accent-primary)" : "var(--text-inverse)",
                  opacity: rawNotes.trim().length < 10 ? 0.5 : 1,
                  transition: "all 0.12s",
                }}
              >
                {generating ? <><Spinner size={12} /> Generating...</> : <><Sparkles size={12} /> Generate with AI</>}
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { setStep("notes"); setErr(""); }} style={{ padding: "8px 14px", borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: "pointer", border: "1px solid var(--border-default)", background: "transparent", color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <ArrowLeft size={12} /> Back
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => save(true)} disabled={saving} style={{ padding: "8px 14px", borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: "pointer", border: "1px solid var(--border-default)", background: "transparent", color: "var(--text-secondary)", opacity: saving ? 0.6 : 1 }}>
                  Save & Add Another
                </button>
                <button onClick={() => save(false)} disabled={saving} style={{ padding: "8px 20px", borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: "pointer", border: "none", background: "var(--accent-primary)", color: "var(--text-inverse)", display: "inline-flex", alignItems: "center", gap: 6, opacity: saving ? 0.7 : 1, transition: "all 0.12s" }}>
                  {saving ? <><Spinner size={12} /> Saving...</> : "Save Finding"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Severity section ──────────────────────────────────────────────────────────

function SeveritySection({ sev, findings, onRefresh }: { sev: string; findings: ManualFinding[]; onRefresh: () => void }) {
  const [open, setOpen] = useState(true);
  if (findings.length === 0) return null;
  const s = SEV[sev as keyof typeof SEV] ?? SEV.info;

  return (
    <div style={{ border: "1px solid var(--border-default)", borderRadius: 8, overflow: "hidden", marginBottom: 6 }}>
      {/* Section header */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: "100%", padding: "9px 14px", background: "var(--bg-elevated)", border: "none",
          cursor: "pointer", display: "flex", alignItems: "center", gap: 8, textAlign: "left",
          borderBottom: open ? "1px solid var(--border-default)" : "none",
        }}
      >
        {open
          ? <ChevronDown size={13} color="var(--text-muted)" />
          : <ChevronRight size={13} color="var(--text-muted)" />}
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
        <span style={{ fontSize: 11, fontWeight: 700, color: s.color, textTransform: "uppercase", letterSpacing: "0.07em" }}>
          {s.label}
        </span>
        <span style={{
          fontSize: 11, fontWeight: 600, color: s.color,
          background: s.bg, border: `1px solid ${s.border}`,
          padding: "0px 6px", borderRadius: 10,
        }}>
          {findings.length}
        </span>
      </button>

      {open && (
        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <thead>
            <tr style={{ background: "var(--bg-elevated)" }}>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)" }}>Title</th>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 160 }}>Endpoint</th>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 90 }}>OWASP</th>
              <th style={{ padding: "6px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 80 }}>Status</th>
              <th style={{ padding: "6px 14px", textAlign: "right", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", borderBottom: "1px solid var(--border-default)", width: 60 }}></th>
            </tr>
          </thead>
          <tbody>
            {findings.map((f, i) => (
              <tr
                key={f.id}
                style={{ borderBottom: i < findings.length - 1 ? "1px solid var(--border-default)" : "none", transition: "background 0.1s", cursor: "default" }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <td style={{ padding: "10px 14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <span style={{ fontSize: 13, color: "var(--text-primary)", fontWeight: 500 }}>
                    {f.title}
                  </span>
                </td>
                <td style={{ padding: "10px 14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                    {f.target ?? "—"}
                  </span>
                </td>
                <td style={{ padding: "10px 14px" }}>
                  {f.owasp_category
                    ? <span style={{ fontSize: 10, padding: "2px 6px", borderRadius: 3, background: "var(--accent-subtle)", color: "var(--accent-primary)", border: "1px solid var(--accent-border)", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{f.owasp_category}</span>
                    : <span style={{ fontSize: 11, color: "var(--text-muted)" }}>—</span>
                  }
                </td>
                <td style={{ padding: "10px 14px" }}>
                  <span style={{
                    fontSize: 11, fontWeight: 600,
                    color: f.status === "open" ? "var(--sev-critical)" : f.status === "fixed" ? "var(--status-success)" : "var(--text-muted)",
                  }}>
                    {f.status.replace("_", " ")}
                  </span>
                </td>
                <td style={{ padding: "10px 14px", textAlign: "right" }}>
                  <Link href={`/dashboard/manual-findings/${f.id}`}
                    style={{ fontSize: 11, color: "var(--accent-primary)", textDecoration: "none", fontWeight: 600, whiteSpace: "nowrap" }}>
                    Edit →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ─── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ sev, count }: { sev: string; count: number }) {
  const s = SEV[sev as keyof typeof SEV] ?? SEV.info;
  const active = count > 0;
  return (
    <div style={{
      background: active ? s.bg : "var(--bg-card)",
      border: `1px solid ${active ? s.border : "var(--border-default)"}`,
      borderRadius: 8, padding: "16px 12px", textAlign: "center",
      transition: "all 0.15s", minWidth: 0,
    }}>
      <p style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 800, color: active ? s.color : "var(--text-muted)", lineHeight: 1, letterSpacing: "-0.02em" }}>
        {count}
      </p>
      <p style={{ margin: 0, fontSize: 9, fontWeight: 700, color: active ? s.color : "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {s.label}
      </p>
    </div>
  );
}

// ─── Loading skeleton ──────────────────────────────────────────────────────────

function Skeleton({ w = "100%", h = 14, r = 6 }: { w?: string | number; h?: number; r?: number }) {
  return (
    <div className="skeleton" style={{ width: w, height: h, borderRadius: r }} />
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  pentest:                "Penetration Test",
  vulnerability_assessment: "Vulnerability Assessment",
  red_team:               "Red Team",
  code_review:            "Code Review",
  bug_bounty:             "Bug Bounty",
};

export default function EngagementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [summary, setSummary] = useState<EngagementSummary | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [findings, setFindings] = useState<ManualFinding[]>([]);
  const [findingsError, setFindingsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [showComposer, setShowComposer] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Linked scans state
  const [linkedScans, setLinkedScans] = useState<any[]>([]);
  const [loadingLinkedScans, setLoadingLinkedScans] = useState(false);
  const [linkedScansError, setLinkedScansError] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState<string | null>(null);
  const [unlinking, setUnlinking] = useState(false);

  useSetBreadcrumb(id, engagement?.name);
  const { error: toastError } = useToast();

  const loadFindings = useCallback(async () => {
    setFindingsError(false);
    try {
      const res = await ManualFindingsService.listAll(id);
      const raw = (res as any).data;
      const items = Array.isArray(raw) ? raw : (raw?.items ?? []);
      setFindings(items);
    } catch { setFindingsError(true); }
  }, [id]);

  const loadLinkedScans = useCallback(async () => {
    setLoadingLinkedScans(true);
    setLinkedScansError(false);
    try {
      const res = await EngagementsService.listLinkedScans(id);
      const raw = (res as any).data;
      setLinkedScans(Array.isArray(raw) ? raw : (raw?.items ?? []));
    } catch {
      setLinkedScansError(true);
    }
    finally { setLoadingLinkedScans(false); }
  }, [id]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [eng, sum] = await Promise.all([
          EngagementsService.get(id),
          EngagementsService.getSummary(id),
        ]);
        const engData: Engagement = (eng as any).data;
        const sumData: EngagementSummary = (sum as any).data;
        setEngagement(engData);
        setSummary(sumData);
        if (engData?.client_id) {
          try { const c = await ClientsService.get(engData.client_id); setClient((c as any).data); } catch {}
        }
        await Promise.all([loadFindings(), loadLinkedScans()]);
      } catch { setPageError("Could not load engagement."); }
      finally { setLoading(false); }
    })();
  }, [id, loadFindings, loadLinkedScans]);

  async function updateStatus(status: string) {
    const previous = engagement?.status;
    setEngagement(p => p ? { ...p, status: status as any } : p);
    try {
      await EngagementsService.update(id, { status });
    } catch (e: any) {
      setEngagement(p => p ? { ...p, status: previous as any } : p);
      toastError(e?.error?.detail ?? e?.message ?? "Couldn't update engagement status.");
    }
    setEditingStatus(false);
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await EngagementsService.delete(id);
      setConfirmDelete(false);
      router.replace("/dashboard/engagements");
    } catch (e: any) {
      setDeleteError(e?.error?.detail ?? e?.message ?? "Delete failed. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleUnlink(scanId: string) {
    setUnlinking(true);
    try {
      await EngagementsService.unlinkScan(id, scanId);
      setConfirmUnlink(null);
      await loadLinkedScans();
    } catch (e: any) {
      toastError(e?.error?.detail ?? e?.message ?? "Couldn't unlink this scan from the engagement.");
    } finally {
      setUnlinking(false);
    }
  }

  const findingsBySev = (["critical","high","medium","low","info"] as const).reduce<Record<string, ManualFinding[]>>(
    (acc, sev) => { acc[sev] = findings.filter(f => f.severity === sev); return acc; }, {}
  );

  // ── Loading state ────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ background: "var(--bg-elevated)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 32px 80px" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
          <Skeleton w={80} h={12} /> <Skeleton w={12} h={12} /> <Skeleton w={160} h={12} />
        </div>
        <Skeleton w={320} h={24} r={6} />
        <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
          <Skeleton w={70} h={20} r={4} /><Skeleton w={130} h={20} r={4} /><Skeleton w={110} h={20} r={4} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10, marginTop: 28 }}>
          {[...Array(5)].map((_, i) => <Skeleton key={i} h={72} r={8} />)}
        </div>
        <div style={{ marginTop: 28 }}>
          <Skeleton h={14} w={120} />
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            {[...Array(3)].map((_, i) => <Skeleton key={i} h={48} r={6} />)}
          </div>
        </div>
      </div>
    </div>
  );

  if (pageError || !engagement) return (
    <div style={{ padding: 40, background: "var(--bg-elevated)", minHeight: "100vh", color: "var(--sev-critical)", fontSize: 13 }}>
      {pageError || "Engagement not found."}
    </div>
  );

  const sev = summary?.open_by_severity;

  return (
    <div style={{ background: "var(--bg-elevated)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 32px 80px" }}>

        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 20, fontSize: 12, color: "var(--text-muted)" }}>
          <Link href="/dashboard/engagements" style={{ color: "var(--text-muted)", textDecoration: "none", display: "flex", alignItems: "center", gap: 4, transition: "color 0.1s" }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}>
            <ArrowLeft size={12} /> Engagements
          </Link>
          <span style={{ color: "var(--border-default)" }}>/</span>
          <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{engagement.name}</span>
        </div>

        {/* Page header card */}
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
                  onClick={() => { setDeleteError(""); setConfirmDelete(true); }}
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
                    onChange={e => updateStatus(e.target.value)}
                    style={{ ...input, width: "auto", fontSize: 11, padding: "3px 8px", borderColor: "var(--accent-primary)" }}
                  >
                    {["scoping","active","review","delivered","archived"].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button onClick={() => setEditingStatus(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}>
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <button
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

        {/* Stats bar */}
        {sev && (() => {
          const total = (sev.critical ?? 0) + (sev.high ?? 0) + (sev.medium ?? 0) + (sev.low ?? 0) + (sev.info ?? 0);
          const open = (sev.critical ?? 0) + (sev.high ?? 0) + (sev.medium ?? 0) + (sev.low ?? 0);
          return (
            <>
              <p style={{ margin: "0 0 10px", fontSize: 11, color: "var(--text-muted)" }}>
                {total} findings total · {open} open
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 20 }}>
                {(["critical","high","medium","low","info"] as const).map(s => (
                  <StatCard key={s} sev={s} count={sev[s] ?? 0} />
                ))}
              </div>
            </>
          );
        })()}

        {/* Scope description */}
        {engagement.scope_description && (
          <div style={{
            backgroundColor: "var(--bg-card)", border: "1px solid var(--border-default)",
            borderRadius: 8, padding: "16px 18px", marginBottom: 20,
          }}>
            <p style={{ margin: "0 0 6px", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Scope Description
            </p>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7 }}>
              {engagement.scope_description}
            </p>
          </div>
        )}

        {/* Divider */}
        <div style={{ height: 1, background: "var(--border-default)", marginBottom: 22 }} />

        {/* Findings section */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>Findings</h2>
              <p style={{ margin: "4px 0 0", fontSize: 11, color: "var(--text-muted)" }}>
                {findings.length} manual {findings.length === 1 ? "finding" : "findings"} · severity-sorted
              </p>
            </div>
            <button
              onClick={() => setShowComposer(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "8px 15px", background: "var(--accent-primary)", border: "none",
                borderRadius: 6, color: "var(--text-inverse)", fontSize: 12, fontWeight: 700,
                cursor: "pointer", transition: "background 0.12s",
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "var(--accent-primary-hover)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "var(--accent-primary)")}
            >
              <Sparkles size={13} />
              Add Finding
            </button>
          </div>

          {findingsError ? (
            <div style={{ border: "1px solid var(--danger-border)", borderRadius: 8, padding: "32px 24px", textAlign: "center", background: "var(--status-error-bg)" }}>
              <p style={{ margin: 0, fontSize: 13, color: "var(--danger)" }}>Could not load findings. Check your connection and try again.</p>
            </div>
          ) : findings.length === 0 ? (
            <div style={{
              border: "1px dashed var(--border-default)", borderRadius: 8,
              padding: "52px 24px", textAlign: "center",
            }}>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: "var(--bg-elevated)", border: "1px solid var(--border-default)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                <ShieldAlert size={20} color="var(--text-muted)" />
              </div>
              <p style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>No findings yet</p>
              <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--text-muted)" }}>
                Use the AI composer to add your first finding
              </p>
              <button
                onClick={() => setShowComposer(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 18px", background: "var(--accent-primary)", border: "none", borderRadius: 6, color: "var(--text-inverse)", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              >
                <Sparkles size={13} /> Add Finding
              </button>
            </div>
          ) : (
            <>
              {(["critical","high","medium","low","info"] as const).map(sev => (
                <SeveritySection key={sev} sev={sev} findings={findingsBySev[sev] ?? []} onRefresh={loadFindings} />
              ))}
            </>
          )}
        </div>

        {/* Linked Scans */}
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
              onClick={() => setShowLinkModal(true)}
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
              <button onClick={loadLinkedScans} style={{ fontSize: 11, fontWeight: 600, color: "var(--danger)", background: "none", border: "none", cursor: "pointer" }}>Retry →</button>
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
                onClick={() => setShowLinkModal(true)}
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
                    onClick={() => setConfirmUnlink(scan.id)}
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

        {/* Scope */}
        {(engagement.scope_targets?.length > 0 || engagement.scope_exclusions?.length > 0) && (
          <div style={{ border: "1px solid var(--border-default)", borderRadius: 8, padding: 18, marginBottom: 24, backgroundColor: "var(--bg-card)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
              <Lock size={12} color="var(--text-muted)" />
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-primary)" }}>Scope</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {engagement.scope_targets?.length > 0 && (
                <div>
                  <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    In Scope ({engagement.scope_targets.length})
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {engagement.scope_targets.map((t, i) => (
                      <span key={i} style={{ fontSize: 11, padding: "2px 7px", background: "var(--status-success-bg)", border: "1px solid var(--success-border)", borderRadius: 4, color: "var(--status-success)", fontFamily: "var(--font-mono)" }}>{t}</span>
                    ))}
                  </div>
                </div>
              )}
              {engagement.scope_exclusions?.length > 0 && (
                <div>
                  <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    Excluded ({engagement.scope_exclusions.length})
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {engagement.scope_exclusions.map((t, i) => (
                      <span key={i} style={{ fontSize: 11, padding: "2px 7px", background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", borderRadius: 4, color: "var(--sev-critical)", fontFamily: "var(--font-mono)" }}>{t}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showComposer && (
        <AIFindingComposer
          engagementId={id}
          engagementName={engagement.name}
          onClose={() => setShowComposer(false)}
          onSaved={() => { setShowComposer(false); loadFindings(); }}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete engagement?"
        message={`"${engagement.name}" and all its manual findings will be permanently deleted. Automated findings will be unlinked but not removed.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => { if (!deleting) setConfirmDelete(false); }}
      />
      {deleteError && confirmDelete && (
        <div style={{
          position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
          background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)",
          borderRadius: 6, padding: "10px 16px", fontSize: 12, color: "var(--sev-critical)",
          zIndex: 1100, maxWidth: 400, textAlign: "center",
        }}>
          {deleteError}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmUnlink}
        title="Unlink scan?"
        message="The scan and its findings will be preserved. Automated findings from this scan will no longer appear in the engagement report."
        confirmLabel="Unlink"
        variant="warning"
        loading={unlinking}
        onConfirm={() => confirmUnlink && handleUnlink(confirmUnlink)}
        onCancel={() => { if (!unlinking) setConfirmUnlink(null); }}
      />

      {showLinkModal && (
        <LinkScanModal
          engagementId={id}
          onClose={() => setShowLinkModal(false)}
          onLinked={() => { setShowLinkModal(false); loadLinkedScans(); }}
        />
      )}
    </div>
  );
}

// ─── Link Scan Modal ──────────────────────────────────────────────────────────

function LinkScanModal({
  engagementId, onClose, onLinked,
}: {
  engagementId: string;
  onClose: () => void;
  onLinked: () => void;
}) {
  const [query, setQuery] = useState("");
  const [scans, setScans] = useState<any[]>([]);
  const [loadingScans, setLoadingScans] = useState(true);
  const [scanFetchError, setScanFetchError] = useState(false);
  const [linking, setLinking] = useState<string | null>(null);
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    (async () => {
      setLoadingScans(true);
      setScanFetchError(false);
      try {
        const res = await listScans({ limit: 200, unlinked: true });
        const raw = (res as any);
        const items = Array.isArray(raw) ? raw : (raw?.data ?? raw?.items ?? []);
        setScans(Array.isArray(items) ? items : []);
      } catch { setScanFetchError(true); }
      finally { setLoadingScans(false); }
    })();
  }, []);

  const filtered = query.trim()
    ? scans.filter(s =>
        s.target?.toLowerCase().includes(query.toLowerCase()) ||
        s.id?.toLowerCase().includes(query.toLowerCase())
      )
    : scans;

  async function doLink(scanId: string) {
    setLinking(scanId);
    setLinkError("");
    try {
      await EngagementsService.linkScan(engagementId, scanId);
      onLinked();
    } catch (e: any) {
      setLinkError(e?.error?.detail ?? e?.message ?? "Failed to link scan.");
      setLinking(null);
    }
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      background: "var(--bg-overlay)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24,
    }}>
      <div style={{
        width: "100%", maxWidth: 560,
        maxHeight: "calc(100vh - 48px)",
        background: "var(--bg-card)",
        border: "1px solid var(--border-default)",
        borderRadius: 14,
        boxShadow: "var(--shadow-xl)",
        display: "flex", flexDirection: "column",
        overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{
          padding: "16px 20px", flexShrink: 0,
          borderBottom: "1px solid var(--border-default)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 7,
              background: "var(--accent-subtle)", border: "1px solid var(--accent-border)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Link2 size={14} color="var(--accent-primary)" />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>Link Scan</p>
              <p style={{ margin: 0, fontSize: 11, color: "var(--text-muted)" }}>Select an unlinked scan to attach</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border-default)", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Search */}
        <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border-default)", flexShrink: 0 }}>
          <div style={{ position: "relative" }}>
            <Search size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
            <input
              type="text"
              placeholder="Filter by target or scan ID…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{
                width: "100%", padding: "7px 11px 7px 30px",
                border: "1px solid var(--border-default)", borderRadius: 6,
                fontSize: 12, color: "var(--text-primary)", background: "var(--bg-elevated)",
                outline: "none", boxSizing: "border-box",
              }}
              onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
              onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
            />
          </div>
        </div>

        {/* Scan list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 20px" }}>
          {linkError && (
            <div style={{ padding: "8px 12px", marginBottom: 10, background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", borderRadius: 6, color: "var(--sev-critical)", fontSize: 12 }}>
              {linkError}
            </div>
          )}

          {loadingScans ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-muted)", fontSize: 12, padding: "20px 0" }}>
              <Spinner size={14} /> Loading scans…
            </div>
          ) : scanFetchError ? (
            <div style={{ padding: "24px 0", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "var(--danger)" }}>Could not load scans. Check your connection and try again.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: "24px 0", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                {query ? "No scans match your filter." : "No unlinked scans available."}
              </p>
            </div>
          ) : (
            filtered.map(scan => (
              <div key={scan.id} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 12px", marginBottom: 6, borderRadius: 7,
                border: "1px solid var(--border-default)", background: "transparent",
                transition: "border-color 0.12s",
              }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = "var(--accent-border)")}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)")}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {scan.target}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 3 }}>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 3,
                      background: scan.status === "completed" ? "var(--status-success-bg)" : "var(--bg-elevated)",
                      color: scan.status === "completed" ? "var(--status-success)" : "var(--text-muted)",
                      border: `1px solid ${scan.status === "completed" ? "var(--success-border)" : "var(--border-default)"}`,
                      textTransform: "uppercase" as const, letterSpacing: "0.05em",
                    }}>
                      {scan.status}
                    </span>
                    {scan.findings_count != null && (
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{scan.findings_count} findings</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => doLink(scan.id)}
                  disabled={linking === scan.id}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 5,
                    padding: "6px 12px", borderRadius: 5, cursor: "pointer",
                    border: "1px solid var(--accent-border)", background: "var(--accent-subtle)",
                    color: "var(--accent-primary)", fontSize: 11, fontWeight: 700,
                    opacity: linking === scan.id ? 0.6 : 1, flexShrink: 0,
                  }}
                >
                  {linking === scan.id ? <Spinner size={11} /> : <Link2 size={11} />}
                  {linking === scan.id ? "Linking…" : "Link"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
