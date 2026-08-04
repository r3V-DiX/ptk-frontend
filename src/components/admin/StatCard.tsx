'use client';

/**
 * Shared admin stat card with colored icon, big number, and optional subtitle.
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
    <div className="admin-card admin-fade-up" style={{
      padding:        '16px 20px',
      display:        'flex',
      flexDirection:  'column',
      gap:            6,
      cursor:         href ? 'pointer' : 'default',
      borderTop:      `3px solid ${accentVar}`,
      transition:     'all var(--transition-fast)',
      position:       'relative',
      overflow:       'hidden',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{
          fontSize:      'var(--text-xs)',
          color:         'var(--admin-text-faint)',
          fontWeight:    'var(--font-semibold)',
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}>
          {label}
        </span>
        {icon && (
          <span style={{
            width:          32,
            height:         32,
            borderRadius:   'var(--radius-md)',
            background:     `color-mix(in srgb, ${accentVar} 14%, transparent)`,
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
      <span style={{
        fontSize:           'var(--text-3xl)',
        fontWeight:         700,
        color:              'var(--admin-text-primary)',
        lineHeight:         1,
        letterSpacing:      '-0.02em',
        fontVariantNumeric: 'tabular-nums',
      }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </span>
      {sub && (
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 2 }}>{sub}</span>
      )}
    </div>
  );

  if (href) {
    // eslint-disable-next-line jsx-a11y/anchor-is-valid
    return <a href={href} style={{ textDecoration: 'none' }}>{card}</a>;
  }
  return card;
}
