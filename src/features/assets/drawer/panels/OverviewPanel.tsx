// src/features/assets/drawer/panels/OverviewPanel.tsx
// Overview panel placeholder

'use client';

export function OverviewPanel({ assetId }: { assetId: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{
        padding: '16px', backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)',
      }}>
        <h3 style={{
          fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)', margin: '0 0 12px',
        }}>
          Overview
        </h3>
        <p style={{
          fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
          margin: 0, lineHeight: 1.5,
        }}>
          Overview panel for asset <code style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{assetId}</code>.
          This will show risk score, key findings summary, asset metadata, and quick actions.
        </p>
      </div>
      <div style={{
        padding: '16px', backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)',
      }}>
        <h3 style={{
          fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)', margin: '0 0 12px',
        }}>
          Quick Actions
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button style={{
            padding: '10px 12px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-primary)', backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)', textAlign: 'left',
          }}>
            Run Scan
          </button>
          <button style={{
            padding: '10px 12px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-primary)', backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)', textAlign: 'left',
          }}>
            View Findings
          </button>
          <button style={{
            padding: '10px 12px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-primary)', backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)', textAlign: 'left',
          }}>
            Export Data
          </button>
        </div>
      </div>
    </div>
  );
}