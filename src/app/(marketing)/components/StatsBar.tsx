'use client';

const STATS = [
  { number: '20+',    label: 'Security tools',     sub: 'Professional tools, zero config'    },
  { number: '4',      label: 'AI layers built-in',  sub: 'Insights · Fix · Suggest · Briefing' },
  { number: 'Every',  label: 'Scan explained',      sub: 'Plain-language AI analysis'         },
  { number: 'Free',   label: 'To get started',      sub: 'No subscription, no per-scan limits' },
];

export default function StatsBar() {
  return (
    <div style={{
      borderTop:    '1px solid var(--mk-border)',
      borderBottom: '1px solid var(--mk-border)',
      background:   'var(--mk-bg-card)',
    }}>
      <div className="mk-container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
        }} className="mk-stats-grid">
          {STATS.map((s, i) => (
            <div key={s.label} style={{
              padding: '40px 32px',
              borderRight: i < STATS.length - 1 ? '1px solid var(--mk-border)' : 'none',
            }}>
              <div style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: s.number.length > 4 ? 32 : 48,
                fontWeight: 700,
                color: 'var(--mk-accent)', lineHeight: 1, marginBottom: 8,
                letterSpacing: '-0.04em',
              }}>
                {s.number}
              </div>
              <div style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 500,
                color: 'var(--mk-text-muted)',
                marginBottom: 4,
              }}>
                {s.label}
              </div>
              <div style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 13,
                color: 'var(--mk-text-sub)',
              }}>
                {s.sub}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .mk-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .mk-stats-grid > div:nth-child(2) {
            border-right: none !important;
          }
          .mk-stats-grid > div:nth-child(3),
          .mk-stats-grid > div:nth-child(4) {
            border-top: 1px solid var(--mk-border);
          }
        }
        @media (max-width: 480px) {
          .mk-stats-grid {
            grid-template-columns: 1fr !important;
          }
          .mk-stats-grid > div {
            border-right: none !important;
            border-top: 1px solid var(--mk-border) !important;
          }
          .mk-stats-grid > div:first-child {
            border-top: none !important;
          }
        }
      `}</style>
    </div>
  );
}
