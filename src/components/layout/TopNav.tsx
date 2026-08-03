'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useBreadcrumb } from '@/contexts/breadcrumb-context';
import { TopNavActions } from './TopNavActions';

interface TopNavProps {
  onMenuClick: () => void;
}

const breadcrumbMap: Record<string, string> = {
  dashboard:         'Dashboard',
  scans:             'Scans',
  findings:          'Findings',
  reports:           'Reports',
  profile:           'Profile',
  admin:             'Admin',
  new:               'New Scan',
  settings:          'Settings',
  'scheduled-scans': 'Scheduled Scans',
  'bulk-scans':      'Bulk Scans',
  tools:             'Tools',
  bulk:              'Bulk',
  report:            'Report',
  clients:           'Clients',
  engagements:       'Engagements',
  targets:           'Targets',
  'org-settings':    'Organization',
  'manual-findings': 'Manual Findings',
};

function isIdSegment(seg: string): boolean {
  return (
    /^(scan|bulk)_\d{8}_\d{6}_[a-f0-9]+$/i.test(seg) ||
    /^(tgt|eng|cli)_[a-f0-9]{16}$/i.test(seg) ||
    /^mf_[a-f0-9]{16}$/i.test(seg) ||
    /^sched_[a-f0-9]{16}$/i.test(seg) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)
  );
}

function truncateId(seg: string): string {
  if (/^(scan|bulk)_/.test(seg)) {
    const suffix = seg.split('_').pop() ?? seg;
    const prefix = seg.startsWith('bulk') ? 'bulk' : 'scan';
    return `${prefix}_…${suffix}`;
  }
  if (/^(tgt|eng|cli)_/.test(seg)) {
    const prefix = seg.slice(0, 3);
    return `${prefix}_…${seg.slice(-6)}`;
  }
  return seg.slice(0, 8) + '…';
}

function HamburgerIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <path d="M2 4.5h11M2 7.5h11M2 10.5h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  const pathname      = usePathname();
  const { overrides } = useBreadcrumb();
  const segments      = pathname.split('/').filter(Boolean);

  const resolveLabel = (seg: string): string => {
    if (overrides[seg])     return overrides[seg];
    if (breadcrumbMap[seg]) return breadcrumbMap[seg];
    if (isIdSegment(seg))   return truncateId(seg);
    return seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  return (
    <>
      <header
        role="banner"
        style={{
          position:        'sticky',
          top:             0,
          zIndex:          'var(--z-sticky)' as unknown as number,
          height:          'var(--topnav-height)',
          minHeight:       'var(--topnav-height)',
          flexShrink:      0,
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'space-between',
          padding:         '0 var(--space-lg)',
          borderBottom:    '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-card)',
          backdropFilter:  'blur(8px)',
          fontFamily:      'var(--font-sans)',
          gap:             'var(--space-md)',
        }}
      >
        {/* ── Left: hamburger + breadcrumb ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', minWidth: 0, flex: 1 }}>

          {/* Hamburger — mobile only */}
          <div className="tn-hamburger-wrap">
            <button
              onClick={onMenuClick}
              aria-label="Open navigation menu"
              style={{
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
                width:           34,
                height:          34,
                borderRadius:    8,
                border:          'none',
                backgroundColor: 'transparent',
                color:           'var(--text-secondary)',
                cursor:          'pointer',
                flexShrink:      0,
                transition:      'background 0.18s ease, color 0.18s ease',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                (e.currentTarget as HTMLElement).style.color      = 'var(--text-primary)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.color      = 'var(--text-secondary)';
              }}
            >
              <HamburgerIcon />
            </button>
          </div>

          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', minWidth: 0, overflow: 'hidden' }}>
            {segments.map((seg, i) => {
              const isLast = i === segments.length - 1;
              const href   = '/' + segments.slice(0, i + 1).join('/');
              const label  = resolveLabel(seg);
              const isId   = isIdSegment(seg);

              return (
                <span key={`${seg}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexShrink: isLast ? 1 : 0, minWidth: 0 }}>
                  {i > 0 && (
                    <span aria-hidden="true" style={{ color: 'var(--text-muted)', fontSize: 10, margin: '0 2px', userSelect: 'none', opacity: 0.5 }}>·</span>
                  )}
                  {isLast ? (
                    <span
                      aria-current="page"
                      style={{
                        fontSize:      'var(--text-sm)',
                        fontWeight:    600,
                        fontFamily:    isId ? 'var(--font-mono)' : 'var(--font-sans)',
                        color:         isId ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                        letterSpacing: isId ? 0 : '-0.015em',
                        overflow:      'hidden',
                        textOverflow:  'ellipsis',
                        whiteSpace:    'nowrap',
                        maxWidth:      '40vw',
                      }}
                      title={seg}
                    >
                      {label}
                    </span>
                  ) : (
                    <Link
                      href={href}
                      className="tn-bc-link"
                      style={{
                        fontSize:       'var(--text-xs)',
                        fontFamily:     isId ? 'var(--font-mono)' : 'var(--font-sans)',
                        color:          isId ? 'var(--accent-primary-text)' : 'var(--text-muted)',
                        textDecoration: 'none',
                        letterSpacing:  isId ? 0 : '-0.01em',
                        transition:     'color var(--transition-fast)',
                        whiteSpace:     'nowrap',
                      }}
                      title={isId ? seg : undefined}
                    >
                      {label}
                    </Link>
                  )}
                </span>
              );
            })}
          </nav>
        </div>

        {/* ── Right: TopNavActions ── */}
        <TopNavActions />
      </header>

      <style>{`
        @media (max-width: 767px)  { .tn-hamburger-wrap { display: block; } }
        @media (min-width: 768px)  { .tn-hamburger-wrap { display: none;  } }
        @media (max-width: 767px)  { .tn-username { display: none; } }
        @media (max-width: 860px)  { .tn-search-bar { min-width: 160px !important; } }
        @media (max-width: 767px)  { .tn-search-bar { display: none !important; } }
        @media (max-width: 767px)  { .tn-copilot-btn, .tn-org-slot { display: none !important; } }
        @media (max-width: 900px)  { .tn-new-scan-btn span.tn-new-scan-label { display: none; } }
        .tn-bc-link:hover  { color: var(--text-secondary) !important; }
        .tn-avatar:hover   { border-color: var(--accent-primary) !important; }
        .tn-dd-item:hover  { background: var(--bg-hover) !important; color: var(--text-primary) !important; }
        .tn-dd-signout:hover { background: var(--status-error-bg) !important; color: var(--status-error) !important; }
      `}</style>
    </>
  );
}
