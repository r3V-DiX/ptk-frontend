'use client';

import { useState } from 'react';
import { Sparkle as Sparkles, X, ArrowLeft } from '@phosphor-icons/react';
import { ManualFindingsService } from '@/features/engagements/services/engagements.service';
import { Spinner } from './EngagementBadges';

const inputStyle: React.CSSProperties = {
  width: "100%", border: "1px solid var(--border-default)", borderRadius: 6,
  padding: "7px 11px", fontSize: 13, color: "var(--text-primary)", background: "var(--bg-card)",
  outline: "none", boxSizing: "border-box", transition: "border-color 0.12s",
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: "var(--text-secondary)",
  textTransform: "uppercase", letterSpacing: "0.05em",
  marginBottom: 4, display: "block",
};

export default function AIFindingComposer({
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

        {/* Body (scrollable) */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px" }}>
          {err && (
            <div style={{ padding: "8px 12px", marginBottom: 14, background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", borderRadius: 6, color: "var(--sev-critical)", fontSize: 12 }}>
              {err}
            </div>
          )}

          {/* Step 1: Notes */}
          {step === "notes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Paste raw notes — tool output, observations, URLs. AI generates title, severity, CVSS, remediation and more.
              </p>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={labelStyle}>Raw Notes *</span>
                  <span style={{ fontSize: 10, color: rawNotes.length >= 10 ? "var(--status-success)" : "var(--text-muted)" }}>
                    {rawNotes.length} chars
                  </span>
                </div>
                <textarea
                  value={rawNotes}
                  onChange={e => setRawNotes(e.target.value)}
                  rows={10}
                  style={{ ...inputStyle, resize: "vertical", borderColor: "var(--border-default)", fontSize: 13, lineHeight: 1.6 }}
                  placeholder={"• OTP endpoint, unlimited attempts, Burp Intruder, all 200\n• /api/users/{id} IDOR, no auth check\n• SQLi in login: ' OR 1=1-- bypasses auth"}
                  onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
                  onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
                />
              </div>
            </div>
          )}

          {/* Step 2: Review */}
          {step === "review" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <span style={labelStyle}>Title *</span>
                <input
                  value={form.title ?? ""}
                  onChange={e => f("title", e.target.value)}
                  style={{ ...inputStyle, fontWeight: 600, borderColor: "var(--border-default)" }}
                  onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
                  onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <span style={labelStyle}>Severity *</span>
                  <select
                    value={form.severity ?? "medium"}
                    onChange={e => f("severity", e.target.value)}
                    style={{ ...inputStyle, borderColor: "var(--border-default)" }}
                  >
                    {["critical","high","medium","low","info"].map(s => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span style={labelStyle}>CWE</span>
                  <input value={form.cwe_id ?? ""} onChange={e => f("cwe_id", e.target.value)} placeholder="CWE-307" style={{ ...inputStyle, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
                <div>
                  <span style={labelStyle}>OWASP</span>
                  <input value={form.owasp_category ?? ""} onChange={e => f("owasp_category", e.target.value)} placeholder="A07:2021" style={{ ...inputStyle, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 10 }}>
                <div>
                  <span style={labelStyle}>CVSS</span>
                  <input value={form.cvss_score ?? ""} onChange={e => f("cvss_score", e.target.value)} placeholder="7.5" style={{ ...inputStyle, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
                <div>
                  <span style={labelStyle}>Vector</span>
                  <input value={form.cvss_vector ?? ""} onChange={e => f("cvss_vector", e.target.value)} placeholder="AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N" style={{ ...inputStyle, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
                </div>
              </div>

              <div style={{ height: 1, background: "var(--border-default)" }} />

              <div>
                <span style={labelStyle}>Affected Endpoints</span>
                <input value={form.affected_endpoints ?? ""} onChange={e => f("affected_endpoints", e.target.value)} placeholder="/api/auth/otp/verify, /api/auth/login" style={{ ...inputStyle, borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 12 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              <div>
                <span style={labelStyle}>Description *</span>
                <textarea value={form.description ?? ""} onChange={e => f("description", e.target.value)} rows={4} style={{ ...inputStyle, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              <div>
                <span style={labelStyle}>Impact</span>
                <textarea value={form.impact ?? ""} onChange={e => f("impact", e.target.value)} rows={2} style={{ ...inputStyle, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              <div>
                <span style={labelStyle}>Steps to Reproduce</span>
                <textarea value={form.steps_to_reproduce ?? ""} onChange={e => f("steps_to_reproduce", e.target.value)} rows={4} style={{ ...inputStyle, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              <div>
                <span style={labelStyle}>Remediation</span>
                <textarea value={form.remediation_steps ?? ""} onChange={e => f("remediation_steps", e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical", borderColor: "var(--border-default)", lineHeight: 1.6 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>

              <div>
                <span style={labelStyle}>References</span>
                <textarea value={form.references ?? ""} onChange={e => f("references", e.target.value)} rows={2} placeholder="One URL per line" style={{ ...inputStyle, resize: "vertical", borderColor: "var(--border-default)", fontFamily: "var(--font-mono)", fontSize: 11 }} onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")} onBlur={e => (e.target.style.borderColor = "var(--border-default)")} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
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
