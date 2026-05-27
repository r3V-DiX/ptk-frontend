'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import ThemeToggle from '@/components/ui/ThemeToggle';
import NotificationBell from '@/components/ui/NotificationBell';
import { useBreadcrumb } from '@/contexts/breadcrumb-context';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';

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
};

function isIdSegment(seg: string): boolean {
  return (
    /^(scan|bulk)_\d{8}_\d{6}_[a-f0-9]+$/i.test(seg) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)
  );
}

function truncateId(seg: string): string {
  if (/^(scan|bulk)_/.test(seg)) {
    const suffix = seg.split('_').pop() ?? seg;
    const prefix = seg.startsWith('bulk') ? 'bulk' : 'scan';
    return `${prefix}_…${suffix}`;
  }
  return seg.slice(0, 8) + '…';
}

function HamburgerIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <path d="M2 4.5h11M2 7.5h11M2 10.5h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  const pathname      = usePathname();
  const router        = useRouter();
  const { user, logout } = useAuth();
  const { overrides } = useBreadcrumb();
  const [userMenuOpen,    setUserMenuOpen]    = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const segments  = pathname.split('/').filter(Boolean);
  const fullName  = getFullName(user);
  const initials  = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';
  const email     = user?.email ?? '';

  const resolveLabel = (seg: string): string => {
    if (overrides[seg])     return overrides[seg];
    if (breadcrumbMap[seg]) return breadcrumbMap[seg];
    if (isIdSegment(seg))   return truncateId(seg);
    return seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  const handleLogoutConfirm = async () => {
    await logout();
    setLogoutModalOpen(false);
    router.push('/login');
  };

  return (
    <>
      <header
        style={{
          position:        'sticky',
          top:             0,
          zIndex:          30,
          height:          52,
          minHeight:       52,
          flexShrink:      0,
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'space-between',
          padding:         '0 var(--page-padding-x)',
          borderBottom:    '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-card)',
          fontFamily:      'var(--font-sans)',
        }}
      >
        {/* ── Left: hamburger + breadcrumb ───────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>

          {/* Hamburger — mobile only */}
          <div className="tn-hamburger-wrap">
            <button
              onClick={onMenuClick}
              aria-label="Open navigation menu"
              style={{
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
                width:           32,
                height:          32,
                borderRadius:    'var(--radius-md)',
                border:          '1px solid var(--border-default)',
                backgroundColor: 'transparent',
                color:           'var(--text-secondary)',
                cursor:          'pointer',
                flexShrink:      0,
                transition:      'background var(--transition-fast)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <HamburgerIcon />
            </button>
          </div>

          {/* Breadcrumb */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, overflow: 'hidden' }}>
            {segments.map((seg, i) => {
              const isLast = i === segments.length - 1;
              const href   = '/' + segments.slice(0, i + 1).join('/');
              const label  = resolveLabel(seg);
              const isId   = isIdSegment(seg);

              return (
                <span
                  key={`${seg}-${i}`}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: isLast ? 1 : 0, minWidth: 0 }}
                >
                  {i > 0 && (
                    <span style={{ color: 'var(--text-muted)', fontSize: 12, margin: '0 1px' }}>/</span>
                  )}
                  {isLast ? (
                    <span
                      style={{
                        fontSize:     13,
                        fontWeight:   500,
                        fontFamily:   isId ? 'var(--font-mono)' : 'var(--font-sans)',
                        color:        isId ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                        letterSpacing: isId ? 0 : '-0.01em',
                        overflow:     'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace:   'nowrap',
                        maxWidth:     '40vw',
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
                        fontSize:      12,
                        fontFamily:    isId ? 'var(--font-mono)' : 'var(--font-sans)',
                        color:         isId ? 'var(--accent-primary-text)' : 'var(--text-muted)',
                        textDecoration:'none',
                        letterSpacing: isId ? 0 : '-0.01em',
                        transition:    'color var(--transition-fast)',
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

        {/* ── Right: theme toggle + avatar + dropdown ─────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>

          <ThemeToggle />

          <NotificationBell />

          {/* Avatar button */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setUserMenuOpen(v => !v)}
              aria-label="User menu"
              style={{
                display:        'flex',
                alignItems:     'center',
                gap:            8,
                background:     'none',
                border:         'none',
                cursor:         'pointer',
                padding:        0,
                borderRadius:   'var(--radius-md)',
                flexShrink:     0,
              }}
            >
              <div
                className="tn-avatar"
                style={{
                  width:           32,
                  height:          32,
                  borderRadius:    'var(--radius-md)',
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'center',
                  border:          '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-elevated)',
                  flexShrink:      0,
                  transition:      'border-color var(--transition-fast)',
                }}
              >
                <span style={{
                  fontSize:   12,
                  fontWeight: 600,
                  color:      'var(--accent-primary-text)',
                }}>
                  {initials}
                </span>
              </div>
              <span
                className="tn-username"
                style={{
                  fontSize:   13,
                  fontWeight: 400,
                  color:      'var(--text-secondary)',
                  letterSpacing: '-0.01em',
                }}
              >
                {fullName}
              </span>
            </button>

            {/* User dropdown */}
            {userMenuOpen && (
              <>
                <div
                  onClick={() => setUserMenuOpen(false)}
                  style={{
                    position: 'fixed', inset: 0, zIndex: 98,
                  }}
                />
                <div style={{
                  position:     'absolute',
                  top:          'calc(100% + 8px)',
                  right:        0,
                  zIndex:       99,
                  minWidth:     200,
                  background:   'var(--bg-card)',
                  border:       '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow:    'var(--shadow-dropdown)',
                  overflow:     'hidden',
                }}>
                  {/* User info */}
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-default)' }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                      {fullName || 'User'}
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                      {email}
                    </p>
                  </div>

                  {/* Links */}
                  <div style={{ padding: '6px' }}>
                    <Link
                      href="/dashboard/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="tn-dd-item"
                      style={{
                        display:        'flex',
                        alignItems:     'center',
                        padding:        '7px 10px',
                        borderRadius:   'var(--radius-md)',
                        fontSize:       13,
                        color:          'var(--text-secondary)',
                        textDecoration: 'none',
                        transition:     'background var(--transition-fast), color var(--transition-fast)',
                      }}
                    >
                      Profile
                    </Link>
                    <Link
                      href="/dashboard/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="tn-dd-item"
                      style={{
                        display:        'flex',
                        alignItems:     'center',
                        padding:        '7px 10px',
                        borderRadius:   'var(--radius-md)',
                        fontSize:       13,
                        color:          'var(--text-secondary)',
                        textDecoration: 'none',
                        transition:     'background var(--transition-fast), color var(--transition-fast)',
                      }}
                    >
                      Settings
                    </Link>

                    <div style={{ height: 1, background: 'var(--border-default)', margin: '4px 0' }} />

                    <button
                      onClick={() => { setUserMenuOpen(false); setLogoutModalOpen(true); }}
                      className="tn-dd-item tn-dd-signout"
                      style={{
                        display:     'flex',
                        alignItems:  'center',
                        width:       '100%',
                        padding:     '7px 10px',
                        borderRadius:'var(--radius-md)',
                        fontSize:    13,
                        color:       'var(--danger)',
                        background:  'none',
                        border:      'none',
                        cursor:      'pointer',
                        textAlign:   'left',
                        transition:  'background var(--transition-fast)',
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onLogout={handleLogoutConfirm}
      />

      <style>{`
        @media (max-width: 767px) {
          .tn-hamburger-wrap { display: block; }
        }
        @media (min-width: 768px) {
          .tn-hamburger-wrap { display: none; }
        }
        @media (max-width: 767px) {
          .tn-username { display: none; }
        }
        .tn-avatar:hover  { border-color: var(--accent-primary) !important; }
        .tn-bc-link:hover { color: var(--text-secondary) !important; }
        .tn-dd-item:hover { background: var(--bg-hover) !important; color: var(--text-primary) !important; }
        .tn-dd-signout:hover { background: var(--status-error-bg) !important; color: var(--status-error) !important; }
      `}</style>
    </>
  );
}