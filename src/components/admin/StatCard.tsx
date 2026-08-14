'use client';

/**
 * Shared admin stat card with crisp indicators, tabular monospace numbers, and subtle hover elevation.
 * Used on dashboard, tools, and system-logs pages.
 */
export function StatCard({ label, value, icon, accentVar, sub, href }: {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  accentVar: string;
  sub?: string;
  href?: string;
}) {
  const card = (
    <div
      className="admin-card admin-fade-up"
      style={{
        padding:        '18px 20px',
        display:        'flex',
        flexDirection:  'column',
        gap:            8,
        cursor:         href ? 'pointer' : 'default',
        border:         '1px solid var(--admin-border-ui)',
        background:     'var(--admin-surface)',
        borderRadius:   'var(--radius-md)',
        transition:     'all var(--transition-fast)',
        position:       'relative',
      }}
      onMouseEnter={e => {
        if (href) {
          (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)';
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255, 255, 255, 0.2)';
        }
      }}
      onMouseLeave={e => {
        if (href) {
          (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface)';
          (e.currentTarget as HTMLElement).style.borderColor = 'var(--admin-border-ui)';
        }
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontSize:      '11px',
          color:         'var(--admin-text-faint)',
          fontWeight:    'var(--font-semibold)',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}>
          {label}
        </span>
        {icon && (
          <span style={{
            width:          28,
            height:         28,
            borderRadius:   'var(--radius-sm)',
            background:     `color-mix(in srgb, ${accentVar} 12%, transparent)`,
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
            color:          accentVar,
            flexShrink:     0,
          }}>
            {icon}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-xs)' }}>
        <span style={{
          fontSize:           '28px',
          fontWeight:         700,
          color:              'var(--admin-text-primary)',
          lineHeight:         1.1,
          letterSpacing:      '-0.03em',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </span>
        {sub && (
          <span style={{ fontSize: '11px', color: 'var(--admin-text-faint)', marginLeft: 4 }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    // eslint-disable-next-line jsx-a11y/anchor-is-valid
    return <a href={href} style={{ textDecoration: 'none' }}>{card}</a>;
  }
  return card;
}
