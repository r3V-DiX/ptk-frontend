'use client';

import { StatCard } from './EngagementBadges';

export default function EngagementStatsBar({
  sev,
}: {
  sev?: {
    critical?: number;
    high?: number;
    medium?: number;
    low?: number;
    info?: number;
  };
}) {
  if (!sev) return null;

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
}
