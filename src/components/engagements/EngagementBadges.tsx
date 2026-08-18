'use client';

import React from 'react';
import { SEV, STATUS_STYLES } from './types';

export function SevBadge({ sev }: { sev: string }) {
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

export function StatusBadge({ status }: { status: string }) {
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

export function Spinner({ size = 16, color = "var(--accent-primary)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--border-default)" strokeWidth="2" />
      <path d="M8 2a6 6 0 016 6" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </svg>
  );
}

export function StatCard({ sev, count }: { sev: string; count: number }) {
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

export function Skeleton({ w = "100%", h = 14, r = 6 }: { w?: string | number; h?: number; r?: number }) {
  return (
    <div className="skeleton" style={{ width: w, height: h, borderRadius: r }} />
  );
}
