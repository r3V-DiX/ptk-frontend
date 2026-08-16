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
      className={`admin-nav-link group relative ${active ? 'admin-nav-link--active' : ''}`}
      style={{
        display:        'flex',
        alignItems:     'center',
        gap:            12,
        minHeight:      38,
        padding:        collapsed ? '0' : '0 12px',
        borderRadius:   '8px',
        fontSize:       '13px',
        fontWeight:     active ? 600 : 500,
        textDecoration: 'none',
        whiteSpace:     'nowrap',
        overflow:       'hidden',
        marginBottom:   3,
        justifyContent: collapsed ? 'center' : 'flex-start',
        position:       'relative',
        transition:     'all 150ms ease',
      }}
    >
      {active && (
        <span
          style={{
            position:     'absolute',
            left:         0,
            top:          '15%',
            height:       '70%',
            width:        3,
            borderRadius: '0 4px 4px 0',
            background:   'var(--primary, #6366f1)',
            boxShadow:    '0 0 8px rgba(99, 102, 241, 0.6)',
          }}
        />
      )}
      <span
        style={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          width: 20,
          justifyContent: 'center',
          color: active ? 'var(--primary, #6366f1)' : 'currentColor',
          transition: 'color 150ms ease',
        }}
      >
        {icon}
      </span>
      {!collapsed && (
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', letterSpacing: '-0.01em' }}>
          {label}
        </span>
      )}
    </Link>
  );
}

function SectionLabel({ label, collapsed }: { label: string; collapsed: boolean }) {
  if (collapsed) return <div style={{ height: '14px' }} />;
  return (
    <div
      style={{
        padding: '0 12px',
        marginTop: '18px',
        marginBottom: '6px',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'var(--text-muted, #94a3b8)',
        userSelect: 'none',
        opacity: 0.85,
      }}
    >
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
      {/* Logo & Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: collapsed ? '16px 0' : '16px 14px',
          alignItems: collapsed ? 'center' : 'flex-start',
          borderBottom: '1px solid var(--border, rgba(255,255,255,0.08))',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
          <Link href="/admin/dashboard" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            <Image
              src="/logo.svg"
              alt="Pentoolkit"
              width={collapsed ? 28 : 115}
              height={collapsed ? 28 : 34}
              unoptimized
              style={{ width: 'auto', height: 'auto', objectFit: 'contain', objectPosition: 'left center' }}
            />
          </Link>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close navigation menu"
              className="admin-icon-btn"
              style={{
                marginLeft: 'auto',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: 4,
                color: 'var(--text-muted)',
              }}
            >
              <X size={16} weight="regular" />
            </button>
          )}
        </div>
        {!collapsed && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: 'var(--primary, #6366f1)',
              backgroundColor: 'rgba(99, 102, 241, 0.12)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: '#10b981',
                boxShadow: '0 0 6px #10b981',
                display: 'inline-block',
              }}
            />
            Platform Control Plane
          </div>
        )}
      </div>

      {/* Nav List */}
      <nav style={{ flex: 1, padding: collapsed ? '8px 4px' : '8px 10px', overflowY: 'auto' }}>
        {NAV_SECTIONS.map(section => (
          <div key={section.label}>
            <SectionLabel label={section.label} collapsed={collapsed} />
            {section.items.map(item => (
              <NavItem
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                active={isActive(item.href)}
                collapsed={collapsed}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer (with safe padding to prevent Next.js dev overlay overlap) */}
      <div
        style={{
          borderTop: '1px solid var(--border, rgba(255,255,255,0.08))',
          padding: collapsed ? '12px 6px 36px 6px' : '12px 12px 36px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          flexShrink: 0,
        }}
      >
        <Link
          href="/dashboard"
          title={collapsed ? 'Back to Dashboard' : undefined}
          className="admin-foot-link"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minHeight: 34,
            padding: collapsed ? '0' : '0 10px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 500,
            textDecoration: 'none',
            justifyContent: collapsed ? 'center' : 'flex-start',
            transition: 'all 150ms ease',
          }}
        >
          <SquaresFour size={16} weight="regular" style={{ flexShrink: 0 }} />
          {!collapsed && <span>Back to User Dashboard</span>}
        </Link>

        <button
          onClick={() => logout()}
          title={collapsed ? 'Logout' : undefined}
          className="admin-foot-link admin-foot-link--danger"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minHeight: 34,
            padding: collapsed ? '0' : '0 10px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 500,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            justifyContent: collapsed ? 'center' : 'flex-start',
            width: '100%',
            fontFamily: 'inherit',
            transition: 'all 150ms ease',
          }}
        >
          <SignOut size={16} weight="regular" style={{ flexShrink: 0 }} />
          {!collapsed && <span>Sign Out</span>}
        </button>

        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="admin-collapse-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              minHeight: 28,
              borderRadius: '6px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              marginTop: 4,
            }}
          >
            {collapsed ? <CaretRight size={15} weight="bold" /> : <CaretLeft size={15} weight="bold" />}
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
