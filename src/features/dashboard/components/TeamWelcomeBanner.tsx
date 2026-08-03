'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Users, X } from 'lucide-react';

function TeamWelcomeBannerInner() {
  const searchParams = useSearchParams();
  const [dismissed, setDismissed] = useState(false);
  const isTeamWelcome = searchParams?.get('welcome') === 'team';
  if (!isTeamWelcome || dismissed) return null;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '14px 18px',
      background: 'var(--accent-subtle)',
      border: '1px solid var(--accent-border)',
      borderRadius: 'var(--radius-lg)',
      fontFamily: 'var(--font-sans)',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        background: 'var(--accent-primary)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Users size={16} color="#fff" strokeWidth={1.5} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
          Your organization is ready
        </p>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          Invite team members from{' '}
          <Link href="/dashboard/org-settings" style={{ color: 'var(--accent-primary)', fontWeight: 500, textDecoration: 'none' }}>
            Organization Settings
          </Link>
          {' '}to start collaborating on scans and findings.
        </p>
      </div>
      <button
        onClick={() => setDismissed(true)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-muted)', flexShrink: 0 }}
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export function TeamWelcomeBanner() {
  return (
    <Suspense fallback={null}>
      <TeamWelcomeBannerInner />
    </Suspense>
  );
}
