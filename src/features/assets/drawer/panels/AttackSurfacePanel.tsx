// src/features/assets/drawer/panels/AttackSurfacePanel.tsx
// Attack Surface panel placeholder

'use client';

export function AttackSurfacePanel({ assetId }: { assetId: string }) {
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
          Attack Surface
        </h3>
        <p style={{
          fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
          margin: 0, lineHeight: 1.5,
        }}>
          Attack surface panel for asset <code style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{assetId}</code>.
          This will display open ports, services, technologies, and exposure details.
        </p>
      </div>
    </div>
  );
}