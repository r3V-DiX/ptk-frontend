'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import { NAV_SECTIONS } from './_admin-nav';

function NavItem({ href, label, icon, active, collapsed }: {
  href: string; label: string; icon: React.ReactNode; active: boolean; collapsed: boolean;
}) {
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      style={{
        display:        'flex',
        alignItems:     'center',
        gap:            10,
        minHeight:      36,
        padding:        collapsed ? '0' : '0 var(--space-sm)',
        borderRadius:   'var(--radius-md)',
        fontSize:       'var(--text-sm)',
        fontWeight:     active ? 'var(--font-semibold)' : 'var(--font-normal)',
        textDecoration: 'none',
        whiteSpace:     'nowrap',
        overflow:       'hidden',
        marginBottom:   2,
        justifyContent: collapsed ? 'center' : 'flex-start',
        transition:     'background var(--transition-fast)',
        background:     active ? 'var(--admin-sidebar-active)' : 'transparent',
        color:          active ? 'var(--admin-text-primary)' : 'var(--admin-text-muted)',
      }}
      onMouseEnter={e => {
        if (!active) {
          (e.currentTarget as HTMLElement).style.background = 'var(--admin-sidebar-hover)';
          (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-secondary)';
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          (e.currentTarget as HTMLElement).style.background = 'transparent';
          (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-muted)';
        }
      }}
    >
      <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center', width: 20, justifyContent: 'center', color: active ? 'var(--admin-accent)' : 'inherit' }}>
        {icon}
      </span>
      {!collapsed && <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>}
    </Link>
  );
}

function SectionLabel({ label, collapsed }: { label: string; collapsed: boolean }) {
  if (collapsed) return <div style={{ height: 'var(--space-md)' }} />;
  return (
    <div style={{
      padding: '0 10px', marginTop: 'var(--space-md)', marginBottom: 'var(--space-xs)',
      fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)',
      letterSpacing: '0.06em', textTransform: 'uppercase' as const,
      color: 'var(--admin-text-faint)', userSelect: 'none' as const,
    }}>
      {label}
    </div>
  );
}

function SidebarContent({ onToggleCollapse }: { onToggleCollapse?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { adminCollapsed: collapsed } = useSidebarStore();

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      {/* Logo */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: collapsed ? 'var(--space-lg) 0' : 'var(--space-lg) 18px',
        justifyContent: collapsed ? 'center' : 'flex-start',
        borderBottom: '1px solid var(--admin-sidebar-border)', flexShrink: 0,
      }}>
        <img
          src="/logo.svg"
          alt="Pentoolkit"
          width={collapsed ? 28 : 120}
          height={collapsed ? 28 : 41}
          style={{ objectFit: 'contain', objectPosition: 'left center', filter: 'brightness(0) invert(1)' }}
        />
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: collapsed ? 'var(--space-xs)' : 'var(--space-xs) 10px', overflowY: 'auto' }}>
        {NAV_SECTIONS.map(section => (
          <div key={section.label}>
            <SectionLabel label={section.label} collapsed={collapsed} />
            {section.items.map(item => (
              <NavItem key={item.href} href={item.href} label={item.label} icon={item.icon} active={isActive(item.href)} collapsed={collapsed} />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div style={{
        borderTop: '1px solid var(--admin-sidebar-border)',
        padding: collapsed ? 'var(--space-sm) var(--space-xs)' : 'var(--space-sm) 10px',
        display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0,
      }}>
        <Link href="/dashboard" title={collapsed ? 'Back to Dashboard' : undefined} style={{
          display: 'flex', alignItems: 'center', gap: 10, minHeight: 32,
          padding: collapsed ? '0' : '0 var(--space-sm)', borderRadius: 'var(--radius-md)',
          fontSize: 'var(--text-xs)', textDecoration: 'none', color: 'var(--admin-text-faint)',
          justifyContent: collapsed ? 'center' : 'flex-start',
        }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-muted)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-faint)'; }}
        >
          <LayoutDashboard size={15} strokeWidth={1.5} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Back to Dashboard</span>}
        </Link>

        <button onClick={() => logout()} title={collapsed ? 'Logout' : undefined} style={{
          display: 'flex', alignItems: 'center', gap: 10, minHeight: 32,
          padding: collapsed ? '0' : '0 var(--space-sm)', borderRadius: 'var(--radius-md)',
          fontSize: 'var(--text-xs)', background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--admin-text-faint)', justifyContent: collapsed ? 'center' : 'flex-start',
          width: '100%', fontFamily: 'var(--font-sans)',
        }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-error)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-faint)'; }}
        >
          <LogOut size={15} strokeWidth={1.5} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Logout</span>}
        </button>

        {onToggleCollapse && (
          <button onClick={onToggleCollapse} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '100%', minHeight: 28, borderRadius: 'var(--radius-md)',
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--admin-text-disabled)',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-muted)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-disabled)'; }}
          >
            {collapsed ? <ChevronRight size={15} strokeWidth={1.5} /> : <ChevronLeft size={15} strokeWidth={1.5} />}
          </button>
        )}
      </div>
    </>
  );
}

const sidebarBase: React.CSSProperties = {
  height: '100vh', display: 'flex', flexDirection: 'column',
  background: 'var(--admin-sidebar-bg)', borderRight: '1px solid var(--admin-sidebar-border)',
  overflowX: 'hidden', overflowY: 'auto',
};

export default function AdminSidebar({ mobileOpen }: { mobileOpen: boolean }) {
  const { adminCollapsed, setAdminCollapsed } = useSidebarStore();
  const W = adminCollapsed ? 'var(--admin-sidebar-w-sm)' : 'var(--admin-sidebar-w)';

  return (
    <>
      <aside className="admin-sidebar-desktop" aria-label="Admin sidebar" style={{
        ...sidebarBase, width: W, minWidth: W, maxWidth: W,
        transition: 'width 220ms cubic-bezier(.4,0,.2,1)',
        position: 'sticky', top: 0, zIndex: 'var(--z-sticky)', flexShrink: 0,
      }}>
        <SidebarContent onToggleCollapse={() => setAdminCollapsed(!adminCollapsed)} />
      </aside>

      <aside className="admin-sidebar-mobile" aria-hidden={!mobileOpen} style={{
        ...sidebarBase, position: 'fixed', top: 0,
        left: mobileOpen ? 0 : -240, width: 'var(--admin-sidebar-w)',
        zIndex: 'var(--z-modal)', transition: 'left 250ms cubic-bezier(.4,0,.2,1)',
        boxShadow: mobileOpen ? 'var(--admin-shadow-drawer)' : 'none',
      }}>
        <SidebarContent />
      </aside>
    </>
  );
}
