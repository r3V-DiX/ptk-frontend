// src/features/assets/table/LoadingState.tsx
// Loading state for the assets table

'use client';

export function LoadingState() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '60px 24px', gap: 16,
      textAlign: 'center',
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 'var(--radius-full)',
        border: '3px solid var(--border-default)',
        borderTopColor: 'var(--accent-primary)',
        animation: 'spin 1s linear infinite',
      }} />
      <p style={{
        fontSize: 14, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0,
      }}>
        Loading assets...
      </p>
      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}