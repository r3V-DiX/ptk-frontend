'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import ThemeToggle from '@/components/ui/ThemeToggle';
import NotificationBell from '@/components/ui/NotificationBell';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { OrgSwitcher } from '@/components/shell/OrgSwitcher';
import { useShellStore } from '@/lib/store/shellStore';
import { Search, Sparkles, ChevronDown, User, Settings, LogOut } from 'lucide-react';

// ─── Icon button ──────────────────────────────────────────────────────────────

function NavIconBtn({
  onClick, title, ariaLabel, children, active = false, className = '',
}: {
  onClick:    () => void;
  title:      string;
  ariaLabel:  string;
  children:   React.ReactNode;
  active?:    boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      className={className}
      style={{
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        width:           32,
        height:          32,
        borderRadius:    8,
        border:          active ? '1px solid var(--accent-border)' : 'none',
        backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
        color:           active ? 'var(--accent-primary)' : 'var(--text-secondary)',
        cursor:          'pointer',
        flexShrink:      0,
        transition:      'background 0.2s ease, color 0.2s ease',
      }}
      onMouseEnter={e => {
        if (active) return;
        const el = e.currentTarget as HTMLElement;
        el.style.backgroundColor = 'var(--bg-elevated)';
        el.style.color           = 'var(--text-primary)';
      }}
      onMouseLeave={e => {
        if (active) return;
        const el = e.currentTarget as HTMLElement;
        el.style.backgroundColor = 'transparent';
        el.style.color           = 'var(--text-secondary)';
      }}
    >
      {children}
    </button>
  );
}

// ─── Divider ─────────────────────────────────────────────────────────────────

function NavDivider() {
  return (
    <div aria-hidden="true" style={{
      width: 1, height: 16,
      backgroundColor: 'var(--border-default)',
      flexShrink: 0, opacity: 0.5, margin: '0 6px',
    }} />
  );
}

// ─── TopNavActions ────────────────────────────────────────────────────────────

