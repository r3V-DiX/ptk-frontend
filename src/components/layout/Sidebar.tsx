'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import {
  LayoutDashboard, Activity, Layers, Calendar, AlertTriangle, Crosshair,
  FileBarChart, Wrench, Briefcase, Users, ShieldCheck, User, Settings,
  Plus, Shield, ChevronLeft, ChevronRight, X, LogOut,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  href:   string;
  label:  string;
  exact?: boolean;
  icon:   React.ReactNode;
}

interface SidebarProps {
  collapsed:     boolean;
  setCollapsed:  (v: boolean) => void;
  mobileOpen:    boolean;
  setMobileOpen: (v: boolean) => void;
}

// ─── Nav groups ───────────────────────────────────────────────────────────────

const NAV_MAIN: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', exact: true, icon: <LayoutDashboard size={18} strokeWidth={1.5} /> },
];

const NAV_SECURITY: NavItem[] = [
  { href: '/dashboard/scans',           label: 'Scans',           icon: <Activity size={18} strokeWidth={1.5} />      },
  { href: '/dashboard/bulk-scans',      label: 'Bulk Scans',      icon: <Layers size={18} strokeWidth={1.5} />        },
  { href: '/dashboard/scheduled-scans', label: 'Scheduled',       icon: <Calendar size={18} strokeWidth={1.5} />      },
  { href: '/dashboard/findings',        label: 'Findings',        icon: <AlertTriangle size={18} strokeWidth={1.5} /> },
  { href: '/dashboard/targets',         label: 'Targets',         icon: <Crosshair size={18} strokeWidth={1.5} />     },
];

const NAV_REPORTS: NavItem[] = [
  { href: '/dashboard/reports', label: 'Reports', icon: <FileBarChart size={18} strokeWidth={1.5} /> },
  { href: '/dashboard/tools',   label: 'Tools',   icon: <Wrench size={18} strokeWidth={1.5} />       },
];

const NAV_MANAGE: NavItem[] = [
  { href: '/dashboard/engagements', label: 'Engagements', icon: <Briefcase size={18} strokeWidth={1.5} /> },
  { href: '/dashboard/clients',     label: 'Clients',     icon: <Users size={18} strokeWidth={1.5} />     },
];

const NAV_SYSTEM: NavItem[] = [
  { href: '/dashboard/profile',  label: 'Profile',  icon: <User size={18} strokeWidth={1.5} />     },
  { href: '/dashboard/settings', label: 'Settings', icon: <Settings size={18} strokeWidth={1.5} /> },
];

const NAV_ADMIN: NavItem = {
  href: '/dashboard/admin', label: 'Admin', icon: <ShieldCheck size={18} strokeWidth={1.5} />,
};

// ─── NavLink ──────────────────────────────────────────────────────────────────

