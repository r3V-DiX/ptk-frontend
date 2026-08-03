'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/features/auth/services/auth.service';
import { Button, Alert } from '@/components/ui/design-system';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import {
  AuthInput, GoogleIcon, OrDivider, OtpBoxes, LeftPanel,
  textBtnStyle, googleBtnStyle,
} from './RegisterUI';

function getMsg(err: unknown) {
  const e = err as { response?: { data?: { message?: string } }; error?: { message?: string } };
  return e?.response?.data?.message ?? e?.error?.message;
}

export default function RegisterContent() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading, user, verifyRegisterOTP } = useAuth();

  // If the user came from an invite link, we send them back to /join after register
  // instead of /onboarding so the token is not lost.
  const redirectParam = searchParams.get('redirect') ?? '';
  const isInviteFlow  = redirectParam.startsWith('/join');

  const [step,           setStep]           = useState<'email' | 'otp'>('email');
  const [email,          setEmail]          = useState('');
  const [otp,            setOtp]            = useState(['', '', '', '', '', '']);
  const [form,           setForm]           = useState({ firstName: '', lastName: '' });
  const [loading,        setLoading]        = useState(false);
  const [googleLoading,  setGoogleLoading]  = useState(false);
  const [error,          setError]          = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [expiresIn,      setExpiresIn]      = useState<number | null>(null);
  const [countdown,      setCountdown]      = useState<number | null>(null);
  const [consentGiven,   setConsentGiven]   = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      // Invite flow: go to /join to accept — skip onboarding entirely
      if (isInviteFlow && redirectParam) {
        router.replace(redirectParam);
        return;
      }
      // Normal: welcome flag means we already pushed to /onboarding — don't override
      if (typeof window !== 'undefined' && sessionStorage.getItem('ptk_show_welcome')) return;
      redirectWithPolicyCheck(router.replace.bind(router), '/dashboard');
    }
  }, [isLoading, isAuthenticated, user, router, isInviteFlow, redirectParam]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (!expiresIn) { setCountdown(null); return; }
    setCountdown(expiresIn);
    const t = setInterval(() => setCountdown(c => (c && c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [expiresIn]);

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !consentGiven) {
      if (!consentGiven) setError('You must agree to the Privacy Policy to create an account.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authService.requestRegisterOTP(email);
      setExpiresIn(res.expiresIn ?? null);
      setResendCooldown(60);
      setStep('otp');
    } catch (err) { setError(getMsg(err) ?? 'Failed to send code.'); }
    finally { setLoading(false); }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) { setError('Enter all 6 digits'); return; }
    if (!form.firstName.trim() || !form.lastName.trim()) { setError('First and last name are required'); return; }
    setError('');
    setLoading(true);
    try {
      await verifyRegisterOTP(
        email, code, form.firstName.trim(), form.lastName.trim(),
        undefined,
        isInviteFlow ? redirectParam : undefined,
      );
      try {
        const { ptkClient } = await import('@/lib/api/client');
        await ptkClient.post('/api/v1/privacy/consent', {
          consented: true, source_page: '/register', form_name: 'registration',
        });
      } catch { /* non-fatal */ }
    } catch (err) {
      setError(getMsg(err) ?? 'Registration failed.');
      setOtp(['', '', '', '', '', '']);
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setLoading(true);
    try {
      const res = await authService.requestRegisterOTP(email);
      setExpiresIn(res.expiresIn ?? null);
      setResendCooldown(60);
      setOtp(['', '', '', '', '', '']);
    } catch (err) { setError(getMsg(err) ?? 'Failed to resend code'); }
    finally { setLoading(false); }
  };

  const handleGoogleOAuth = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const res = await authService.getGoogleAuthUrl();
      if (res?.url) {
        const popup = window.open(res.url, 'google-oauth', 'width=500,height=600,left=400,top=100');
        if (!popup) {
          setError('Popup blocked. Please allow popups for this site and try again.');
          setGoogleLoading(false);
          return;
        }
        const checkClosed = setInterval(() => {
          if (popup.closed) { clearInterval(checkClosed); setGoogleLoading(false); }
        }, 500);
      } else {
        setGoogleLoading(false);
      }
    } catch (err) { setError(getMsg(err) ?? 'Google sign-up failed'); setGoogleLoading(false); }
  };

  const fmtCountdown = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const otpComplete  = otp.every(d => d !== '');
  const formComplete = form.firstName.trim() && form.lastName.trim();

  if (isLoading || isAuthenticated) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid var(--border-strong)', borderTopColor: 'var(--accent-primary)', animation: 'auth-spin 0.7s linear infinite' }} />
        <style>{`@keyframes auth-spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', width: '100%', fontFamily: 'var(--font-sans)' }}>

      <div className="auth-left-panel"><LeftPanel /></div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 32px', background: 'var(--bg-primary)', minWidth: 0 }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          {error && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="error" onDismiss={() => setError('')}>{error}</Alert>
            </div>
          )}

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: '0 4px 24px rgba(15,23,42,0.08)', borderRadius: 'var(--radius-xl)', padding: 40 }}>

            {/* ── STEP 1: Email ── */}
            {step === 'email' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div>
                  <h1 style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.03em', margin: '0 0 8px', fontFamily: 'var(--font-sans)', lineHeight: 1.2 }}>
                    Create your account
                  </h1>
                  <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
                    Enter your email to get started
                  </p>
                </div>

                <form onSubmit={handleRequestOTP} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <AuthInput
                    type="email" label="Email address" placeholder="you@company.com"
                    value={email} onChange={e => setEmail(e.target.value)}
                    autoFocus disabled={loading} autoComplete="email"
                  />
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: `1px solid ${consentGiven ? 'var(--accent-border)' : 'var(--border-default)'}`, backgroundColor: consentGiven ? 'var(--accent-subtle)' : 'var(--bg-elevated)', transition: 'all 0.15s' }}>
                    <input type="checkbox" checked={consentGiven} onChange={e => setConsentGiven(e.target.checked)} disabled={loading}
                      style={{ marginTop: 2, width: 14, height: 14, flexShrink: 0, accentColor: 'var(--accent-primary)', cursor: 'pointer' }} />
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      I agree to the{' '}
                      <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>Privacy Policy</a>
                      {' '}and consent to processing of my personal data.
                    </span>
                  </label>
                  <Button type="submit" variant="primary" size="lg"
                    disabled={!email || !consentGiven || loading} loading={loading}
                    style={{ width: '100%', height: 44, fontSize: 15, fontWeight: 600 }}>
                    {loading ? 'Sending code…' : 'Send verification code'}
                  </Button>
                </form>

                <OrDivider />

                <button type="button" onClick={handleGoogleOAuth} disabled={googleLoading || loading}
                  className="auth-google-btn" style={googleBtnStyle}>
                  <GoogleIcon />
                  {googleLoading ? 'Opening Google…' : 'Continue with Google'}
                </button>

                <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                  Already have an account?{' '}
                  <Link href="/login" style={{ color: 'var(--accent-primary)', fontWeight: 500, textDecoration: 'none' }}>Sign in</Link>
                </p>
              </div>
            )}

            {/* ── STEP 2: OTP + name ── */}
            {step === 'otp' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div>
                  <button type="button" onClick={() => { setStep('email'); setError(''); setOtp(['', '', '', '', '', '']); }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...textBtnStyle, marginBottom: 16 }}>
                    <ArrowLeft size={14} /> Back
                  </button>
                  <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.03em', margin: '0 0 8px' }}>
                    Verify your email
                  </h1>
                  <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
                    We sent a code to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
                  </p>
                </div>

                <form onSubmit={handleVerifyAndRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <OtpBoxes value={otp} onChange={setOtp} disabled={loading} />

                  {countdown !== null && countdown > 0 && (
                    <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                      Code expires in{' '}
                      <span style={{ color: countdown < 60 ? 'var(--status-error)' : 'var(--text-secondary)', fontWeight: 600 }}>
                        {fmtCountdown(countdown)}
                      </span>
                    </p>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>your details</span>
                    <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
                  </div>

                  <div className="reg-name-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <AuthInput label="First name" value={form.firstName}
                      onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                      placeholder="Jane" disabled={loading} autoComplete="given-name" />
                    <AuthInput label="Last name" value={form.lastName}
                      onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                      placeholder="Smith" disabled={loading} autoComplete="family-name" />
                  </div>

                  <Button type="submit" variant="primary" size="lg"
                    disabled={loading || !otpComplete || !formComplete} loading={loading}
                    style={{ width: '100%', height: 44, fontSize: 15, fontWeight: 600 }}>
                    {loading ? 'Creating account…' : 'Create account'}
                  </Button>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button type="button" onClick={() => { setStep('email'); setError(''); setOtp(['', '', '', '', '', '']); }} style={textBtnStyle}>
                      ← Change email
                    </button>
                    <button type="button" onClick={handleResend} disabled={loading || resendCooldown > 0}
                      style={{ ...textBtnStyle, color: 'var(--accent-primary)', fontWeight: 500, opacity: (loading || resendCooldown > 0) ? 0.5 : 1 }}>
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 20 }}>
            Protected under India&apos;s{' '}
            <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>DPDP Act 2023</a>
            {' '}·{' '}
            <a href="/privacy-center" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>Privacy Center</a>
          </p>
        </div>
      </div>

      <style>{`
        .auth-left-panel { display: flex; }
        @media (max-width: 767px) {
          .auth-left-panel { display: none !important; }
          .reg-name-grid { grid-template-columns: 1fr !important; }
        }
        @keyframes auth-spin { to { transform: rotate(360deg) } }
        .auth-google-btn:hover { background: var(--bg-hover) !important; border-color: var(--accent-border) !important; }
      `}</style>
    </div>
  );
}
