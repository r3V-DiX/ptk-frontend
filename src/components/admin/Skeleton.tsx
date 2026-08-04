'use client';

/**
 * Simple skeleton loader for admin pages.
 * Renders animated placeholder bars that mimic content layout.
 */

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <div style={{ padding: '0 var(--space-lg)' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{
          display:        'flex',
          alignItems:     'center',
          gap:            'var(--space-md)',
          padding:        '14px 0',
          borderBottom:   i < count - 1 ? '1px solid var(--admin-border)' : 'none',
        }}>
          <SkeletonBar width={32} height={32} rounded />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <SkeletonBar width={`${60 + (i % 3) * 15}%`} height={12} />
            <SkeletonBar width={`${40 + (i % 2) * 20}%`} height={10} />
          </div>
          <SkeletonBar width={60} height={22} rounded />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${count}, 1fr)`, gap: 'var(--space-sm)' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="admin-card" style={{ padding: '16px 20px', borderTop: '3px solid var(--admin-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <SkeletonBar width={80} height={10} />
            <SkeletonBar width={32} height={32} rounded />
          </div>
          <SkeletonBar width={60} height={28} />
        </div>
      ))}
    </div>
  );
}

function SkeletonBar({ width, height, rounded }: { width: string | number; height: number; rounded?: boolean }) {
  return (
    <div style={{
      width,
      height,
      borderRadius: rounded ? '50%' : 'var(--radius-sm)',
      background:   'linear-gradient(90deg, var(--admin-surface-2) 25%, var(--admin-border) 50%, var(--admin-surface-2) 75%)',
      backgroundSize: '200% 100%',
      animation:    'skeleton-shimmer 1.5s ease-in-out infinite',
    }} />
  );
}
