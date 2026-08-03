'use client';

import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'var(--space-md)',
      backgroundColor: 'var(--bg-base)',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-sans)',
      padding: 'var(--space-lg)',
    }}>
      <span style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, color: 'var(--text-muted)' }}>404</span>
      <p style={{ fontSize: 'var(--text-base)', color: 'var(--text-secondary)', margin: 0 }}>
        Page not found
      </p>
      <Link
        href="/dashboard"
        style={{
          fontSize: 'var(--text-sm)',
          color: 'var(--accent-primary)',
          textDecoration: 'none',
        }}
      >
        Go to dashboard
      </Link>
    </div>
  );
}
