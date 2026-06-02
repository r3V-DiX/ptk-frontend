'use client';

const ROWS = [
  { feature: 'Free to start',         ptk: { text: '✓ Yes',          type: 'check'   }, intruder: { text: '✗ Paid only',   type: 'cross'   }, pentest: { text: 'Trial only',    type: 'partial' }, astra: { text: '✗ Paid only',   type: 'cross'   } },
  { feature: 'Cost',                  ptk: { text: 'Free plan',      type: 'check'   }, intruder: { text: '$260–2,880/yr', type: 'cross'   }, pentest: { text: 'Credit-based',  type: 'partial' }, astra: { text: '$1,999+/yr',    type: 'cross'   } },
  { feature: 'AI scan insights',      ptk: { text: '✓ Built-in',     type: 'check'   }, intruder: { text: 'Partial',        type: 'partial' }, pentest: { text: '✗',            type: 'cross'   }, astra: { text: '✗',            type: 'cross'   } },
  { feature: 'AI remediation',        ptk: { text: '✓ Per-finding',  type: 'check'   }, intruder: { text: '✗',             type: 'cross'   }, pentest: { text: '✗',            type: 'cross'   }, astra: { text: '✗',            type: 'cross'   } },
  { feature: 'AI daily briefing',     ptk: { text: '✓ Yes',          type: 'check'   }, intruder: { text: '✗',             type: 'cross'   }, pentest: { text: '✗',            type: 'cross'   }, astra: { text: '✗',            type: 'cross'   } },
  { feature: 'AI in reports',         ptk: { text: '✓ Yes',          type: 'check'   }, intruder: { text: '✗',             type: 'cross'   }, pentest: { text: '✗',            type: 'cross'   }, astra: { text: '✗',            type: 'cross'   } },
  { feature: 'Raw tool output',       ptk: { text: '✓ Full access',  type: 'check'   }, intruder: { text: '✗ Hidden',      type: 'cross'   }, pentest: { text: 'Partial',        type: 'partial' }, astra: { text: '✗ Hidden',      type: 'cross'   } },
  { feature: 'Full tool config',      ptk: { text: '✓ Full',         type: 'check'   }, intruder: { text: 'Limited',        type: 'partial' }, pentest: { text: 'Limited',        type: 'partial' }, astra: { text: 'Limited',        type: 'partial' } },
  { feature: 'Bulk 500 targets',      ptk: { text: '✓ Yes',          type: 'check'   }, intruder: { text: 'Limited',        type: 'partial' }, pentest: { text: 'Limited',        type: 'partial' }, astra: { text: 'Limited',        type: 'partial' } },
  { feature: 'Subdomain Mapper flow', ptk: { text: '✓ Built-in',     type: 'check'   }, intruder: { text: '✗',             type: 'cross'   }, pentest: { text: '✗',            type: 'cross'   }, astra: { text: '✗',            type: 'cross'   } },
  { feature: 'Scheduled scans',       ptk: { text: '✓ Yes',          type: 'check'   }, intruder: { text: '✓ Yes',          type: 'check'   }, pentest: { text: '✓ Yes',          type: 'check'   }, astra: { text: '✓ Yes',          type: 'check'   } },
  { feature: 'PDF reports',           ptk: { text: '✓ Yes',          type: 'check'   }, intruder: { text: '✓ Yes',          type: 'check'   }, pentest: { text: '✓ Yes',          type: 'check'   }, astra: { text: '✓ Yes',          type: 'check'   } },
  { feature: 'Team collaboration',    ptk: { text: 'Roadmap',        type: 'roadmap' }, intruder: { text: '✓ Yes',          type: 'check'   }, pentest: { text: '✓ Yes',          type: 'check'   }, astra: { text: '✓ Yes',          type: 'check'   } },
  { feature: 'Compliance reports',    ptk: { text: 'Roadmap',        type: 'roadmap' }, intruder: { text: '✓ Yes',          type: 'check'   }, pentest: { text: 'Partial',        type: 'partial' }, astra: { text: '✓ Yes',          type: 'check'   } },
];

const AI_ROWS = ['AI scan insights', 'AI remediation', 'AI daily briefing', 'AI in reports'];

type CellType = 'check' | 'cross' | 'partial' | 'roadmap';

function cellColor(type: CellType): string {
  return { check: 'var(--mk-success)', cross: 'var(--mk-text-sub)', partial: 'var(--mk-text-muted)', roadmap: 'var(--mk-warning)' }[type];
}

export default function ComparisonTable() {
  return (
    <section id="comparison" className="mk-section" style={{ background: 'var(--mk-bg)', borderTop: '1px solid var(--mk-border)', borderBottom: '1px solid var(--mk-border)' }}>
      <div className="mk-container">
        <div className="mk-label">Compare</div>
        <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(24px, 3vw, 34px)', color: 'var(--mk-text)', marginBottom: 12 }}>
          Why not just use Intruder?
        </h2>
        <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', marginBottom: 48 }}>
          We&apos;re honest about the tradeoffs. The AI rows are where PTK is genuinely different.
        </p>

        <div style={{ overflowX: 'auto', borderTop: '1px solid var(--mk-border)', borderRadius: 'var(--mk-radius-sm)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mk-font-sans)', fontSize: 13, minWidth: 640 }}>
            <thead>
              <tr>
                {['Feature', 'PTK', 'Intruder', 'Pentest-Tools', 'Astra'].map((h, i) => (
                  <th key={h} style={{
                    padding: '13px 18px', textAlign: 'left',
                    borderBottom: i === 1 ? '2px solid var(--mk-accent)' : '1px solid var(--mk-border)',
                    color: i === 1 ? 'var(--mk-accent-text)' : 'var(--mk-text-sub)',
                    fontSize: 11, letterSpacing: '0.08em', fontWeight: 600,
                    textTransform: 'uppercase',
                    background: i === 1 ? 'var(--mk-accent-dim)' : 'transparent',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, ri) => {
                const isAiRow = AI_ROWS.includes(row.feature);
                return (
                  <tr key={row.feature} style={{
                    background: isAiRow
                      ? 'rgba(99,102,241,0.06)'
                      : ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.6)',
                  }}>
                    <td style={{
                      padding: '12px 18px', borderBottom: '1px solid var(--mk-border-dim)',
                      color: 'var(--mk-text)', fontWeight: 500,
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      {row.feature}
                    </td>
                    {[row.ptk, row.intruder, row.pentest, row.astra].map((cell, ci) => (
                      <td key={ci} style={{
                        padding: '12px 18px', borderBottom: '1px solid var(--mk-border-dim)',
                        color: cellColor(cell.type as CellType), fontSize: 12,
                        background: ci === 0 ? 'var(--mk-accent-dim)' : 'transparent',
                        fontWeight: ci === 0 && isAiRow ? 600 : 400,
                      }}>
                        {cell.text}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 14, fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)' }}>
          Roadmap = planned, not yet available · AI rows = Pentoolkit differentiators · We don&apos;t claim what we haven&apos;t built.
        </div>
      </div>
    </section>
  );
}
