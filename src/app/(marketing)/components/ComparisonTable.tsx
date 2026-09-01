'use client';

import { FadeUp } from './motion';

const ROWS = [
  { feature: 'Unified multi-tool pipeline',   ptk: { text: '✓ 20+ Engines',        type: 'check'   }, intruder: { text: '✗ Limited',     type: 'cross'   }, pentest: { text: 'Partial',         type: 'partial' }, astra: { text: 'Partial',         type: 'partial' } },
  { feature: 'AI root cause & blast radius',  ptk: { text: '✓ Per-finding',        type: 'check'   }, intruder: { text: '✗ None',        type: 'cross'   }, pentest: { text: '✗ None',          type: 'cross'   }, astra: { text: '✗ None',          type: 'cross'   } },
  { feature: 'Threat Exposure Graph',         ptk: { text: '✓ Live Topology',      type: 'check'   }, intruder: { text: '✗ None',        type: 'cross'   }, pentest: { text: '✗ None',          type: 'cross'   }, astra: { text: '✗ None',          type: 'cross'   } },
  { feature: 'White-label Report Studio',     ptk: { text: '✓ Drag-and-Drop',      type: 'check'   }, intruder: { text: 'Limited',       type: 'partial' }, pentest: { text: 'Partial',         type: 'partial' }, astra: { text: 'Limited',         type: 'partial' } },
  { feature: 'Passive OSINT (Shodan/Censys)', ptk: { text: '✓ Built-in',           type: 'check'   }, intruder: { text: '✗ None',        type: 'cross'   }, pentest: { text: '✗ None',          type: 'cross'   }, astra: { text: '✗ None',          type: 'cross'   } },
  { feature: 'Bulk 500-target concurrency',   ptk: { text: '✓ Celery Distributed', type: 'check'   }, intruder: { text: '✗ Limited',     type: 'cross'   }, pentest: { text: 'Credit-metered',  type: 'partial' }, astra: { text: '✗ Limited',       type: 'cross'   } },
  { feature: 'Multi-client RoE scoping',      ptk: { text: '✓ Built-in (RBAC)',    type: 'check'   }, intruder: { text: 'Partial',       type: 'partial' }, pentest: { text: '✓ Yes',           type: 'check'   }, astra: { text: 'Partial',         type: 'partial' } },
  { feature: 'Free community tier',           ptk: { text: '✓ Free to start',      type: 'check'   }, intruder: { text: '✗ $260+/mo',    type: 'cross'   }, pentest: { text: 'Trial only',      type: 'partial' }, astra: { text: '✗ $1,999/yr',     type: 'cross'   } },
];

const AI_ROWS = new Set(['AI root cause & blast radius', 'Threat Exposure Graph', 'White-label Report Studio']);
type CellType = 'check' | 'cross' | 'partial' | 'roadmap';

const CELL_COLOR: Record<CellType, string> = {
  check:   'var(--mk-success)',
  cross:   'var(--mk-text-sub)',
  partial: 'var(--mk-text-muted)',
  roadmap: 'var(--mk-warning)',
};

export default function ComparisonTable() {
  return (
    <section id="comparison" className="mk-section" style={{
      background: 'var(--mk-bg)', borderTop: '1px solid var(--mk-border)',
      borderBottom: '1px solid var(--mk-border)',
    }}>
      <div className="mk-container">
        <FadeUp style={{ maxWidth: 880, marginBottom: 28 }}>
          <div className="mk-label">Compare</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(22px, 2.7vw, 34px)', color: 'var(--mk-text)', marginBottom: 10, lineHeight: 1.2 }}>
            Why Pentoolkit?
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0, maxWidth: 680 }}>
            We&apos;re honest about the tradeoffs. The AI layer and price point are where PTK is genuinely different.
          </p>
        </FadeUp>

        <FadeUp delay={100} style={{ overflowX: 'auto', borderRadius: 'var(--mk-radius-lg)', border: '1px solid var(--mk-border)', boxShadow: 'var(--mk-shadow-md)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mk-font-sans)', fontSize: 13, minWidth: 640 }}>
            <thead>
              <tr>
                {(['Feature', 'Pentoolkit', 'Intruder', 'Pentest-Tools', 'Astra'] as const).map((h, i) => (
                  <th key={h} style={{
                    padding: '14px 20px', textAlign: 'left',
                    borderBottom: '1px solid var(--mk-border)',
                    color: i === 1 ? 'var(--mk-accent-text)' : 'var(--mk-text-sub)',
                    fontSize: 11, letterSpacing: '0.08em', fontWeight: 700,
                    textTransform: 'uppercase',
                    background: i === 1 ? 'var(--mk-accent-dim)' : 'var(--mk-bg-elevated)',
                    whiteSpace: 'nowrap',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, ri) => {
                const isAiRow = AI_ROWS.has(row.feature);
                return (
                  <tr key={row.feature} style={{
                    background: isAiRow
                      ? 'rgba(99,102,241,0.04)'
                      : ri % 2 === 0 ? 'var(--mk-bg-card)' : 'var(--mk-bg-elevated)',
                  }}>
                    <td style={{
                      padding: '11px 20px',
                      borderBottom: '1px solid var(--mk-border-dim)',
                      color: isAiRow ? 'var(--mk-text)' : 'var(--mk-text-muted)',
                      fontWeight: isAiRow ? 600 : 400,
                      whiteSpace: 'nowrap',
                    }}>
                      {isAiRow && (
                        <span style={{
                          display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
                          background: 'var(--mk-accent)', marginRight: 8, verticalAlign: 'middle',
                          marginBottom: 1,
                        }} />
                      )}
                      {row.feature}
                    </td>
                    {[row.ptk, row.intruder, row.pentest, row.astra].map((cell, ci) => (
                      <td key={ci} style={{
                        padding: '11px 20px',
                        borderBottom: '1px solid var(--mk-border-dim)',
                        color: CELL_COLOR[cell.type as CellType],
                        fontSize: 12,
                        background: ci === 0 ? 'rgba(99,102,241,0.05)' : 'transparent',
                        fontWeight: ci === 0 ? 600 : 400,
                        whiteSpace: 'nowrap',
                      }}>
                        {cell.text}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </FadeUp>

        <FadeUp delay={150} style={{ marginTop: 14, fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)' }}>
          ● AI rows = Pentoolkit differentiators · Production-ready capabilities active across all cloud workspaces.
        </FadeUp>
      </div>
    </section>
  );
}