function NavLink({
  item, active, collapsed, onNavigate,
}: {
  item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void;
}) {
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      onClick={onNavigate}
      style={{
        display:        'flex',
        alignItems:     'center',
        gap:            10,
        padding:        collapsed ? '8px 0' : '9px 14px',
        borderRadius:   'var(--radius-md)',
        fontSize:       13.5,
        fontFamily:     'var(--font-sans)',
        fontWeight:     active ? 600 : 400,
        textDecoration: 'none',
        letterSpacing:  '-0.01em',
        transition:     'all 150ms ease',
        color:          active ? 'var(--text-primary)' : 'var(--text-secondary)',
        background:     active ? 'var(--accent-subtle)' : 'transparent',
        justifyContent: collapsed ? 'center' : 'flex-start',
        position:       'relative',
        whiteSpace:     'nowrap',
        overflow:       'hidden',
        marginBottom:   2,
      }}
      onMouseEnter={e => {
        if (!active) {
          (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
          (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          (e.currentTarget as HTMLElement).style.background = 'transparent';
          (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
        }
      }}
    >
      {/* Active indicator bar — left edge */}
      {active && !collapsed && (
        <span style={{
          position:     'absolute',
          left:         0,
          top:          '20%',
          bottom:       '20%',
          width:        3,
          borderRadius: '0 3px 3px 0',
          background:   'var(--accent-primary)',
          boxShadow:    '0 0 6px var(--accent-primary)',
        }} />
      )}

      <span style={{
        flexShrink: 0,
        display:    'flex',
        alignItems: 'center',
        width:      20,
        justifyContent: 'center',
        color:      active ? 'var(--accent-primary)' : 'var(--text-muted)',
        transition: 'color 150ms ease',
      }}>
        {item.icon}
      </span>
      {!collapsed && (
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {item.label}
        </span>
      )}
    </Link>
  );
}

// ─── Section label ────────────────────────────────────────────────────────────

function SectionLabel({ label, collapsed, first }: { label: string; collapsed: boolean; first?: boolean }) {
  if (collapsed) return <div style={{ height: first ? 4 : 16 }} />;
  return (
    <div style={{
      padding:       '0 12px',
      marginTop:     first ? 4 : 20,
      marginBottom:  6,
      fontSize:      11,
      fontFamily:    'var(--font-sans)',
      fontWeight:    500,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
      color:         'var(--text-muted)',
      userSelect:    'none',
    }}>
      {label}
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

export default function Sidebar({
  collapsed, setCollapsed, mobileOpen, setMobileOpen,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, logout, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const fullName = getFullName(user);
  const initials = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';
  const email    = user?.email ?? '';

  const handleNavigate = () => setMobileOpen(false);

  function SidebarInner({ isMobile }: { isMobile: boolean }) {
    const show = isMobile || !collapsed;

    return (
      <div style={{
        display:       'flex',
        flexDirection: 'column',
        height:        '100%',
        fontFamily:    'var(--font-sans)',
      }}>

        {/* ── Logo / Header ─────────────────────────────────── */}
        <div style={{
          display:      'flex',
          alignItems:   'center',
          gap:          10,
          padding:      collapsed && !isMobile ? '0' : '0 16px',
          justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
          height:       56,
          borderBottom: '1px solid var(--border-subtle)',
          flexShrink:   0,
        }}>
          <div style={{
            width:          32,
            height:         32,
            borderRadius:   'var(--radius-md)',
            background:     'var(--accent-primary)',
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
            flexShrink:     0,
            color:          '#ffffff',
          }}>
            <Shield size={16} strokeWidth={2} />
          </div>

          {show && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontSize:      15,
                fontWeight:    700,
                color:         'var(--text-primary)',
                letterSpacing: '-0.02em',
                margin:        0,
                lineHeight:    1.2,
              }}>
                Pentoolkit
              </p>
            </div>
          )}

          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', padding: 4, borderRadius: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginLeft: 'auto',
              }}
              aria-label="Close menu"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* ── New Scan CTA ──────────────────────────────────── */}
        <div style={{ padding: show ? '12px 12px 4px' : '12px 8px 4px', flexShrink: 0 }}>
          <Link
            href="/dashboard/scans/new"
            onClick={handleNavigate}
            title={!show ? 'New Scan' : undefined}
            style={{
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              gap:            7,
              height:         36,
              borderRadius:   'var(--radius-md)',
              fontSize:       13,
              fontFamily:     'var(--font-sans)',
              fontWeight:     600,
              textDecoration: 'none',
              letterSpacing:  '-0.01em',
              background:     'var(--accent-primary)',
              color:          '#ffffff',
              transition:     'all 150ms ease',
              boxShadow:      '0 1px 3px rgba(99, 102, 241, 0.3)',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'var(--accent-primary-hover)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(99, 102, 241, 0.4)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'var(--accent-primary)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 1px 3px rgba(99, 102, 241, 0.3)';
            }}
          >
            <Plus size={15} strokeWidth={2} />
            {show && <span>New Scan</span>}
          </Link>
        </div>

        {/* ── Navigation ────────────────────────────────────── */}
        <nav style={{
          flex:          1,
          overflowY:     'auto',
          overflowX:     'hidden',
          padding:       show ? '4px 12px' : '4px 8px',
          display:       'flex',
          flexDirection: 'column',
          scrollbarWidth:'thin',
          scrollbarColor:'var(--border-default) transparent',
        }}>
          <SectionLabel label="Main" collapsed={!show} first />
          {NAV_MAIN.map(item => (
            <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} collapsed={!show} onNavigate={handleNavigate} />
          ))}

          <SectionLabel label="Security" collapsed={!show} />
          {NAV_SECURITY.map(item => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} collapsed={!show} onNavigate={handleNavigate} />
          ))}

          <SectionLabel label="Reports" collapsed={!show} />
          {NAV_REPORTS.map(item => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} collapsed={!show} onNavigate={handleNavigate} />
          ))}

          {(() => {
            const visibleManageItems = NAV_MANAGE.filter(item => {
              if (item.href.includes('clients')) return isAdmin || hasFeature('clients');
              if (item.href.includes('engagements')) return isAdmin || hasFeature('engagements');
              return true;
            });
            return visibleManageItems.length > 0 ? (
              <>
                <SectionLabel label="Manage" collapsed={!show} />
                {visibleManageItems.map(item => (
                  <NavLink key={item.href} item={item} active={isActive(item.href)} collapsed={!show} onNavigate={handleNavigate} />
                ))}
              </>
            ) : null;
          })()}

          <SectionLabel label="System" collapsed={!show} />
          {NAV_SYSTEM.map(item => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} collapsed={!show} onNavigate={handleNavigate} />
          ))}
          {isAdmin && (
            <NavLink item={NAV_ADMIN} active={isActive('/dashboard/admin')} collapsed={!show} onNavigate={handleNavigate} />
          )}

          {/* Spacer to prevent content from touching bottom */}
          <div style={{ minHeight: 12 }} />
        </nav>

        {/* ── User footer ───────────────────────────────────── */}
        <div style={{
          borderTop:     '1px solid var(--border-subtle)',
          padding:       show ? '12px 12px' : '12px 8px',
          flexShrink:    0,
          display:       'flex',
          flexDirection: 'column',
          gap:           8,
        }}>
          {/* Collapse toggle — desktop only */}
          {!isMobile && (
            <button
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              style={{
                display:        'flex',
                alignItems:     'center',
                gap:            8,
                width:          '100%',
                height:         32,
                padding:        collapsed ? '0' : '0 12px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                borderRadius:   'var(--radius-md)',
                background:     'none',
                border:         'none',
                cursor:         'pointer',
                fontSize:       12,
                color:          'var(--text-muted)',
                fontFamily:     'var(--font-sans)',
                transition:     'all 150ms ease',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = 'none';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
              }}
            >
              {collapsed
                ? <ChevronRight size={15} strokeWidth={1.5} />
                : <><ChevronLeft size={15} strokeWidth={1.5} /><span>Collapse</span></>
              }
            </button>
          )}

          {/* User card */}
          {show && (
            <div style={{
              display:      'flex',
              alignItems:   'center',
              gap:          10,
              padding:      '8px 10px',
              borderRadius: 'var(--radius-md)',
              background:   'var(--bg-elevated)',
              border:       '1px solid var(--border-subtle)',
            }}>
              <div style={{
                width:          32,
                height:         32,
                borderRadius:   'var(--radius-md)',
                background:     'var(--accent-subtle)',
                border:         '1px solid var(--accent-border)',
                display:        'flex',
                alignItems:     'center',
                justifyContent: 'center',
                flexShrink:     0,
              }}>
                <span style={{
                  fontSize:   11,
                  fontWeight: 600,
                  color:      'var(--accent-primary-text)',
                }}>
                  {initials}
                </span>
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontSize:     13,
                  fontWeight:   600,
                  color:        'var(--text-primary)',
                  margin:       0,
                  whiteSpace:   'nowrap',
                  overflow:     'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight:   1.3,
                }}>
                  {fullName || 'User'}
                </p>
                <p style={{
                  fontSize:     11,
                  color:        'var(--text-muted)',
                  margin:       0,
                  marginTop:    2,
                  whiteSpace:   'nowrap',
                  overflow:     'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight:   1.3,
                }}>
                  {email}
                </p>
              </div>
            </div>
          )}

          {/* Sign out */}
          <button
            onClick={logout}
            title={!show ? 'Sign out' : undefined}
            style={{
              display:        'flex',
              alignItems:     'center',
              gap:            8,
              width:          '100%',
              height:         34,
              padding:        show ? '0 12px' : '0',
              justifyContent: show ? 'flex-start' : 'center',
              borderRadius:   'var(--radius-md)',
              background:     'none',
              border:         'none',
              cursor:         'pointer',
              fontSize:       12,
              fontFamily:     'var(--font-sans)',
              fontWeight:     500,
              color:          'var(--text-muted)',
              transition:     'all 150ms ease',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'var(--danger-dim)';
              (e.currentTarget as HTMLElement).style.color = 'var(--danger)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'none';
              (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
            }}
          >
            <LogOut size={15} strokeWidth={1.5} />
            {show && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ── Desktop sidebar ───────────────────────────────────── */}
      <aside
        className="sidebar-desktop"
        style={{
          display:         'flex',
          flexDirection:   'column',
          flexShrink:      0,
          width:           collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)',
          minWidth:        collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)',
          maxWidth:        collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)',
          transition:      'width 200ms ease, min-width 200ms ease, max-width 200ms ease',
          borderRight:     '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-secondary)',
          overflow:        'hidden',
          height:          '100vh',
          position:        'sticky',
          top:             0,
        }}
      >
        <SidebarInner isMobile={false} />
      </aside>

      <style>{`
        @media (max-width: 767px) {
          .sidebar-desktop { display: none !important; }
        }
      `}</style>

      {/* ── Mobile backdrop ───────────────────────────────────── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position:   'fixed',
            inset:      0,
            zIndex:     40,
            background: 'var(--bg-overlay)',
          }}
        />
      )}

      {/* ── Mobile sidebar ────────────────────────────────────── */}
      <aside
        style={{
          position:        'fixed',
          top:             0,
          left:            0,
          bottom:          0,
          zIndex:          50,
          width:           280,
          maxWidth:        '85vw',
          backgroundColor: 'var(--bg-secondary)',
          borderRight:     '1px solid var(--border-default)',
          transform:       mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition:      'transform 220ms ease',
          display:         'flex',
          flexDirection:   'column',
          boxShadow:       mobileOpen ? '4px 0 24px rgba(0,0,0,0.2)' : 'none',
        }}
        aria-hidden={!mobileOpen}
      >
        <SidebarInner isMobile={true} />
      </aside>
    </>
  );
}
