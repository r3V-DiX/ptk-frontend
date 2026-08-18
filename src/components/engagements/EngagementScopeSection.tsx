'use client';

import { Lock } from '@phosphor-icons/react';

export default function EngagementScopeSection({
  scopeDescription,
  scopeTargets,
  scopeExclusions,
}: {
  scopeDescription?: string | null;
  scopeTargets?: string[];
  scopeExclusions?: string[];
}) {
  const hasTargetsOrExclusions = (scopeTargets?.length ?? 0) > 0 || (scopeExclusions?.length ?? 0) > 0;

  return (
    <>
      {scopeDescription && (
        <div style={{
          backgroundColor: "var(--bg-card)", border: "1px solid var(--border-default)",
          borderRadius: 8, padding: "16px 18px", marginBottom: 20,
        }}>
          <p style={{ margin: "0 0 6px", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Scope Description
          </p>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7 }}>
            {scopeDescription}
          </p>
        </div>
      )}

      {hasTargetsOrExclusions && (
        <div style={{ border: "1px solid var(--border-default)", borderRadius: 8, padding: 18, marginBottom: 24, backgroundColor: "var(--bg-card)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
            <Lock size={12} color="var(--text-muted)" />
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-primary)" }}>Scope</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {(scopeTargets?.length ?? 0) > 0 && (
              <div>
                <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                  In Scope ({scopeTargets!.length})
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {scopeTargets!.map((t, i) => (
                    <span key={i} style={{ fontSize: 11, padding: "2px 7px", background: "var(--status-success-bg)", border: "1px solid var(--success-border)", borderRadius: 4, color: "var(--status-success)", fontFamily: "var(--font-mono)" }}>{t}</span>
                  ))}
                </div>
              </div>
            )}
            {(scopeExclusions?.length ?? 0) > 0 && (
              <div>
                <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                  Excluded ({scopeExclusions!.length})
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {scopeExclusions!.map((t, i) => (
                    <span key={i} style={{ fontSize: 11, padding: "2px 7px", background: "var(--sev-critical-bg)", border: "1px solid var(--sev-critical-border)", borderRadius: 4, color: "var(--sev-critical)", fontFamily: "var(--font-mono)" }}>{t}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
