'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

interface NavLinkItem {
  label: string;
  hash?: string;
  href?: string;
  badge?: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Platform', hash: 'features' },
  { label: 'Tools', hash: 'tools' },
  { label: 'CVSS Calculator', href: '/utilities/cvss-calculator', badge: 'FREE' },
  { label: 'Compare', hash: 'comparison' },
  { label: 'Pricing', href: '/pricing' },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const getHref = (link: { label: string; hash?: string; href?: string }) => {
    if (link.href) return link.href;
    return pathname === '/' ? `#${link.hash}` : `/#${link.hash}`;
  };

  return (
    <>
      <nav style={{
        position: 'fixed',
        top: scrolled ? 10 : 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        width: scrolled ? 'calc(100% - 48px)' : 'calc(100% - 32px)',
        maxWidth: scrolled ? 1280 : 1100,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        borderRadius: 12,
        border: '1px solid var(--mk-border)',
        background: scrolled || menuOpen
          ? 'rgba(255, 255, 255, 0.96)'
          : 'rgba(255, 255, 255, 0.6)',
        backdropFilter: 'blur(16px) saturate(1.8)',
        WebkitBackdropFilter: 'blur(16px) saturate(1.8)',
        boxShadow: scrolled
          ? '0 4px 24px rgba(15, 23, 42, 0.10), 0 1px 3px rgba(15, 23, 42, 0.06)'
          : '0 2px 8px rgba(15, 23, 42, 0.04)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        padding: '0 24px',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', width: '100%',
        }}>

          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
            <img
              src="/logo.svg"
              alt="Pentoolkit"
              width={scrolled ? 130 : 150}
              height={scrolled ? 44 : 51}
              style={{ objectFit: 'contain', transition: 'all 0.3s ease' }}
            />
          </Link>

          {/* Desktop links */}
          <ul style={{
            display: 'flex', alignItems: 'center', gap: 2,
            listStyle: 'none', margin: 0, padding: 0,
          }} className="mk-nav-links">
            {NAV_LINKS.map((link) => (
              <li key={link.label}>
                <a href={getHref(link)} className="mk-nav-link" style={{
                  fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 500,
                  color: 'var(--mk-text-muted)', textDecoration: 'none',
                  padding: '7px 14px', borderRadius: 6,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  transition: 'color 0.15s, background 0.15s',
                }}>
                  {link.label}
                  {link.badge && (
                    <span style={{
                      fontSize: 9, fontWeight: 800,
                      background: 'rgba(16, 185, 129, 0.12)',
                      color: '#059669',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      borderRadius: 4, padding: '1px 5px',
                      letterSpacing: '0.04em',
                      lineHeight: 1.2,
                    }}>
                      {link.badge}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>

          {/* Desktop actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            className="mk-nav-actions">
            <Link href="/login" className="mk-nav-link" style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 500,
              color: 'var(--mk-text-muted)', padding: '7px 16px',
              textDecoration: 'none', borderRadius: 6,
              transition: 'color 0.15s, background 0.15s',
            }}>
              Log in
            </Link>
            <Link href="/register" style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600,
              background: 'var(--mk-accent)', color: '#fff',
              padding: '9px 20px',
              borderRadius: 6,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
              boxShadow: '0 1px 3px rgba(99, 102, 241, 0.3)',
              whiteSpace: 'nowrap',
            }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.35)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(99, 102, 241, 0.3)';
              }}
            >
              Get Started
            </Link>
          </div>

          {/* Hamburger (mobile only) */}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="mk-hamburger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            style={{
              display: 'none',
              flexDirection: 'column', justifyContent: 'center',
              alignItems: 'center', gap: 5,
              width: 36, height: 36,
              background: 'none', border: 'none',
              cursor: 'pointer',
              padding: 0,
              borderRadius: 6,
              flexShrink: 0,
            }}
          >
            <span style={{
              display: 'block', width: 18, height: 1.5,
              background: 'var(--mk-text)',
              borderRadius: 1,
              transition: 'transform 0.2s, opacity 0.2s',
              transform: menuOpen ? 'translateY(6.5px) rotate(45deg)' : 'none',
            }} />
            <span style={{
              display: 'block', width: 18, height: 1.5,
              background: 'var(--mk-text)',
              borderRadius: 1,
              transition: 'opacity 0.2s',
              opacity: menuOpen ? 0 : 1,
            }} />
            <span style={{
              display: 'block', width: 18, height: 1.5,
              background: 'var(--mk-text)',
              borderRadius: 1,
              transition: 'transform 0.2s, opacity 0.2s',
              transform: menuOpen ? 'translateY(-6.5px) rotate(-45deg)' : 'none',
            }} />
          </button>

        </div>

        {/* Mobile dropdown menu */}
        <div className="mk-mobile-menu" style={{
          display: menuOpen ? 'flex' : 'none',
          flexDirection: 'column',
          position: 'absolute',
          top: 58, left: 0, right: 0,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(16px)',
          border: '1px solid var(--mk-border)',
          borderRadius: 'var(--mk-radius-lg)',
          padding: '12px 0 16px',
          boxShadow: '0 8px 32px rgba(15, 23, 42, 0.1)',
        }}>
          <div style={{ padding: '0 16px' }}>
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={getHref(link)}
                onClick={() => setMenuOpen(false)}
                className="mk-nav-link"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--mk-font-sans)',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--mk-text-muted)',
                  padding: '12px 12px',
                  borderRadius: 6,
                  textDecoration: 'none',
                  transition: 'color 0.15s, background 0.15s',
                }}
              >
                <span>{link.label}</span>
                {link.badge && (
                  <span style={{
                    fontSize: 9, fontWeight: 800,
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: '#059669',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: 4, padding: '1px 5px',
                    letterSpacing: '0.04em',
                    lineHeight: 1.2,
                  }}>
                    {link.badge}
                  </span>
                )}
              </a>
            ))}

            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, padding: '0 4px' }}>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                style={{
                  display: 'block', textAlign: 'center',
                  fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600,
                  color: 'var(--mk-text)', padding: '11px',
                  border: '1px solid var(--mk-border-strong)', borderRadius: 6,
                  textDecoration: 'none',
                }}
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                style={{
                  display: 'block', textAlign: 'center',
                  fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600,
                  background: 'var(--mk-accent)', color: '#fff',
                  padding: '11px', borderRadius: 6,
                  textDecoration: 'none',
                  boxShadow: '0 1px 3px rgba(99, 102, 241, 0.3)',
                }}
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <style>{`
        .mk-nav-link:hover {
          color: var(--mk-text) !important;
          background: var(--mk-accent-dim) !important;
        }
        @media (max-width: 768px) {
          .mk-nav-links   { display: none !important; }
          .mk-nav-actions { display: none !important; }
          .mk-hamburger   { display: flex !important; }
        }
        @media (min-width: 769px) {
          .mk-mobile-menu { display: none !important; }
        }
      `}</style>
    </>
  );
}
