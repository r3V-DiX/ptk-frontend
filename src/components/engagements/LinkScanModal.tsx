'use client';

import { useState, useEffect } from 'react';
import { Link as Link2, X, MagnifyingGlass as Search } from '@phosphor-icons/react';
import { EngagementsService } from '@/features/engagements/services/engagements.service';
import { listScans } from '@/features/scans/services/scans.service';
import { Spinner } from './EngagementBadges';

export default function LinkScanModal({
  engagementId,
  onClose,
  onLinked,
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
            type="button"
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
                  type="button"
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
