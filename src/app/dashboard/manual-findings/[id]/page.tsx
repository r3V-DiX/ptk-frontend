"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Trash2,
  Check,
  AlertTriangle,
} from "lucide-react";
import { ManualFindingsService, EngagementsService } from "@/features/engagements/services/engagements.service";
import { getOwaspOptions, getExtraFields, getStandardLabel } from "@/lib/config/engagement-types";

// ─── Severity config (CSS variables) ──────────────────────────────────────────
const SEV = {
  critical: { color: "var(--sev-critical)", bg: "var(--sev-critical-bg)", border: "var(--sev-critical-border)" },
  high:     { color: "var(--sev-high)",     bg: "var(--sev-high-bg)",     border: "var(--sev-high-border)"     },
  medium:   { color: "var(--sev-medium)",   bg: "var(--sev-medium-bg)",   border: "var(--sev-medium-border)"   },
  low:      { color: "var(--sev-low)",      bg: "var(--sev-low-bg)",      border: "var(--sev-low-border)"      },
  info:     { color: "var(--sev-info)",     bg: "var(--sev-info-bg)",     border: "var(--sev-info-border)"     },
} as const;

// ─── Shared styles ──────────────────────────────────────────────────────────────
const inputBase: React.CSSProperties = {
  width: "100%", border: "1px solid var(--border-default)", borderRadius: 6,
  padding: "8px 11px", fontSize: 13, color: "var(--text-primary)", background: "var(--bg-card)",
  outline: "none", boxSizing: "border-box", transition: "border-color 0.12s",
};
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: "var(--text-secondary)",
  textTransform: "uppercase", letterSpacing: "0.05em",
  marginBottom: 4, display: "block",
};
const sectionHeading: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, color: "var(--text-muted)",
  textTransform: "uppercase", letterSpacing: "0.07em",
  margin: "0 0 12px", padding: "0 0 8px",
  borderBottom: "1px solid var(--border-default)",
};

// ─── Small components ───────────────────────────────────────────────────────────

function SevBadge({ sev }: { sev: string }) {
  const s = SEV[sev as keyof typeof SEV] ?? SEV.info;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600,
      color: s.color, background: s.bg, border: `1px solid ${s.border}`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color }} />
      {sev.charAt(0).toUpperCase() + sev.slice(1)}
    </span>
  );
}

