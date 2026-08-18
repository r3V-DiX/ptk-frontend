"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sparkle as Sparkles, ShieldWarning as ShieldAlert } from "@phosphor-icons/react";
import { useSetBreadcrumb } from "@/contexts/breadcrumb-context";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/engagements/EngagementBadges";
import EngagementHeaderCard from "@/components/engagements/EngagementHeaderCard";
import EngagementStatsBar from "@/components/engagements/EngagementStatsBar";
import SeveritySection from "@/components/engagements/SeveritySection";
import EngagementLinkedScans from "@/components/engagements/EngagementLinkedScans";
import EngagementScopeSection from "@/components/engagements/EngagementScopeSection";
import AIFindingComposer from "@/components/engagements/AIFindingComposer";
import LinkScanModal from "@/components/engagements/LinkScanModal";
import { useEngagementData } from "@/components/engagements/hooks/useEngagementData";

export default function EngagementDetailPage() {
  const { id } = useParams<{ id: string }>();

  const {
    engagement,
    summary,
    client,
    findings,
    findingsError,
    loading,
    pageError,
    linkedScans,
    loadingLinkedScans,
    linkedScansError,
    confirmDelete,
    setConfirmDelete,
    deleting,
    deleteError,
    setDeleteError,
    confirmUnlink,
    setConfirmUnlink,
    unlinking,
    loadFindings,
    loadLinkedScans,
    updateStatus,
    handleDelete,
    handleUnlink,
    findingsBySev,
  } = useEngagementData(id);

  const [showComposer, setShowComposer] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);

  useSetBreadcrumb(id, engagement?.name);

  if (loading) {
    return (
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
  }

  if (pageError || !engagement) {
    return (
      <div style={{ padding: 40, background: "var(--bg-elevated)", minHeight: "100vh", color: "var(--sev-critical)", fontSize: 13 }}>
        {pageError || "Engagement not found."}
      </div>
    );
  }

  return (
    <div style={{ background: "var(--bg-elevated)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 32px 80px" }}>
        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 20, fontSize: 12, color: "var(--text-muted)" }}>
          <Link
            href="/dashboard/engagements"
            style={{ color: "var(--text-muted)", textDecoration: "none", display: "flex", alignItems: "center", gap: 4, transition: "color 0.1s" }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            <ArrowLeft size={12} /> Engagements
          </Link>
          <span style={{ color: "var(--border-default)" }}>/</span>
          <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{engagement.name}</span>
        </div>

        {/* Page header card */}
        <EngagementHeaderCard
          engagement={engagement}
          client={client}
          id={id}
          onUpdateStatus={updateStatus}
          onOpenDelete={() => { setDeleteError(""); setConfirmDelete(true); }}
        />

        {/* Stats bar */}
        <EngagementStatsBar sev={summary?.open_by_severity} />

        {/* Scope description */}
        <EngagementScopeSection
          scopeDescription={engagement.scope_description}
          scopeTargets={engagement.scope_targets}
          scopeExclusions={engagement.scope_exclusions}
        />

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
              type="button"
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
                type="button"
                onClick={() => setShowComposer(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 18px", background: "var(--accent-primary)", border: "none", borderRadius: 6, color: "var(--text-inverse)", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              >
                <Sparkles size={13} /> Add Finding
              </button>
            </div>
          ) : (
            <>
              {(["critical", "high", "medium", "low", "info"] as const).map(sev => (
                <SeveritySection key={sev} sev={sev} findings={findingsBySev[sev] ?? []} onRefresh={loadFindings} />
              ))}
            </>
          )}
        </div>

        {/* Linked Scans */}
        <EngagementLinkedScans
          linkedScans={linkedScans}
          loadingLinkedScans={loadingLinkedScans}
          linkedScansError={linkedScansError}
          onOpenLinkModal={() => setShowLinkModal(true)}
          onOpenUnlinkConfirm={setConfirmUnlink}
          onRetry={loadLinkedScans}
        />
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
        variant="danger"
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
