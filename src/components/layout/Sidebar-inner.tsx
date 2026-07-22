'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
<<<<<<< Updated upstream
// import { Shield, Plus, ChevronLeft, ChevronRight, X, LogOut } from 'lucide-react';
import { Plus, ChevronLeft, ChevronRight, X, LogOut } from 'lucide-react';
// import Image from 'next/image';
=======
import { Plus, ChevronLeft, ChevronRight, X, LogOut } from 'lucide-react';
import Image from 'next/image';
>>>>>>> Stashed changes
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import {
  NAV_MAIN, NAV_EXPOSURE, NAV_SECURITY, NAV_REPORTS, NAV_MANAGE, NAV_SYSTEM, NAV_ADMIN,
  NavLink, SectionLabel,
} from './Sidebar-nav';

// ─── SidebarInner ─────────────────────────────────────────────────────────────

interface SidebarInnerProps {
  isMobile:      boolean;
  collapsed:     boolean;
  setCollapsed:  (v: boolean) => void;
  setMobileOpen: (v: boolean) => void;
}

export function SidebarInner({ isMobile, collapsed, setCollapsed, setMobileOpen }: SidebarInnerProps) {
  const { user, logout, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const fullName = getFullName(user);
  const initials = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';
  const email    = user?.email ?? '';

  const handleNavigate = () => setMobileOpen(false);
  const show = isMobile || !collapsed;

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    if (!showLogoutConfirm) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowLogoutConfirm(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [showLogoutConfirm]);

  return (
    <div style={{
      display:       'flex',
      flexDirection: 'column',
      height:        '100%',
      fontFamily:    'var(--font-sans)',
    }}>

      {/* ── Logo / Header ─────────────────────────────────── */}
      <div style={{
        display:        'flex',
        alignItems:     'center',
        gap:            10,
        padding:        collapsed && !isMobile ? '0' : '0 16px',
        justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
        height:         56,
        borderBottom:   '1px solid var(--border-subtle)',
        flexShrink:     0,
      }}>
        {show ? (
<<<<<<< Updated upstream
          <img
=======
          <Image
>>>>>>> Stashed changes
            src="/logo.svg"
            alt="Pentoolkit"
            width={160}
            height={54}
<<<<<<< Updated upstream
=======
            priority
>>>>>>> Stashed changes
            style={{ objectFit: 'contain', objectPosition: 'left center', flexShrink: 0 }}
          />
        ) : (
          <div style={{ width: 34, height: 34, flexShrink: 0, overflow: 'hidden' }}>
<<<<<<< Updated upstream
            <img
=======
            <Image
>>>>>>> Stashed changes
              src="/logo.svg"
              alt="Pentoolkit"
              width={34}
              height={34}
<<<<<<< Updated upstream
=======
              priority
>>>>>>> Stashed changes
              style={{ objectFit: 'none', objectPosition: '0 50%', width: 34, height: 34 }}
            />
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
            color:          'var(--text-inverse)',
            transition:     'all 150ms ease',
            boxShadow:      '0 1px 3px var(--accent-border)',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--accent-primary-hover)';
            (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px var(--accent-border)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--accent-primary)';
            (e.currentTarget as HTMLElement).style.boxShadow = '0 1px 3px var(--accent-border)';
          }}
        >
          <Plus size={15} strokeWidth={2} />
          {show && <span>New Scan</span>}
        </Link>
      </div>

      {/* ── Navigation ────────────────────────────────────── */}
      <nav style={{
        flex:           1,
        overflowY:      'auto',
        padding:        show ? '4px 12px' : '4px 8px',
        display:        'flex',
        flexDirection:  'column',
        minWidth:       0,
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--border-default) transparent',
      }}>
        <SectionLabel label="Main" collapsed={!show} first />
        {NAV_MAIN.map(item => (
          <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} collapsed={!show} onNavigate={handleNavigate} />
        ))}

        {/* Exposure Management — Threat Graph gated behind feature flag */}
        <SectionLabel label="Exposure" collapsed={!show} />
        {NAV_EXPOSURE.filter(item => {
          if (item.href.includes('graph')) return isAdmin || hasFeature('threat_graph');
          return true;
        }).map(item => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} collapsed={!show} onNavigate={handleNavigate} />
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
            if (item.href.includes('wizard'))      return isAdmin || hasFeature('report_wizard');
            if (item.href.includes('builder'))     return isAdmin || hasFeature('report_builder');
            if (item.href.includes('studio'))      return isAdmin || hasFeature('report_builder');
            if (item.href.includes('engagements')) return isAdmin || hasFeature('engagements');
            if (item.href.includes('clients'))     return isAdmin || hasFeature('clients');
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

        {/* System — Tools gated behind feature flag */}
        <SectionLabel label="System" collapsed={!show} />
        {NAV_SYSTEM.filter(item => {
          if (item.href.includes('tools')) return isAdmin || hasFeature('tools');
          return true;
        }).map(item => (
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
          onClick={() => setShowLogoutConfirm(true)}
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

      {/* ── Logout confirmation modal — portalled to document.body ── */}
      {showLogoutConfirm && createPortal(
        <>
          {/* Backdrop: covers full viewport including sticky TopNav */}
          <div
            onClick={() => setShowLogoutConfirm(false)}
            style={{
              position:        'fixed',
              inset:           0,
              zIndex:          9998,
              backgroundColor: 'var(--bg-overlay)',
              backdropFilter:  'blur(3px)',
            }}
          />
          {/* Modal card */}
          <div
            style={{
              position:        'fixed',
              inset:           0,
              zIndex:          9999,
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              padding:         24,
              pointerEvents:   'none',
            }}
          >
            <div
              style={{
                width:           '100%',
                maxWidth:        360,
                backgroundColor: 'var(--bg-card)',
                border:          '1px solid var(--border-default)',
                borderRadius:    'var(--radius-md)',
                boxShadow:       'var(--shadow-md)',
                pointerEvents:   'all',
                fontFamily:      'var(--font-sans)',
                padding:         '24px',
                display:         'flex',
                flexDirection:   'column',
                alignItems:      'center',
                gap:             12,
                textAlign:       'center',
              }}
            >
              <div style={{
                width:           40,
                height:          40,
                borderRadius:    'var(--radius-md)',
                backgroundColor: 'var(--bg-elevated)',
                border:          '1px solid var(--border-default)',
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
                color:           'var(--text-secondary)',
                marginBottom:    4,
              }}>
                <LogOut size={20} />
              </div>

              <p style={{
                fontSize:      16,
                fontWeight:    600,
                color:         'var(--text-primary)',
                margin:        0,
                letterSpacing: '-0.01em',
              }}>
                Sign out?
              </p>

              <p style={{
                fontSize:   13,
                color:      'var(--text-secondary)',
                lineHeight: 1.55,
                margin:     0,
                maxWidth:   260,
              }}>
                You'll need to log in again to access your account.
              </p>

              <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 4 }}>
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  style={{
                    flex:            1,
                    height:          34,
                    fontSize:        13,
                    fontWeight:      500,
                    fontFamily:      'var(--font-sans)',
                    borderRadius:    'var(--radius-md)',
                    cursor:          'pointer',
                    color:           'var(--text-primary)',
                    backgroundColor: 'var(--bg-elevated)',
                    border:          '1px solid var(--border-strong)',
                    transition:      'background 0.1s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-secondary)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => { logout(); setShowLogoutConfirm(false); }}
                  style={{
                    flex:            1,
                    height:          34,
                    fontSize:        13,
                    fontWeight:      500,
                    fontFamily:      'var(--font-sans)',
                    borderRadius:    'var(--radius-md)',
                    cursor:          'pointer',
                    color:           'var(--text-inverse)',
                    backgroundColor: 'var(--danger)',
                    border:          '1px solid var(--danger)',
                    transition:      'opacity 0.1s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