function Spinner({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--border-default)" strokeWidth="2" />
      <path d="M8 2a6 6 0 016 6" fill="none" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @media(max-width:599px){.mf-save-bar{padding:10px 16px !important;}}`}</style>
    </svg>
  );
}

function Skeleton({ w = "100%", h = 14, r = 6 }: { w?: string | number; h?: number; r?: number }) {
  return (
    <div className="skeleton" style={{ width: w, height: h, borderRadius: r }} />
  );
}

// Focus-aware input
function FInput({ label: l, mono, ...rest }: { label: string; mono?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [f, setF] = useState(false);
  return (
    <div>
      <label style={labelStyle}>{l}</label>
      <input
        {...rest}
        style={{ ...inputBase, borderColor: f ? "var(--accent-primary)" : "var(--border-default)", fontFamily: mono ? "var(--font-mono)" : undefined, ...rest.style }}
        onFocus={() => setF(true)} onBlur={() => setF(false)}
      />
    </div>
  );
}

// Focus-aware textarea
function FTextarea({ label: l, rows = 3, mono, note, ...rest }: { label: string; rows?: number; mono?: boolean; note?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [f, setF] = useState(false);
  return (
    <div>
      <label style={labelStyle}>{l}</label>
      <textarea
        {...rest}
        rows={rows}
        style={{ ...inputBase, resize: "vertical", borderColor: f ? "var(--accent-primary)" : "var(--border-default)", fontFamily: mono ? "var(--font-mono)" : undefined, fontSize: mono ? 12 : 13 }}
        onFocus={() => setF(true)} onBlur={() => setF(false)}
      />
      {note && <p style={{ margin: "3px 0 0", fontSize: 11, color: "var(--text-muted)" }}>{note}</p>}
    </div>
  );
}

// Section card
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "18px 20px", marginBottom: 12 }}>
      <p style={sectionHeading}>{title}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {children}
      </div>
    </div>
  );
}

// ─── Delete confirmation dialog ─────────────────────────────────────────────────

function DeleteDialog({ onConfirm, onCancel, deleting }: { onConfirm: () => void; onCancel: () => void; deleting: boolean }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "var(--bg-overlay)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 12, padding: "24px 28px", width: 380, boxShadow: "var(--shadow-xl)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <AlertTriangle size={18} color="var(--sev-critical)" />
          </div>
          <div>
            <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>Delete finding?</p>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              This permanently removes the finding from this engagement. This cannot be undone.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onCancel} style={{ padding: "8px 16px", background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 6, color: "var(--text-secondary)", fontSize: 13, cursor: "pointer" }}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={deleting} style={{ padding: "8px 16px", background: "var(--sev-critical)", border: "none", borderRadius: 6, color: "var(--text-inverse)", fontSize: 13, fontWeight: 600, cursor: deleting ? "not-allowed" : "pointer", opacity: deleting ? 0.7 : 1, display: "flex", alignItems: "center", gap: 6 }}>
            {deleting ? <><Spinner size={12} /> Deleting...</> : "Delete Finding"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main page ──────────────────────────────────────────────────────────────────

export default function FindingEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [finding, setFinding] = useState<Record<string, any> | null>(null);
  const [engagement, setEngagement] = useState<Record<string, any> | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const f = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));

  // Load finding
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await ManualFindingsService.get(id);
        const data: Record<string, any> = (res as any).data;
        setFinding(data);

        // Normalize array fields to strings for editing
        setForm({
          ...data,
          affected_endpoints: Array.isArray(data.affected_endpoints)
            ? data.affected_endpoints.join(", ")
            : (data.affected_endpoints ?? ""),
          references: Array.isArray(data.references)
            ? data.references.join("\n")
            : (data.references ?? ""),
          steps_to_reproduce: Array.isArray(data.steps_to_reproduce)
            ? data.steps_to_reproduce.join("\n")
            : (data.steps_to_reproduce ?? ""),
        });

        // Load engagement for context (type drives OWASP dropdown)
        if (data.engagement_id) {
          try {
            const eng = await EngagementsService.get(data.engagement_id);
            setEngagement((eng as any).data);
          } catch {
            // engagement context unavailable — OWASP dropdown will default to web_pentest
          }
        }
      } catch {
        setPageError("Could not load finding.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleSave() {
    if (!form.title?.trim()) { setFormError("Title is required."); return; }
    if (!form.description?.trim()) { setFormError("Description is required."); return; }
    setSaving(true); setFormError(""); setSaved(false);
    try {
      await ManualFindingsService.update(id, {
        ...form,
        affected_endpoints: form.affected_endpoints
          ? form.affected_endpoints.split(",").map((s: string) => s.trim()).filter(Boolean)
          : [],
        references: form.references
          ? form.references.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : [],
        steps_to_reproduce: form.steps_to_reproduce
          ? form.steps_to_reproduce.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : [],
        cvss_score: form.cvss_score ? parseFloat(form.cvss_score) : undefined,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: any) {
      setFormError(e?.error?.detail ?? e?.message ?? "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await ManualFindingsService.delete(id);
      const engId = finding?.engagement_id;
      router.push(engId ? `/dashboard/engagements/${engId}` : "/dashboard/engagements");
    } catch (e: any) {
      setFormError(e?.error?.detail ?? e?.message ?? "Delete failed.");
      setDeleting(false);
      setShowDelete(false);
    }
  }

  // Engagement type drives OWASP dropdown
  const engType = engagement?.type ?? "web_pentest";
  const owaspOptions = getOwaspOptions(engType);
  const standardLabel = getStandardLabel(engType);
  const extraFields = getExtraFields(engType);

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ background: "var(--bg-card)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 32px" }}>
        <Skeleton w={200} h={12} />
        <div style={{ marginTop: 20 }}><Skeleton w={340} h={22} /></div>
        <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 12 }}>
          {[...Array(4)].map((_, i) => <Skeleton key={i} h={80} r={8} />)}
        </div>
      </div>
    </div>
  );

  if (pageError || !finding) return (
    <div style={{ padding: 40, background: "var(--bg-card)", minHeight: "100vh", color: "var(--sev-critical)", fontSize: 13 }}>
      {pageError || "Finding not found."}
    </div>
  );

  const engagementId = finding.engagement_id;

  return (
    <div style={{ background: "var(--bg-elevated)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 32px 64px" }}>

        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 20, fontSize: 12, color: "var(--text-muted)" }}>
          <Link href="/dashboard/engagements" style={{ color: "var(--text-muted)", textDecoration: "none" }}>Engagements</Link>
          <span>/</span>
          {engagementId && (
            <>
              <Link href={`/dashboard/engagements/${engagementId}`} style={{ color: "var(--text-muted)", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                <ArrowLeft size={12} />
                {engagement?.name ?? "Engagement"}
              </Link>
              <span>/</span>
            </>
          )}
          <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>Edit Finding</span>
        </div>

        {/* Page header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 22, gap: 16, background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "16px 20px" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
              <SevBadge sev={form.severity ?? finding.severity} />
              {finding.owasp_category && (
                <span style={{ fontSize: 11, padding: "2px 7px", borderRadius: 3, background: "var(--accent-subtle)", color: "var(--accent-primary)", border: "1px solid var(--accent-border)", fontFamily: "var(--font-mono)", fontWeight: 600 }}>
                  {finding.owasp_category}
                </span>
              )}
              {finding.cwe_id && (
                <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>{finding.cwe_id}</span>
              )}
            </div>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.01em", lineHeight: 1.3 }}>
              {form.title ?? finding.title}
            </h1>
            {engagement && (
              <p style={{ margin: "4px 0 0", fontSize: 11, color: "var(--text-muted)" }}>
                {engagement.name} · {standardLabel}
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            <button
              onClick={() => setShowDelete(true)}
              style={{ padding: "8px 12px", background: "var(--bg-card)", border: "1px solid var(--sev-critical-border)", borderRadius: 6, color: "var(--sev-critical)", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "background 0.12s" }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "var(--sev-critical-bg)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "var(--bg-card)")}
            >
              <Trash2 size={13} />
              Delete
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{ padding: "8px 16px", background: saved ? "var(--status-success)" : "var(--accent-primary)", border: "none", borderRadius: 6, color: "var(--text-inverse)", fontSize: 13, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 6, transition: "background 0.2s", opacity: saving ? 0.8 : 1, minWidth: 100 }}
              onMouseEnter={e => { if (!saving && !saved) (e.currentTarget as HTMLElement).style.background = "var(--accent-primary-hover)"; }}
              onMouseLeave={e => { if (!saving && !saved) (e.currentTarget as HTMLElement).style.background = "var(--accent-primary)"; }}
            >
              {saving  ? <><Spinner size={13} /> Saving...</> : null}
              {saved   ? <><Check size={13} /> Saved</> : null}
              {!saving && !saved ? "Save Changes" : null}
            </button>
          </div>
        </div>

        {/* Error banner */}
        {formError && (
          <div style={{ padding: "10px 14px", background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", borderRadius: 6, color: "var(--sev-critical)", fontSize: 12, marginBottom: 12 }}>
            {formError}
          </div>
        )}

        {/* ── Section 1: Core classification ─────────────────────────────────── */}
        <Section title="Classification">
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 12 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <FInput label="Title *" value={form.title ?? ""} onChange={e => f("title", e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Severity *</label>
              <select
                value={form.severity ?? "medium"}
                onChange={e => f("severity", e.target.value)}
                style={{ ...inputBase, borderColor: "var(--border-default)" }}
              >
                {["critical","high","medium","low","info"].map(s => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <select
                value={form.status ?? "open"}
                onChange={e => f("status", e.target.value)}
                style={{ ...inputBase, borderColor: "var(--border-default)" }}
              >
                {["open","fixed","accepted_risk","false_positive"].map(s => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </select>
            </div>
            <div>
              <FInput label="CWE ID" value={form.cwe_id ?? ""} onChange={e => f("cwe_id", e.target.value)} placeholder="CWE-307" mono />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={labelStyle}>{standardLabel} Category</label>
              {owaspOptions.length > 0 ? (
                <select
                  value={form.owasp_category ?? ""}
                  onChange={e => f("owasp_category", e.target.value)}
                  style={{ ...inputBase, borderColor: "var(--border-default)" }}
                >
                  <option value="">— Select category —</option>
                  {owaspOptions.map(o => (
                    <option key={o.code} value={o.code}>{o.code} — {o.label}</option>
                  ))}
                </select>
              ) : (
                <FInput label="" value={form.owasp_category ?? ""} onChange={e => f("owasp_category", e.target.value)} placeholder="e.g. T1078, CVE-2024-1234" mono />
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10 }}>
              <FInput label="CVSS Score" value={form.cvss_score ?? ""} onChange={e => f("cvss_score", e.target.value)} placeholder="7.5" />
              <FInput label="CVSS Vector" value={form.cvss_vector ?? ""} onChange={e => f("cvss_vector", e.target.value)} placeholder="AV:N/AC:L/..." mono />
            </div>
          </div>
        </Section>

        {/* ── Section 2: Scope ───────────────────────────────────────────────── */}
        <Section title="Scope">
          <FInput
            label="Affected Endpoints (comma-separated)"
            value={form.affected_endpoints ?? ""}
            onChange={e => f("affected_endpoints", e.target.value)}
            placeholder="/api/auth/otp/verify, /api/auth/login"
            mono
          />

          {/* Extra fields driven by engagement type */}
          {extraFields.includes("affected_platform") && (
            <div>
              <label style={labelStyle}>Affected Platform</label>
              <select value={form.affected_platform ?? ""} onChange={e => f("affected_platform", e.target.value)} style={{ ...inputBase, borderColor: "var(--border-default)" }}>
                <option value="">— Select —</option>
                <option value="ios">iOS</option>
                <option value="android">Android</option>
                <option value="both">Both</option>
              </select>
            </div>
          )}
          {extraFields.includes("file_path") && (
            <div style={{ display: "grid", gridTemplateColumns: "3fr 1fr", gap: 10 }}>
              <FInput label="File Path" value={form.file_path ?? ""} onChange={e => f("file_path", e.target.value)} placeholder="src/auth/otp.py" mono />
              <FInput label="Line Number" value={form.line_number ?? ""} onChange={e => f("line_number", e.target.value)} placeholder="142" mono />
            </div>
          )}
          {extraFields.includes("affected_component") && (
            <FInput label="Affected Component" value={form.affected_component ?? ""} onChange={e => f("affected_component", e.target.value)} placeholder="Authentication module" />
          )}
          {extraFields.includes("firmware_version") && (
            <FInput label="Firmware Version" value={form.firmware_version ?? ""} onChange={e => f("firmware_version", e.target.value)} placeholder="v2.3.1" mono />
          )}
          {extraFields.includes("cve_id") && (
            <FInput label="CVE ID" value={form.cve_id ?? ""} onChange={e => f("cve_id", e.target.value)} placeholder="CVE-2024-12345" mono />
          )}
          {extraFields.includes("mitre_technique_id") && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <FInput label="MITRE Technique ID" value={form.mitre_technique_id ?? ""} onChange={e => f("mitre_technique_id", e.target.value)} placeholder="T1078" mono />
              <FInput label="Kill Chain Phase" value={form.kill_chain_phase ?? ""} onChange={e => f("kill_chain_phase", e.target.value)} placeholder="Privilege Escalation" />
            </div>
          )}
          {extraFields.includes("http_method") && (
            <div>
              <label style={labelStyle}>HTTP Method</label>
              <select value={form.http_method ?? ""} onChange={e => f("http_method", e.target.value)} style={{ ...inputBase, borderColor: "var(--border-default)", width: "auto", minWidth: 140 }}>
                <option value="">— Any —</option>
                {["GET","POST","PUT","PATCH","DELETE","OPTIONS","HEAD"].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          )}

          <FInput
            label="Prerequisites"
            value={form.prerequisites ?? ""}
            onChange={e => f("prerequisites", e.target.value)}
            placeholder="Valid credentials, URL of the target application"
          />
        </Section>

        {/* ── Section 3: Finding detail ──────────────────────────────────────── */}
        <Section title="Finding detail">
          <FTextarea label="Description *" rows={5} value={form.description ?? ""} onChange={e => f("description", e.target.value)} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FTextarea label="Actual Result" rows={4} value={form.actual_result ?? ""} onChange={e => f("actual_result", e.target.value)} />
            <FTextarea label="Expected Result" rows={4} value={form.expected_result ?? ""} onChange={e => f("expected_result", e.target.value)} />
          </div>
          <FTextarea label="Impact" rows={4} value={form.impact ?? ""} onChange={e => f("impact", e.target.value)} />
        </Section>

        {/* ── Section 4: Reproduction ───────────────────────────────────────── */}
        <Section title="Steps to Reproduce">
          <FTextarea
            label="Steps (one per line)"
            rows={7}
            value={form.steps_to_reproduce ?? ""}
            onChange={e => f("steps_to_reproduce", e.target.value)}
            placeholder={"1. Navigate to the login page\n2. Enter valid credentials\n3. Capture OTP request in Burp Suite\n4. Send to Intruder, iterate OTP values\n5. Observe unlimited attempts allowed"}
            note="One step per line — numbered automatically in the report"
          />
        </Section>

        {/* ── Section 5: Remediation ────────────────────────────────────────── */}
        <Section title="Remediation">
          <FTextarea label="Remediation Steps" rows={6} value={form.remediation_steps ?? ""} onChange={e => f("remediation_steps", e.target.value)} />
          <div>
            <label style={labelStyle}>References (one URL per line)</label>
            <textarea
              rows={4}
              value={form.references ?? ""}
              onChange={e => f("references", e.target.value)}
              placeholder={"https://owasp.org/www-community/controls/Blocking_Brute_Force_Attacks\nhttps://cwe.mitre.org/data/definitions/307.html"}
              style={{ ...inputBase, resize: "vertical", fontFamily: "var(--font-mono)", fontSize: 12, borderColor: "var(--border-default)" }}
              onFocus={e => (e.target.style.borderColor = "var(--accent-primary)")}
              onBlur={e => (e.target.style.borderColor = "var(--border-default)")}
            />
          </div>
        </Section>

        {/* ── Section 6: Internal notes ─────────────────────────────────────── */}
        <Section title="Internal notes">
          <div>
            <label style={labelStyle}>Tester Notes</label>
            <textarea
              rows={3}
              value={form.tester_notes ?? ""}
              onChange={e => f("tester_notes", e.target.value)}
              placeholder="Notes for internal use — not included in the client report"
              style={{ ...inputBase, resize: "vertical", background: "var(--sev-medium-bg)", borderColor: "var(--sev-medium-border)", fontSize: 13 }}
              onFocus={e => (e.target.style.borderColor = "var(--sev-medium)")}
              onBlur={e => (e.target.style.borderColor = "var(--sev-medium-border)")}
            />
            <p style={{ margin: "3px 0 0", fontSize: 11, color: "var(--text-muted)" }}>Not included in client-facing reports</p>
          </div>
        </Section>

        {/* Sticky save bar at bottom */}
        <div className="mf-save-bar" style={{
          position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 20,
          background: "var(--bg-card)", backdropFilter: "blur(8px)",
          borderTop: "1px solid var(--border-default)", padding: "12px 32px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {formError && <span style={{ fontSize: 12, color: "var(--sev-critical)" }}>{formError}</span>}
            {saved && (
              <span style={{ fontSize: 12, color: "var(--status-success)", display: "flex", alignItems: "center", gap: 4 }}>
                <Check size={13} /> Changes saved
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {engagementId && (
              <Link
                href={`/dashboard/engagements/${engagementId}`}
                style={{ padding: "8px 16px", background: "var(--bg-card)", border: "1px solid var(--border-default)", borderRadius: 6, color: "var(--text-secondary)", fontSize: 13, textDecoration: "none", fontWeight: 500 }}
              >
                ← Back to Engagement
              </Link>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              style={{ padding: "8px 20px", background: saved ? "var(--status-success)" : "var(--accent-primary)", border: "none", borderRadius: 6, color: "var(--text-inverse)", fontSize: 13, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 6, opacity: saving ? 0.8 : 1, minWidth: 120, justifyContent: "center" }}
            >
              {saving ? <><Spinner size={13} /> Saving...</> : saved ? <><Check size={13} /> Saved</> : "Save Changes"}
            </button>
          </div>
        </div>

      </div>

      {showDelete && (
        <DeleteDialog
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
          deleting={deleting}
        />
      )}
    </div>
  );
}
