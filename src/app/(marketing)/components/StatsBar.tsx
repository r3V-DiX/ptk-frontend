'use client';

import { useInView, useCounter } from './motion';

const STATS = [
  { number: '20+', target: 20,   suffix: '+', label: 'Integrated Tools',    sub: 'Network, Web, Recon & OSINT' },
  { number: null,  target: null, suffix: '',  label: 'AI Finding Analysis', sub: 'Root-cause & blast radius', display: 'Smart' },
  { number: null,  target: null, suffix: '',  label: 'Report Studio',       sub: 'White-label PDF & CSV deliverables', display: 'Instant' },
  { number: null,  target: null, suffix: '',  label: 'Free to Start',       sub: 'Zero setup, cloud-managed', display: 'Free' },
];

function StatCell({ stat, index, inView }: { stat: typeof STATS[number]; index: number; inView: boolean }) {
  const count = useCounter(stat.target ?? 0, 1200 + index * 150, inView);
  const display = stat.target !== null ? `${count}${stat.suffix}` : stat.display;

  return (
    <div style={{
      padding: '40px 32px',
      borderRight: index < STATS.length - 1 ? '1px solid var(--mk-border)' : 'none',
      opacity: inView ? 1 : 0,
      transform: inView ? 'translateY(0)' : 'translateY(12px)',
      transition: `opacity 0.5s ease ${index * 100}ms, transform 0.5s ease ${index * 100}ms`,
    }}>
      <div style={{
        fontFamily: 'var(--mk-font-sans)',
        fontSize: (display ?? '').length > 4 ? 32 : 48,
        fontWeight: 700,
        color: 'var(--mk-accent)', lineHeight: 1, marginBottom: 8,
        letterSpacing: '-0.04em',
      }}>
        {display}
      </div>
      <div style={{
        fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 500,
        color: 'var(--mk-text-muted)',
        marginBottom: 4,
      }}>
        {stat.label}
      </div>
      <div style={{
        fontFamily: 'var(--mk-font-sans)', fontSize: 13,
        color: 'var(--mk-text-sub)',
      }}>
        {stat.sub}
      </div>
    </div>
  );
}

export default function StatsBar() {
  const { ref, inView } = useInView();

  return (
    <div ref={ref} style={{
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
            <StatCell key={s.label} stat={s} index={i} inView={inView} />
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