export function TopNavActions() {
  const router = useRouter();
  const { user, logout }                      = useAuth();
  const { openCommandPalette, toggleCopilot } = useShellStore();

  const [userMenuOpen,    setUserMenuOpen]    = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const fullName = getFullName(user);
  const initials = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';
  const email    = user?.email ?? '';
  const role     = user?.role === 'ADMIN' ? 'Admin' : 'Member';

  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setUserMenuOpen(false); };
    if (userMenuOpen) {
      document.addEventListener('mousedown', onMouse);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

  const handleLogoutConfirm = async () => {
    await logout();
    setLogoutModalOpen(false);
    router.push('/login');
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>

        {/* ── 1. Global search ─────────────────────────────────────────── */}
        {/*
            Full-width investigation bar. Wired to openCommandPalette() —
            clicking opens the command palette overlay (mounted in AppShell).
            Ctrl+K also triggers it via the CommandPalette's own keydown listener.
        */}
        <button
          onClick={openCommandPalette}
          title="Global search — Ctrl K"
          aria-label="Open global search"
          className="tn-search-bar"
          style={{
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'space-between',
            gap:             10,
            height:          34,
            minWidth:        320,
            maxWidth:        420,
            padding:         '0 10px 0 12px',
            borderRadius:    9,
            border:          '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-elevated)',
            color:           'var(--text-muted)',
            cursor:          'pointer',
            flexShrink:      0,
            fontFamily:      'var(--font-sans)',
            transition:      'border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement;
            el.style.borderColor = 'rgba(99,102,241,0.4)';
            el.style.backgroundColor = 'var(--bg-card)';
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement;
            el.style.borderColor     = 'var(--border-default)';
            el.style.backgroundColor = 'var(--bg-elevated)';
            el.style.boxShadow       = 'none';
          }}
          onFocus={e => {
            const el = e.currentTarget as HTMLElement;
            el.style.borderColor = 'rgba(99,102,241,0.55)';
            el.style.boxShadow   = '0 0 0 3px rgba(99,102,241,0.1)';
            el.style.outline     = 'none';
          }}
          onBlur={e => {
            const el = e.currentTarget as HTMLElement;
            el.style.borderColor = 'var(--border-default)';
            el.style.boxShadow   = 'none';
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={13} strokeWidth={1.8} style={{ color: 'var(--text-muted)', flexShrink: 0, opacity: 0.55 }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', letterSpacing: '0.01em', whiteSpace: 'nowrap', opacity: 0.7 }}>
              Search assets, IPs, CVEs, findings…
            </span>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
            <kbd style={{
              fontSize: 9, fontWeight: 600, color: 'var(--text-muted)',
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: 4, padding: '1px 5px', lineHeight: 1.6,
              fontFamily: 'var(--font-sans)', opacity: 0.75,
              display: 'inline-flex', alignItems: 'center',
            }}>Ctrl</kbd>
            <kbd style={{
              fontSize: 9, fontWeight: 600, color: 'var(--text-muted)',
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: 4, padding: '1px 5px', lineHeight: 1.6,
              fontFamily: 'var(--font-sans)', opacity: 0.75,
              display: 'inline-flex', alignItems: 'center',
            }}>K</kbd>
          </span>
        </button>

        {/* ── 2. AI Copilot — product feature button ────────────────────── */}
        {/*
            Wired to toggleCopilot() — opens the CopilotDrawer mounted in AppShell.
            Styled as a labelled pill so users immediately understand it's a feature,
            not just another icon.
        */}
        <button
          onClick={toggleCopilot}
          title="AI Security Copilot — ask about your attack surface"
          aria-label="Toggle AI Security Copilot"
          className="tn-copilot-btn"
          style={{
            display:         'inline-flex',
            alignItems:      'center',
            gap:             6,
            height:          32,
            padding:         '0 11px 0 9px',
            borderRadius:    8,
            border:          '1px solid rgba(99,102,241,0.28)',
            backgroundColor: 'rgba(99,102,241,0.07)',
            color:           'var(--accent-primary)',
            cursor:          'pointer',
            flexShrink:      0,
            fontFamily:      'var(--font-sans)',
            fontSize:        12,
            fontWeight:      600,
            letterSpacing:   '0.01em',
            whiteSpace:      'nowrap',
            transition:      'background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLElement;
            el.style.backgroundColor = 'rgba(99,102,241,0.13)';
            el.style.borderColor     = 'rgba(99,102,241,0.45)';
            el.style.boxShadow       = '0 0 0 3px rgba(99,102,241,0.08)';
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLElement;
            el.style.backgroundColor = 'rgba(99,102,241,0.07)';
            el.style.borderColor     = 'rgba(99,102,241,0.28)';
            el.style.boxShadow       = 'none';
          }}
        >
          <Sparkles size={13} strokeWidth={1.8} />
          <span className="tn-copilot-label">AI Copilot</span>
        </button>

        <NavDivider />

        {/* ── 3. Org / workspace ────────────────────────────────────────── */}
        <div className="tn-org-slot">
          <OrgSwitcher />
        </div>

        {/* ── 4. Utility actions ────────────────────────────────────────── */}
        <ThemeToggle />
        <NotificationBell />

        <NavDivider />

        {/* ── 5. User profile ───────────────────────────────────────────── */}
        <div ref={userMenuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setUserMenuOpen(v => !v)}
            aria-label="User menu"
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            style={{
              display:         'flex',
              alignItems:      'center',
              gap:             8,
              height:          34,
              padding:         '0 8px 0 5px',
              borderRadius:    9,
              border:          'none',
              background:      userMenuOpen ? 'var(--bg-elevated)' : 'transparent',
              cursor:          'pointer',
              flexShrink:      0,
              transition:      'background 0.2s ease',
            }}
            onMouseEnter={e => {
              if (userMenuOpen) return;
              (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
            }}
            onMouseLeave={e => {
              if (userMenuOpen) return;
              (e.currentTarget as HTMLElement).style.background = 'transparent';
            }}
          >
            {/* Avatar — round, accent-tinted */}
            <div className="tn-avatar" style={{
              width:           30,
              height:          30,
              borderRadius:    '50%',
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              backgroundColor: 'rgba(99,102,241,0.1)',
              border:          '1.5px solid rgba(99,102,241,0.3)',
              flexShrink:      0,
              transition:      'border-color 0.2s ease',
            }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.04em', lineHeight: 1 }}>
                {initials}
              </span>
            </div>

            {/* Name + role */}
            <span className="tn-username" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.015em', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                {fullName || 'User'}
              </span>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.3, opacity: 0.8 }}>
                {role}
              </span>
            </span>

            <ChevronDown
              size={11}
              strokeWidth={2}
              className="tn-username"
              style={{
                color:      'var(--text-muted)',
                flexShrink: 0,
                opacity:    0.55,
                transition: 'transform 0.2s ease',
                transform:  userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            />
          </button>

          {/* ── Dropdown ──────────────────────────────────────────────── */}
          {userMenuOpen && (
            <div
              role="menu"
              style={{
                position:     'absolute',
                top:          'calc(100% + 6px)',
                right:        0,
                zIndex:       'var(--z-overlay)' as unknown as number,
                minWidth:     224,
                background:   'var(--bg-card)',
                border:       '1px solid var(--border-default)',
                borderRadius: 12,
                boxShadow:    '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
                overflow:     'hidden',
                animation:    'shell-drop 0.15s cubic-bezier(0.16,1,0.3,1)',
              }}
            >
              {/* Identity header */}
              <div style={{
                padding: '12px 12px 10px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex', alignItems: 'center', gap: 10,
                margin: '6px 6px 0',
              }}>
                <div style={{
                  width: 34, height: 34, borderRadius: '50%',
                  backgroundColor: 'rgba(99,102,241,0.1)',
                  border: '1.5px solid rgba(99,102,241,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.04em' }}>{initials}</span>
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.015em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                    {fullName || 'User'}
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                    {email}
                  </p>
                </div>
              </div>

              <div style={{ padding: '6px' }}>
                {([
                  { href: '/dashboard/profile',  label: 'Profile',  Icon: User     },
                  { href: '/dashboard/settings', label: 'Settings', Icon: Settings },
                ] as { href: string; label: string; Icon: typeof User }[]).map(({ href, label, Icon }) => (
                  <Link
                    key={href} href={href} role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="tn-dd-item"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 9,
                      padding: '8px 10px', borderRadius: 8,
                      fontSize: 13, color: 'var(--text-secondary)',
                      textDecoration: 'none',
                      transition: 'background 0.18s ease, color 0.18s ease',
                    }}
                  >
                    <Icon size={13} strokeWidth={1.5} style={{ flexShrink: 0, opacity: 0.6 }} />
                    {label}
                  </Link>
                ))}

                <div role="separator" style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />

                <button
                  role="menuitem"
                  onClick={() => { setUserMenuOpen(false); setLogoutModalOpen(true); }}
                  className="tn-dd-item tn-dd-signout"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 9,
                    width: '100%', padding: '8px 10px', borderRadius: 8,
                    fontSize: 13, color: 'var(--danger)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    textAlign: 'left', transition: 'background 0.18s ease',
                    fontFamily: 'var(--font-sans)',
                  }}
                >
                  <LogOut size={13} strokeWidth={1.5} style={{ flexShrink: 0, opacity: 0.6 }} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onLogout={handleLogoutConfirm}
      />

      <style>{`
        @media (max-width: 900px)  { .tn-copilot-label { display: none; } }
      `}</style>
    </>
  );
}
