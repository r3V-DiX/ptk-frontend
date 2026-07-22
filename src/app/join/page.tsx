'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield, CheckCircle, XCircle, Loader2, Building2 } from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { orgService } from '@/features/orgs/services/org.service';
import { orgStore } from '@/lib/store/orgStore';

// ─── Inner component (needs Suspense for useSearchParams) ─────────────────────

type State = 'loading' | 'accepting' | 'success' | 'error' | 'no_token' | 'unauthenticated';

function JoinPageInner() {
  const router        = useRouter();
  const searchParams  = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();

  const token = searchParams.get('token');

  const [state,   setState]   = useState<State>('loading');
  const [message, setMessage] = useState('');
  const [orgName, setOrgName] = useState('');

  useEffect(() => {
    if (authLoading) return;

    if (!token) {
      setState('no_token');
      return;
    }

    if (!user) {
      // Not logged in — redirect to login with return URL
      setState('unauthenticated');
      const returnTo = encodeURIComponent(`/join?token=${token}`);
      setTimeout(() => router.replace(`/login?returnTo=${returnTo}`), 1800);
      return;
    }

    // Logged in and have a token — accept it
    setState('accepting');

    orgService.acceptInvitation(token)
      .then((result) => {
        orgStore.setOrgId(result.org_id);
        setOrgName(result.org_id); // will be overridden below if we can fetch org name
        setState('success');
        setMessage(`You joined as ${result.role}.`);
        // Fetch org name for display, then redirect
        return orgService.getOrg(result.org_id)
          .then(org => setOrgName(org.name))
          .catch(() => {/* non-critical */})
          .finally(() => {
            setTimeout(() => router.replace('/dashboard'), 2000);
          });
      })
      .catch((err: unknown) => {
        const detail =
          (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
          (err as { message?: string })?.message ??
          'The invitation link is invalid or has already been used.';
        setMessage(detail);
        setState('error');
      });
  }, [authLoading, user, token, router]);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-primary)', padding: 24,
    }}>
      <div style={{
        width: 400, maxWidth: '100%',
        background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-xl)',
        padding: '40px 36px', textAlign: 'center',
      }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 32 }}>
          <Shield size={22} color="var(--accent-primary)" strokeWidth={1.5} />
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Pentoolkit
          </span>
        </div>

        {/* Loading / accepting */}
        {(state === 'loading' || state === 'accepting') && (
          <>
            <Loader2
              size={40} strokeWidth={1.5}
              color="var(--accent-primary)"
              style={{ animation: 'spin 0.8s linear infinite', marginBottom: 20 }}
            />
            <h1 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
              {state === 'accepting' ? 'Accepting invitation…' : 'Loading…'}
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              {state === 'accepting' ? 'Joining your team, just a moment.' : 'Verifying your session.'}
            </p>
          </>
        )}

        {/* Success */}
        {state === 'success' && (
          <>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 20px',
            }}>
              <CheckCircle size={28} color="var(--accent-primary)" strokeWidth={1.5} />
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
              You&apos;re in!
            </h1>
            {orgName && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '5px 12px', borderRadius: 'var(--radius-md)',
                background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                margin: '0 0 10px',
              }}>
                <Building2 size={13} color="var(--accent-primary)" strokeWidth={1.5} />
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--accent-primary)' }}>
                  {orgName}
                </span>
              </div>
            )}
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              {message} Redirecting to dashboard…
            </p>
          </>
        )}

        {/* Error */}
        {state === 'error' && (
          <>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 20px',
            }}>
              <XCircle size={28} color="#ef4444" strokeWidth={1.5} />
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
              Invitation failed
            </h1>
            <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {message}
            </p>
            <button
              onClick={() => router.replace('/dashboard')}
              style={{
                padding: '9px 20px', fontSize: 13, fontWeight: 500,
                borderRadius: 'var(--radius-md)', border: 'none',
                background: 'var(--accent-primary)', color: '#fff', cursor: 'pointer',
              }}
            >
              Go to dashboard
            </button>
          </>
        )}

        {/* No token */}
        {state === 'no_token' && (
          <>
            <XCircle size={40} color="var(--text-muted)" strokeWidth={1.5} style={{ marginBottom: 20 }} />
            <h1 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
              Invalid link
            </h1>
            <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)' }}>
              This invitation link is missing a token. Check your email for the correct link.
            </p>
            <button
              onClick={() => router.replace('/dashboard')}
              style={{
                padding: '9px 20px', fontSize: 13, fontWeight: 500,
                borderRadius: 'var(--radius-md)', border: 'none',
                background: 'var(--accent-primary)', color: '#fff', cursor: 'pointer',
              }}
            >
              Go to dashboard
            </button>
          </>
        )}

        {/* Not authenticated */}
        {state === 'unauthenticated' && (
          <>
            <Shield size={40} color="var(--accent-primary)" strokeWidth={1.5} style={{ marginBottom: 20 }} />
            <h1 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
              Sign in first
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              You need to be signed in to accept this invitation. Redirecting to login…
            </p>
          </>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Page (Suspense boundary for useSearchParams) ─────────────────────────────

export default function JoinPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <Loader2 size={32} strokeWidth={1.5} color="var(--accent-primary)" style={{ animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    }>
      <JoinPageInner />
    </Suspense>
  );
}
