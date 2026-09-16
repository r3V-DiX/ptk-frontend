'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle, XCircle, Loader2, Building2, Users, ArrowRight, Mail, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { orgService } from '@/features/orgs/services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { logger } from '@/lib/utils/logger';
import { extractApiError } from '@/lib/utils/api-error';

// ─── Types ────────────────────────────────────────────────────────────────────

interface InvitePreview {
  org_id: string;
  org_name: string;
  org_slug: string;
  role: string;
  target_email?: string;
  email?: string;
  expires_at: string;
}

type State =
  | 'loading'          // fetching preview / auth resolving
  | 'preview'          // show confirm screen (authenticated)
  | 'mismatch'         // logged in with different email
  | 'accepting'        // POST in progress
  | 'declining'        // POST /decline in progress
  | 'declined'         // successfully declined
  | 'success'          // accepted
  | 'error'            // accept or decline failed
  | 'expired'          // token expired
  | 'no_token'         // no token in URL
  | 'unauthenticated'; // not logged in

// ─── Shared layout ────────────────────────────────────────────────────────────

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--bg-primary)',
      fontFamily: 'var(--font-sans)',
    }}>
      {/* Left branding panel */}
      <div className="join-left-panel" style={{
        flexBasis: 380,
        flexShrink: 0,
        background: [
          'radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)',
          'linear-gradient(135deg, var(--accent-secondary) 0%, var(--accent-primary-hover) 100%)',
        ].join(', '),
        backgroundSize: '24px 24px, 100% 100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '40px 36px',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Image src="/icon.svg" alt="Pentoolkit" width={36} height={44} style={{ objectFit: 'contain' }} />
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: '#fff', letterSpacing: '-0.02em', margin: 0 }}>
              Pentoolkit
            </p>
            <p style={{ fontSize: 9, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
              AI‑Powered Security Platform
            </p>
          </div>
        </div>

        {/* Center copy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)',
            border: '1px solid rgba(255,255,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Users size={26} color="#fff" strokeWidth={1.5} />
          </div>
          <h2 style={{ fontSize: 26, fontWeight: 700, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.25, margin: 0 }}>
            Join your team on Pentoolkit
          </h2>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', lineHeight: 1.65, margin: 0 }}>
            You&apos;ve been invited to collaborate on security scans, findings, and reports — all in one place.
          </p>

          {[
            '20+ professional security tools',
            'AI-powered finding insights',
            'Shared scans, targets & reports',
          ].map(f => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={14} color="rgba(255,255,255,0.8)" strokeWidth={1.5} />
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{f}</span>
            </div>
          ))}
        </div>

        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', margin: 0 }}>
          A product by Rivedix Technology Solutions
        </p>
      </div>

      {/* Right card */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '48px 32px',
      }}>
        <div style={{
          width: '100%', maxWidth: 440,
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-default)',
          boxShadow: '0 8px 40px rgba(15,23,42,0.14)',
          overflow: 'hidden',
        }}>
          <div style={{ height: 3, background: 'linear-gradient(90deg, var(--accent-secondary), var(--accent-primary))' }} />
          <div style={{ padding: '36px 36px 32px' }}>
            {/* Logo mark inside card */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
              <Image src="/icon.svg" alt="" width={22} height={27} style={{ objectFit: 'contain' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                Pentoolkit
              </span>
            </div>
            {children}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes join-spin { to { transform: rotate(360deg) } }
        @media (max-width: 767px) { .join-left-panel { display: none !important; } }
      `}</style>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '4px 10px', borderRadius: 'var(--radius-sm)',
      fontSize: 12, fontWeight: 600,
      color: 'var(--accent-primary-text)',
      background: 'var(--accent-subtle)',
      border: '1px solid var(--accent-border)',
      textTransform: 'capitalize',
    }}>
      {role}
    </span>
  );
}

// ─── Main inner ───────────────────────────────────────────────────────────────

function JoinPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, logout } = useAuth();

  const token = searchParams.get('token');

  const [state,   setState]   = useState<State>('loading');
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [errMsg,  setErrMsg]  = useState('');

  // Step 1: fetch preview (public, no auth needed)
  useEffect(() => {
    if (!token) { setState('no_token'); return; }

    orgService.previewInvitation(token)
      .then(data => {
        setPreview(data);
      })
      .catch((err: unknown) => {
        const statusCode = (err as any)?.error?.status_code ?? (err as any)?.response?.status;
        if (statusCode === 410) { setState('expired'); return; }
        const detail =
          (err as any)?.error?.detail ??
          (err as any)?.message ??
          'This invitation link is invalid or has already been used.';
        setErrMsg(detail);
        setState('error');
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Step 2: once auth resolves, decide initial state (preview vs unauthenticated vs mismatch)
  useEffect(() => {
    if (authLoading) return;
    if (state === 'no_token' || state === 'expired' || state === 'error' || state === 'declined') return;
    if (state === 'accepting' || state === 'declining' || state === 'success') return; // in progress or done
    if (!preview) return; // still loading preview

    const invitedEmail = preview.target_email || preview.email;
    if (!user) {
      setState('unauthenticated');
    } else if (invitedEmail && user.email && invitedEmail.trim().toLowerCase() !== user.email.trim().toLowerCase()) {
      setState('mismatch');
    } else {
      setState('preview');
    }
  }, [authLoading, user, preview, state]);

  const handleAccept = async () => {
    if (!token) return;
    setState('accepting');
    try {
      const result = await orgService.acceptInvitation(token);
      orgStore.setOrgId(result.org_id);
      sessionStore.applyContext({ active_org_id: result.org_id });
      setState('success');
    } catch (err: unknown) {
      const detail = extractApiError(err, 'Failed to accept invitation. Please try again.');
      setErrMsg(detail);
      setState('error');
      logger.error('[JoinPage] Failed to accept invitation', { err });
    }
  };

  const handleDecline = async () => {
    if (!token) return;
    setState('declining');
    try {
      await orgService.declineInvitation(token);
      setState('declined');
    } catch (err: unknown) {
      const detail = extractApiError(err, 'Failed to decline invitation.');
      setErrMsg(detail);
      setState('error');
      logger.error('[JoinPage] Failed to decline invitation', { err });
    }
  };

  const handleSwitchToInvitedEmail = async () => {
    try {
      await logout();
    } catch (err) {
      logger.warn('[JoinPage] Best-effort logout failed during email switch', { err });
    }
    const invitedEmail = preview?.target_email || preview?.email;
    const returnParam = encodeURIComponent(`/join?token=${token}`);
    const emailParam = invitedEmail ? `&email=${encodeURIComponent(invitedEmail)}` : '';
    router.push(`/login?redirect=${returnParam}${emailParam}`);
  };

  const handleSwitchAccount = async () => {
    try {
      await logout();
    } catch (err) {
      logger.warn('[JoinPage] Best-effort logout failed during account switch', { err });
    }
    const returnParam = encodeURIComponent(`/join?token=${token}`);
    router.push(`/login?redirect=${returnParam}`);
  };

  // ── no token ────────────────────────────────────────────────────────────────
  if (state === 'no_token') return (
    <Page>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 52, height: 52, borderRadius: '50%', margin: '0 auto 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <XCircle size={26} color="var(--text-muted)" strokeWidth={1.5} />
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Invalid invitation link
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          This link is missing a token. Check your email for the original invitation.
        </p>
        <Link href="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 20px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
          Go to login
        </Link>
      </div>
    </Page>
  );

  // ── expired ─────────────────────────────────────────────────────────────────
  if (state === 'expired') return (
    <Page>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 52, height: 52, borderRadius: '50%', margin: '0 auto 20px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <XCircle size={26} color="#ef4444" strokeWidth={1.5} />
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Invitation expired
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          This invitation link has expired. Ask your team admin to send a new one.
        </p>
        <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 20px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
          Go to dashboard
        </Link>
      </div>
    </Page>
  );

  // ── loading ──────────────────────────────────────────────────────────────────
  if (state === 'loading') return (
    <Page>
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <Loader2 size={36} strokeWidth={1.5} color="var(--accent-primary)" style={{ animation: 'join-spin 0.8s linear infinite', marginBottom: 16 }} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Loading invitation…</p>
      </div>
    </Page>
  );

  // ── unauthenticated ──────────────────────────────────────────────────────────
  if (state === 'unauthenticated') {
    const returnParam = encodeURIComponent(`/join?token=${token}`);
    return (
      <Page>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 20px', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Mail size={24} color="var(--accent-primary)" strokeWidth={1.5} />
          </div>

          <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            You&apos;ve been invited
          </h1>

          {preview && (
            <div style={{ margin: '12px 0 20px', padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Building2 size={18} color="var(--accent-primary)" strokeWidth={1.5} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{preview.org_name}</p>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>You&apos;ll join as <strong style={{ color: 'var(--text-secondary)' }}>{preview.role}</strong></p>
              </div>
            </div>
          )}

          <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Sign in or create a free account to accept this invitation.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link href={`/register?redirect=${returnParam}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
              Create account &amp; accept <ArrowRight size={15} />
            </Link>
            <Link href={`/login?redirect=${returnParam}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', fontSize: 14, fontWeight: 500, textDecoration: 'none' }}>
              Sign in to existing account
            </Link>
          </div>

          <p style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>
            Your invitation is preserved after sign in.
          </p>
        </div>
      </Page>
    );
  }

  // ── email mismatch ──────────────────────────────────────────────────────────
  if (state === 'mismatch' && preview) {
    const invitedEmail = preview.target_email || preview.email;
    return (
      <Page>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 20px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={26} color="#f59e0b" strokeWidth={1.5} />
          </div>

          <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Account Mismatch
          </h1>

          <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            This invitation to join <strong style={{ color: 'var(--text-secondary)' }}>{preview.org_name}</strong> was sent to:
          </p>

          <div style={{ margin: '0 0 16px', padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Invited address</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-primary-text)', fontFamily: 'var(--font-mono)' }}>{invitedEmail}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Signed in as</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{user?.email}</span>
            </div>
          </div>

          <p style={{ margin: '0 0 20px', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            To accept this invitation, please sign in with the invited email address.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {invitedEmail && (
              <button
                onClick={handleSwitchToInvitedEmail}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', fontSize: 14, fontWeight: 600, border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
              >
                Sign in as {invitedEmail} <ArrowRight size={15} />
              </button>
            )}
            <button
              onClick={handleSwitchAccount}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
            >
              Sign in with a different account
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 38, borderRadius: 'var(--radius-md)', background: 'transparent', color: 'var(--text-muted)', border: 'none', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </Page>
    );
  }

  // ── preview / confirm ────────────────────────────────────────────────────────
  if ((state === 'preview' || state === 'accepting' || state === 'declining') && preview) return (
    <Page>
      <div>
        {/* Org header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28, padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
          <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Building2 size={22} color="var(--accent-primary)" strokeWidth={1.5} />
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {preview.org_name}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {preview.org_slug}
            </p>
          </div>
        </div>

        <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Accept invitation
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          You&apos;ve been invited to join <strong style={{ color: 'var(--text-secondary)' }}>{preview.org_name}</strong>. Review the details below before accepting.
        </p>

        {/* Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1, marginBottom: 28, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-default)' }}>
          {[
            { label: 'Organization', value: preview.org_name },
            { label: 'Your role',    value: <RoleBadge role={preview.role} /> },
            { label: 'Signed in as', value: user?.email ?? '' },
            { label: 'Expires',      value: new Date(preview.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) },
          ].map((row, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', background: i % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-elevated)' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{row.label}</span>
              {typeof row.value === 'string'
                ? <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, textAlign: 'right' }}>{row.value}</span>
                : row.value}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            onClick={handleAccept}
            disabled={state === 'accepting' || state === 'declining'}
            style={{
              width: '100%', height: 44,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              borderRadius: 'var(--radius-md)', border: 'none',
              background: state === 'accepting' ? 'var(--accent-primary-hover)' : 'var(--accent-primary)',
              color: '#fff', fontSize: 14, fontWeight: 600,
              cursor: state === 'accepting' || state === 'declining' ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--font-sans)',
              opacity: state === 'accepting' || state === 'declining' ? 0.8 : 1,
              transition: 'background 0.15s',
            }}
          >
            {state === 'accepting'
              ? <><Loader2 size={15} style={{ animation: 'join-spin 0.8s linear infinite' }} /> Joining…</>
              : <>Accept &amp; join workspace <ArrowRight size={15} /></>}
          </button>

          <button
            onClick={handleDecline}
            disabled={state === 'accepting' || state === 'declining'}
            style={{
              width: '100%', height: 38,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)',
              background: 'transparent',
              color: 'var(--text-muted)', fontSize: 13, fontWeight: 500,
              cursor: state === 'accepting' || state === 'declining' ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--font-sans)',
              opacity: state === 'accepting' || state === 'declining' ? 0.6 : 1,
              transition: 'all 0.15s',
            }}
          >
            {state === 'declining'
              ? <><Loader2 size={13} style={{ animation: 'join-spin 0.8s linear infinite' }} /> Declining…</>
              : <>Decline invitation</>}
          </button>
        </div>

        <p style={{ marginTop: 14, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
          Not you?{' '}
          <Link href="/login" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>
            Sign in with a different account
          </Link>
        </p>
      </div>
    </Page>
  );

  // ── declined ─────────────────────────────────────────────────────────────────
  if (state === 'declined') return (
    <Page>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <XCircle size={28} color="var(--text-muted)" strokeWidth={1.5} />
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Invitation declined
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          You have declined the invitation to join {preview?.org_name || 'the organization'}. No access was granted and your account remains unchanged.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button
            onClick={() => router.replace('/dashboard')}
            style={{ padding: '9px 20px', fontSize: 13, fontWeight: 600, borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent-primary)', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
          >
            Go to dashboard
          </button>
          <Link
            href="/login"
            style={{ padding: '9px 20px', fontSize: 13, fontWeight: 500, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
          >
            Sign in
          </Link>
        </div>
      </div>
    </Page>
  );

  // ── success ──────────────────────────────────────────────────────────────────
  if (state === 'success' && preview) return (
    <Page>
      <div style={{ textAlign: 'center' }}>
        <div style={{ position: 'relative', width: 64, height: 64, margin: '0 auto 20px' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent-subtle)', border: '2px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={28} color="var(--accent-primary)" strokeWidth={1.5} />
          </div>
          <div style={{ position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: '50%', background: 'var(--accent-primary)', border: '2px solid var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={12} color="#fff" strokeWidth={2.5} />
          </div>
        </div>

        <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          You&apos;re in!
        </h1>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px 14px', borderRadius: 'var(--radius-lg)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', margin: '10px 0 16px' }}>
          <Building2 size={14} color="var(--accent-primary)" strokeWidth={1.5} />
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent-primary)' }}>{preview.org_name}</span>
        </div>

        <p style={{ margin: '0 0 28px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          You joined as <strong style={{ color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{preview.role}</strong>.
          You now have access to all scans, findings, and reports in this workspace.
        </p>

        <button
          onClick={() => router.replace('/dashboard')}
          style={{ width: '100%', height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent-primary)', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
        >
          Go to dashboard <ArrowRight size={15} />
        </button>
      </div>
    </Page>
  );

  // ── error ────────────────────────────────────────────────────────────────────
  return (
    <Page>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 20px', background: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <XCircle size={28} color="var(--sev-critical)" strokeWidth={1.5} />
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Invitation failed
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          {errMsg || 'Something went wrong. Please try again or contact your team admin.'}
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={() => router.replace('/dashboard')} style={{ padding: '9px 20px', fontSize: 13, fontWeight: 600, borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent-primary)', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            Go to dashboard
          </button>
          <Link href="/login" style={{ padding: '9px 20px', fontSize: 13, fontWeight: 500, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
            Sign in with different account
          </Link>
        </div>
      </div>
    </Page>
  );
}

// ─── Page wrapper ─────────────────────────────────────────────────────────────

export default function JoinPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <Loader2 size={32} strokeWidth={1.5} color="var(--accent-primary)" style={{ animation: 'join-spin 0.8s linear infinite' }} />
        <style>{`@keyframes join-spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    }>
      <JoinPageInner />
    </Suspense>
  );
}
