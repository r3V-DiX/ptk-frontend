'use client';

// Admin layout — thin wrapper around AppShell.
// data-admin on rootProps activates [data-admin] token block in themes.css (rose accent).
// Now includes session guard and GlobalModals — previously missing from admin portal.

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import AdminSidebar from '@/components/layout/AdminSidebar';
import { ToastProvider } from '@/contexts/toast-context';

function AdminTopNav({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header
      style={{
        height:       'var(--admin-topbar-h)',
        borderBottom: '1px solid var(--admin-topbar-border)',
        display:      'flex',
        alignItems:   'center',
        padding:      '0 var(--space-lg)',
        gap:          'var(--space-sm)',
        flexShrink:   0,
        background:   'var(--admin-topbar-bg)',
      }}
    >
      <button
        onClick={onMenuClick}
        className="admin-hamburger"
        aria-label="Open navigation menu"
        style={{
          background: 'none',
          border:     'none',
          cursor:     'pointer',
          padding:    4,
          color:      'var(--admin-text-faint)',
          flexShrink: 0,
        }}
      >
        <span style={{ display: 'block', width: 18, height: 1.5, background: 'currentColor', marginBottom: 4 }} />
        <span style={{ display: 'block', width: 18, height: 1.5, background: 'currentColor', marginBottom: 4 }} />
        <span style={{ display: 'block', width: 18, height: 1.5, background: 'currentColor' }} />
      </button>

      <div style={{ flex: 1 }} />

      <span style={{
        fontSize:      'var(--text-xs)',
        color:         'var(--admin-text-faint)',
        background:    'var(--admin-surface)',
        border:        '1px solid var(--admin-border-ui)',
        padding:       '3px 10px',
        borderRadius:  'var(--radius-pill)',
        fontWeight:    'var(--font-semibold)',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
      }}>
        Admin Portal
      </span>
    </header>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <ToastProvider>
        <AppShell
          sidebar={(mobileOpen, setMobileOpen) => (
            <AdminSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
          )}
          topnav={(onMenuClick) => (
            <AdminTopNav onMenuClick={onMenuClick} />
          )}
          rootProps={{
            'data-admin': '',
            style: {
              background: 'var(--admin-bg)',
              color:      'var(--admin-text-primary)',
              fontFamily: 'var(--font-sans)',
            },
          }}
          sessionGuard={true}
        >
          {children}
        </AppShell>
      </ToastProvider>
    </ProtectedRoute>
  );
}
