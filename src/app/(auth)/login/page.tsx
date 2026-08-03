'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shield, Check, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/features/auth/services/auth.service';
import { getErrorCode } from '@/features/auth/hooks/use-auth';
import { Button, Alert } from '@/components/ui/design-system';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';

// ── Shared sub-components ─────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path fill="#F25022" d="M1 1h10v10H1z" />
      <path fill="#00A4EF" d="M13 1h10v10H13z" />
      <path fill="#7FBA00" d="M1 13h10v10H1z" />
      <path fill="#FFB900" d="M13 13h10v10H13z" />
    </svg>
  );
}

function OrDivider({ label = 'or continue with' }: { label?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
      <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
    </div>
  );
}

// Fix 7 — 6-box OTP input (replaces single text input) ─────────────────────

function OtpBoxes({ value, onChange, disabled }: {
  value: string[]; onChange: (v: string[]) => void; disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { refs.current[0]?.focus(); }, []);

  const handleChange = (i: number, v: string) => {
    const digit = v.replace(/\D/g, '').slice(-1);
    const next = [...value]; next[i] = digit; onChange(next);
    if (digit && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      const next = [...value]; next[i - 1] = ''; onChange(next);
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowLeft'  && i > 0) refs.current[i - 1]?.focus();
    else if   (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = Array(6).fill('');
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    onChange(next);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{
        fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)',
        fontFamily: 'var(--font-sans)', display: 'block',
      }}>
        Verification code
      </label>
      <div onPaste={handlePaste} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
        {value.map((digit, i) => (
          <input
            key={i}
            ref={el => { refs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            disabled={disabled}
            style={{
              width: '100%',
              paddingTop: 14,
              paddingBottom: 14,
              minWidth: 0,
              textAlign: 'center',
              fontSize: 20,
              fontWeight: 700,
              lineHeight: 1,
              borderRadius: 'var(--radius-md)',
              outline: 'none',
              fontFamily: 'var(--font-mono)',
              border: `1px solid ${digit ? 'var(--accent-primary)' : 'var(--border-default)'}`,
              backgroundColor: digit ? 'var(--accent-subtle)' : 'var(--bg-primary)',
              color: digit ? 'var(--accent-primary-text)' : 'var(--text-primary)',
              transition: 'all var(--transition-fast)',
              opacity: disabled ? 0.6 : 1,
              boxSizing: 'border-box',
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Left branded panel ────────────────────────────────────────────────────────
// Fix 1 — 38% width, dot-grid pattern, mock scan card, space-between layout

function LeftPanel() {
  const bullets = [
    '20+ professional security tools',
    'AI insights on every finding',
    'Self-hosted, open source, free',
  ];
  return (
    <div style={{
      flexBasis:      '420px',
      flexShrink:     0,
      /* Fix 1a — dot grid overlay on top of the gradient */
      background: [
        'radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)',
        'linear-gradient(135deg, var(--accent-secondary) 0%, var(--accent-primary-hover) 100%)',
      ].join(', '),
      backgroundSize: '24px 24px, 100% 100%',
      display:        'flex',
      flexDirection:  'column',
      /* Fix 5 — space-between so logo top, content center, footer bottom */
      justifyContent: 'space-between',
      padding:        '40px 36px',
      position:       'relative',
      overflow:       'hidden',
    }}>

      {/* Logo — top */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img
          src="/icon.svg"
          alt=""
          width={40}
          height={50}
          style={{ objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <p style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em', margin: 0 }}>
            Pentoolkit
          </p>
          <p style={{ fontSize: 9, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
            AI‑Powered Security Platform
          </p>
        </div>
      </div>

      {/* Center content — headline + bullets + mock card */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <h2 style={{
          fontSize: 28, fontWeight: 700, color: '#ffffff',
          letterSpacing: '-0.03em', lineHeight: 1.25,
          margin: 0, fontFamily: 'var(--font-sans)',
        }}>
          Security scanning that explains itself.
        </h2>

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {bullets.map(b => (
            <li key={b} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 20, height: 20, borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Check size={11} color="#ffffff" strokeWidth={2.5} />
              </div>
              <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', fontFamily: 'var(--font-sans)', minWidth: 0 }}>
                {b}
              </span>
            </li>
          ))}
        </ul>

        {/* Fix 1b — frosted glass mock scan card */}
        <div style={{
          background:   'rgba(255,255,255,0.10)',
          border:       '1px solid rgba(255,255,255,0.20)',
          borderRadius: 12,
          padding:      '16px 18px',
        }}>
          <p style={{
            fontFamily:    'var(--font-mono)',
            color:         '#ffffff',
            fontSize:      13,
            margin:        '0 0 10px',
            letterSpacing: '-0.01em',
          }}>
            api.example.com
          </p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {[
              { label: 'CRITICAL', bg: 'rgba(220,38,38,0.35)',   border: 'rgba(220,38,38,0.5)'  },
              { label: 'HIGH',     bg: 'rgba(234,88,12,0.35)',   border: 'rgba(234,88,12,0.5)'  },
              { label: 'MEDIUM',   bg: 'rgba(217,119,6,0.35)',   border: 'rgba(217,119,6,0.5)'  },
            ].map(pill => (
              <span key={pill.label} style={{
                fontSize:      10,
                fontWeight:    700,
                fontFamily:    'var(--font-sans)',
                letterSpacing: '0.05em',
                color:         '#ffffff',
                background:    pill.bg,
                border:        `1px solid ${pill.border}`,
                borderRadius:  4,
                padding:       '2px 7px',
              }}>
                {pill.label}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: 'rgba(74,222,128,0.9)',
              flexShrink: 0,
            }} />
            <p style={{
              fontSize: 11, color: 'rgba(255,255,255,0.7)',
              fontFamily: 'var(--font-sans)', margin: 0,
            }}>
              AI analysis ready
            </p>
          </div>
        </div>
      </div>

      {/* Footer — bottom */}
      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', fontFamily: 'var(--font-sans)', margin: 0 }}>
        A product by Rivedix Technology Solutions
      </p>
    </div>
  );
}

// ── Main login content ────────────────────────────────────────────────────────

function LoginContent() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const {
    user, isAuthenticated, isLoading,
    requestLoginOTP, verifyLoginOTP,
    otpLoading, otpSent, otpExpiresIn,
    error, clearError, resetOTP, refreshUser,
  } = useAuth();

  // Fix 7 — otp is now string[] to work with OtpBoxes
  const [email,              setEmail]             = useState('');
  const [otp,                setOtp]               = useState(['', '', '', '', '', '']);
  const [rememberMe,         setRememberMe]         = useState(false);
  const [googleLoading,      setGoogleLoading]      = useState(false);
  const [microsoftLoading,   setMicrosoftLoading]   = useState(false);
  const [successMsg,         setSuccessMsg]         = useState('');
  const [googleAccountEmail, setGoogleAccountEmail] = useState<string | null>(null);
  const [countdown,          setCountdown]          = useState<number | null>(null);
  const [sessionExpired,     setSessionExpired]      = useState(false);
  const [expiredModalOpen,   setExpiredModalOpen]    = useState(false);
  const [oauthError,         setOauthError]          = useState('');

  useEffect(() => {
    if (searchParams.get('expired') === 'true') {
      setSessionExpired(true);
      setExpiredModalOpen(true);
    }
    if (searchParams.get('registered') === 'true') setSuccessMsg('Account created. Sign in to continue.');
    const oauthErr = searchParams.get('error');
    if (oauthErr) setOauthError('Sign-in failed. Please try again.');
  }, [searchParams]);

  useEffect(() => {
    if (!otpExpiresIn) { setCountdown(null); return; }
    setCountdown(otpExpiresIn);
    const t = setInterval(() => setCountdown(c => (c && c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [otpExpiresIn]);

  useEffect(() => {
    // Never redirect when expired=true — stale user in memory caused this page
    // load via a middleware soft-nav redirect. Bouncing back to dashboard would
    // immediately re-trigger the middleware, creating a ~20ms infinite loop.
    if (!isLoading && isAuthenticated && user && searchParams.get('expired') !== 'true') {
      const redirect = searchParams.get('redirect');
      const dest = redirect ?? (user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard');
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, router, searchParams]);

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError(); setSuccessMsg(''); setGoogleAccountEmail(null);
    if (!email) return;
    try { await requestLoginOTP(email); }
    catch (err: unknown) {
      if (getErrorCode(err) === 'GOOGLE_ACCOUNT_USE_OAUTH') { clearError(); setGoogleAccountEmail(email); }
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    const code = otp.join('');
    if (!email || code.length !== 6) return;
    try { await verifyLoginOTP(email, code, rememberMe); } catch { }
  };

  const handleGoogleOAuth = async () => {
    setGoogleLoading(true); clearError();
    const redirect = searchParams.get('redirect');
    if (redirect) sessionStorage.setItem('ptk_oauth_redirect', redirect);
    try {
      const res = await authService.getGoogleAuthUrl();
      if (res?.url) { window.location.href = res.url; } else { setGoogleLoading(false); }
    } catch { setGoogleLoading(false); }
  };

  const handleMicrosoftOAuth = async () => {
    setMicrosoftLoading(true); clearError();
    const redirect = searchParams.get('redirect');
    if (redirect) sessionStorage.setItem('ptk_oauth_redirect', redirect);
    try {
      const res = await authService.getMicrosoftAuthUrl();
      if (res?.url) { window.location.href = res.url; } else { setMicrosoftLoading(false); }
    } catch { setMicrosoftLoading(false); }
  };

  const resetOtp = () => setOtp(['', '', '', '', '', '']);
  const fmtCountdown = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const otpComplete = otp.every(d => d !== '');

  const isExpiredPage = searchParams.get('expired') === 'true';
  if ((isLoading || isAuthenticated) && !isExpiredPage) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid var(--border-strong)', borderTopColor: 'var(--accent-primary)', animation: 'auth-spin 0.7s linear infinite' }} />
        <style>{`@keyframes auth-spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', width: '100%', fontFamily: 'var(--font-sans)' }}>

      {/* ── Left panel — hidden on mobile ── */}
      <div className="auth-left-panel">
        <LeftPanel />
      </div>

      {/* ── Right form panel ── */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '48px 32px',
        background: 'var(--bg-primary)',
        position: 'relative', minWidth: 0,
      }}>
        {/* Fix 2 — content max-width container */}
        <div style={{ width: '100%', maxWidth: 440 }}>

          {/* Alerts live outside the card */}
          {sessionExpired && !expiredModalOpen && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="warning" onDismiss={() => setSessionExpired(false)}>
                Your session expired. Please sign in again.
              </Alert>
            </div>
          )}
          {successMsg && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="success" onDismiss={() => setSuccessMsg('')}>{successMsg}</Alert>
            </div>
          )}
          {error && !googleAccountEmail && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="error" onDismiss={clearError}>{error}</Alert>
            </div>
          )}
          {oauthError && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="error" onDismiss={() => setOauthError('')}>{oauthError}</Alert>
            </div>
          )}
          {googleAccountEmail && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="info">
                {googleAccountEmail} is registered via Google. Use Google Sign-In below.
              </Alert>
            </div>
          )}

          {/* Fix 2 — form card */}
          <div style={{
            background:   'var(--bg-card)',
            border:       '1px solid var(--border-default)',
            boxShadow:    '0 4px 24px rgba(15,23,42,0.08)',
            borderRadius: 'var(--radius-xl)',
            padding:      40,
          }}>

            {/* Google account forced redirect */}
            {googleAccountEmail && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button
                  onClick={handleGoogleOAuth}
                  disabled={googleLoading}
                  className="auth-google-btn"
                  style={googleBtnStyle}
                >
                  <GoogleIcon />
                  {googleLoading ? 'Opening Google…' : 'Sign in with Google'}
                </button>
                <button
                  type="button"
                  onClick={() => { setGoogleAccountEmail(null); clearError(); }}
                  style={textBtnStyle}
                >
                  ← Use a different email
                </button>
              </div>
            )}

            {/* ── STEP 1: Email entry ── */}
            {!otpSent && !googleAccountEmail && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div>
                  <p style={{
                    fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                    margin: '0 0 6px', fontFamily: 'var(--font-sans)',
                  }}>
                    Welcome back
                  </p>
                  <h1 style={{
                    fontSize: 28, fontWeight: 600, color: 'var(--text-primary)',
                    letterSpacing: '-0.03em', margin: '0 0 8px',
                    fontFamily: 'var(--font-sans)', lineHeight: 1.2,
                  }}>
                    Sign in to Pentoolkit
                  </h1>
                  <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    Enter your email to receive a one-time code
                  </p>
                </div>

                <form onSubmit={handleRequestOTP} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Fix 3 — height 44, border-strong */}
                  <AuthInput
                    type="email"
                    label="Email address"
                    placeholder="you@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoFocus
                    disabled={otpLoading}
                    autoComplete="email"
                  />
                  {/* Fix 4 — height 44, fontSize 15, fontWeight 600 */}
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={!email || otpLoading}
                    loading={otpLoading}
                    style={{ width: '100%', height: 44, fontSize: 15, fontWeight: 600 }}
                  >
                    {otpLoading ? 'Sending code…' : 'Send code'}
                  </Button>
                </form>

                <OrDivider />

                {/* Fix 6 — Google button 44px, elevated bg, accent hover */}
                <button
                  type="button"
                  onClick={handleGoogleOAuth}
                  disabled={googleLoading || otpLoading}
                  className="auth-google-btn"
                  style={googleBtnStyle}
                >
                  <GoogleIcon />
                  {googleLoading ? 'Opening Google…' : 'Continue with Google'}
                </button>

                <button
                  type="button"
                  onClick={handleMicrosoftOAuth}
                  disabled={microsoftLoading || otpLoading}
                  className="auth-google-btn"
                  style={googleBtnStyle}
                >
                  <MicrosoftIcon />
                  {microsoftLoading ? 'Opening Microsoft…' : 'Continue with Microsoft'}
                </button>

                <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0 }}>
                  Don&apos;t have an account?{' '}
                  <Link href="/register" style={{ color: 'var(--accent-primary)', fontWeight: 500, textDecoration: 'none' }}>
                    Get started
                  </Link>
                </p>
              </div>
            )}

            {/* ── STEP 2: OTP entry ── */}
            {otpSent && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div>
                  <button
                    type="button"
                    onClick={() => { resetOtp(); resetOTP(); clearError(); }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...textBtnStyle, marginBottom: 16 }}
                  >
                    <ArrowLeft size={14} />
                    Back
                  </button>
                  <h1 style={{
                    fontSize: 24, fontWeight: 600, color: 'var(--text-primary)',
                    letterSpacing: '-0.03em', margin: '0 0 8px', fontFamily: 'var(--font-sans)',
                  }}>
                    Check your email
                  </h1>
                  <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    We sent a 6-digit code to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
                  </p>
                </div>

                <form onSubmit={handleVerifyOTP} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Fix 7 — OtpBoxes instead of single input */}
                  <OtpBoxes value={otp} onChange={setOtp} disabled={otpLoading} />

                  {countdown !== null && countdown > 0 && (
                    <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0 }}>
                      Code expires in{' '}
                      <span style={{ color: countdown < 60 ? 'var(--status-error)' : 'var(--text-secondary)', fontWeight: 600 }}>
                        {fmtCountdown(countdown)}
                      </span>
                    </p>
                  )}

                  {/* Remember me */}
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                    <button
                      type="button"
                      onClick={() => setRememberMe(v => !v)}
                      style={{
                        width: 18, height: 18, flexShrink: 0, borderRadius: 4, padding: 0,
                        border: `1.5px solid ${rememberMe ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                        backgroundColor: rememberMe ? 'var(--accent-primary)' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', transition: 'all var(--transition-fast)',
                      }}
                    >
                      {rememberMe && <Check size={10} color="#ffffff" strokeWidth={3} />}
                    </button>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                      Stay signed in for 30 days
                    </span>
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={!otpComplete || otpLoading}
                    loading={otpLoading}
                    style={{ width: '100%', height: 44, fontSize: 15, fontWeight: 600 }}
                  >
                    {otpLoading ? 'Verifying…' : 'Verify & sign in'}
                  </Button>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button type="button" onClick={() => { resetOtp(); resetOTP(); clearError(); }} style={textBtnStyle}>
                      ← Change email
                    </button>
                    <button
                      type="button"
                      onClick={() => { resetOtp(); requestLoginOTP(email); }}
                      disabled={otpLoading}
                      style={{ ...textBtnStyle, color: 'var(--accent-primary)', fontWeight: 500, opacity: otpLoading ? 0.5 : 1 }}
                    >
                      Resend code
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Terms — outside card */}
          <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 20, fontFamily: 'var(--font-sans)' }}>
            By signing in you agree to our{' '}
            <a href="https://rivedix.com/terms-service/" target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>
              Terms of Service
            </a>
            {' '}and{' '}
            <a href="https://rivedix.com/privacy-policy-2/" target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>
              Privacy Policy
            </a>
          </p>
        </div>
      </div>

      <style>{`
        .auth-left-panel { display: flex; }
        @media (max-width: 767px) { .auth-left-panel { display: none !important; } }
        @keyframes auth-spin { to { transform: rotate(360deg) } }
        /* Fix 6 — Google button hover via CSS (avoids JS object-assign flicker) */
        .auth-google-btn:hover {
          background: var(--bg-hover) !important;
          border-color: var(--accent-border) !important;
        }
      `}</style>

      {/* ── Session expired modal overlay ── */}
      {expiredModalOpen && (
        <>
          <div
            onClick={() => setExpiredModalOpen(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 9998,
              backgroundColor: 'var(--bg-overlay)',
              backdropFilter: 'blur(3px)',
            }}
          />
          <div style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24, pointerEvents: 'none',
          }}>
            <div style={{
              width: '100%', maxWidth: 360,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-md)',
              pointerEvents: 'all',
              fontFamily: 'var(--font-sans)',
              padding: '28px 24px',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 12, textAlign: 'center',
            }}>
              <div style={{
                width: 44, height: 44,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--status-warning)',
                marginBottom: 4,
              }}>
                <Shield size={22} strokeWidth={1.5} />
              </div>
              <p style={{
                fontSize: 16, fontWeight: 600, color: 'var(--text-primary)',
                margin: 0, letterSpacing: '-0.01em',
              }}>
                Session expired
              </p>
              <p style={{
                fontSize: 13, color: 'var(--text-secondary)',
                lineHeight: 1.55, margin: 0, maxWidth: 260,
              }}>
                Your session has ended. Please sign in again to continue.
              </p>
              <button
                onClick={() => setExpiredModalOpen(false)}
                style={{
                  marginTop: 4, width: '100%', height: 36,
                  fontSize: 13, fontWeight: 600,
                  fontFamily: 'var(--font-sans)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  color: 'var(--text-inverse)',
                  backgroundColor: 'var(--accent-primary)',
                  border: 'none',
                }}
              >
                Sign in
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Style constants ───────────────────────────────────────────────────────────

const textBtnStyle: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  fontSize: 13, color: 'var(--text-muted)',
  fontFamily: 'var(--font-sans)', padding: 0,
};

/* Fix 6 — Google button: always elevated bg, strong border, 44px */
const googleBtnStyle: React.CSSProperties = {
  width: '100%', height: 44,
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  fontSize: 14, fontWeight: 500, fontFamily: 'var(--font-sans)',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-default)',
  background: 'var(--bg-card)',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  transition: 'background var(--transition-fast), border-color var(--transition-fast)',
};

// ── AuthInput — Fix 3: 44px height + border-strong ───────────────────────────
// Separate from design-system Input so we control focus styles directly

function AuthInput({
  label, type = 'text', placeholder, value, onChange,
  autoFocus, disabled, autoComplete,
}: {
  label?: string; type?: string; placeholder?: string;
  value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoFocus?: boolean; disabled?: boolean; autoComplete?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      {label && (
        <label style={{
          display: 'block', fontSize: 11, fontWeight: 500,
          color: 'var(--text-secondary)', marginBottom: 4,
          fontFamily: 'var(--font-sans)',
        }}>
          {label}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
        disabled={disabled}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%',
          height: 44,
          padding: '0 12px',
          fontSize: 14,
          fontFamily: 'var(--font-sans)',
          color: 'var(--text-primary)',
          background: 'var(--bg-primary)',
          border: `1px solid ${focused ? 'var(--accent-primary)' : 'var(--border-default)'}`,
          borderRadius: 'var(--radius-md)',
          outline: 'none',
          boxShadow: focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
          transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
          opacity: disabled ? 0.5 : 1,
          boxSizing: 'border-box',
        }}
      />
    </div>
  );
}

// ── Page export ───────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid var(--border-strong)', borderTopColor: 'var(--accent-primary)', animation: 'auth-spin 0.7s linear infinite' }} />
        <style>{`@keyframes auth-spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}