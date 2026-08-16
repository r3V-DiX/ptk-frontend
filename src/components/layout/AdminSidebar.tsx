'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { CaretLeft, CaretRight, SignOut, X, SquaresFour } from '@phosphor-icons/react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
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
      className={`admin-nav-link${active ? ' admin-nav-link--active' : ''}`}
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

function SidebarContent({ onToggleCollapse, onClose }: { onToggleCollapse?: () => void; onClose?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { adminCollapsed: collapsed } = useSidebarStore();

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      {/* Logo */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 6,
        padding: collapsed ? 'var(--space-md) 0' : 'var(--space-md) 16px',
        alignItems: collapsed ? 'center' : 'flex-start',
        borderBottom: '1px solid var(--admin-sidebar-border, rgba(255,255,255,0.08))', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
          <Image
            src="/logo.svg"
            alt="Pentoolkit"
            width={collapsed ? 28 : 110}
            height={collapsed ? 28 : 34}
            unoptimized
            style={{ objectFit: 'contain', objectPosition: 'left center' }}
          />
          {onClose && (
            <button onClick={onClose} aria-label="Close navigation menu" className="admin-icon-btn" style={{
              marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', padding: 4, color: 'var(--text-muted)',
            }}>
              <X size={16} weight="regular" />
            </button>
          )}
        </div>
        {!collapsed && (
          <span style={{
            fontSize: '10px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--accent, #6366f1)',
            backgroundColor: 'rgba(99, 102, 241, 0.12)',
            padding: '2px 8px',
            borderRadius: '4px',
            display: 'inline-block',
          }}>
            Platform Control Plane
          </span>
        )}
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
        <Link href="/dashboard" title={collapsed ? 'Back to Dashboard' : undefined} className="admin-foot-link" style={{
          display: 'flex', alignItems: 'center', gap: 10, minHeight: 32,
          padding: collapsed ? '0' : '0 var(--space-sm)', borderRadius: 'var(--radius-md)',
          fontSize: 'var(--text-xs)', textDecoration: 'none',
          justifyContent: collapsed ? 'center' : 'flex-start',
        }}>
          <SquaresFour size={15} weight="regular" style={{ flexShrink: 0 }} />
          {!collapsed && <span>Back to Dashboard</span>}
        </Link>

        <button onClick={() => logout()} title={collapsed ? 'Logout' : undefined} className="admin-foot-link admin-foot-link--danger" style={{
          display: 'flex', alignItems: 'center', gap: 10, minHeight: 32,
          padding: collapsed ? '0' : '0 var(--space-sm)', borderRadius: 'var(--radius-md)',
          fontSize: 'var(--text-xs)', background: 'none', border: 'none', cursor: 'pointer',
          justifyContent: collapsed ? 'center' : 'flex-start',
          width: '100%', fontFamily: 'var(--font-sans)',
        }}>
          <SignOut size={15} weight="regular" style={{ flexShrink: 0 }} />
          {!collapsed && <span>Logout</span>}
        </button>

        {onToggleCollapse && (
          <button onClick={onToggleCollapse} className="admin-collapse-btn" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '100%', minHeight: 28, borderRadius: 'var(--radius-md)',
            background: 'none', border: 'none', cursor: 'pointer',
          }}>
            {collapsed ? <CaretRight size={15} weight="regular" /> : <CaretLeft size={15} weight="regular" />}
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

export default function AdminSidebar({ mobileOpen, setMobileOpen }: { mobileOpen: boolean; setMobileOpen?: (v: boolean) => void }) {
  const { adminCollapsed, setAdminCollapsed } = useSidebarStore();
  const W = adminCollapsed ? 'var(--admin-sidebar-w-sm)' : 'var(--admin-sidebar-w)';
  const mobileTrapRef = useFocusTrap(mobileOpen);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen?.(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, setMobileOpen]);

  return (
    <>
      <aside className="admin-sidebar-desktop" aria-label="Admin sidebar" style={{
        ...sidebarBase, width: W, minWidth: W, maxWidth: W,
        transition: 'width 220ms cubic-bezier(.4,0,.2,1)',
        position: 'sticky', top: 0, zIndex: 'var(--z-sticky)', flexShrink: 0,
      }}>
        <SidebarContent onToggleCollapse={() => setAdminCollapsed(!adminCollapsed)} />
      </aside>

      <aside
        ref={mobileTrapRef as React.Ref<HTMLElement>}
        className="admin-sidebar-mobile"
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation menu"
        aria-hidden={!mobileOpen}
        style={{
          ...sidebarBase, position: 'fixed', top: 0,
          left: mobileOpen ? 0 : -220, width: 'var(--admin-sidebar-w)',
          zIndex: 'var(--z-modal)', transition: 'left 250ms cubic-bezier(.4,0,.2,1)',
          boxShadow: mobileOpen ? 'var(--admin-shadow-drawer)' : 'none',
        }}>
        <SidebarContent onClose={setMobileOpen ? () => setMobileOpen(false) : undefined} />
      </aside>
    </>
  );
}
