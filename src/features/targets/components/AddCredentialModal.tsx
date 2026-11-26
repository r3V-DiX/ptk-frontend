'use client';
// src/features/targets/components/AddCredentialModal.tsx
// Two-column credential setup modal with auth type cards, JWT expiry detection,
// smart probe path defaults, and per-type extraction guides.

import React, { useState, useEffect } from 'react';
import {
  X, Key, Cookie, Hash, User, Loader2,
  AlertTriangle, CheckCircle2, Info, Search,
} from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { createPortal } from 'react-dom';
import { ptkClient } from '@/lib/api/client';

// ── Types ─────────────────────────────────────────────────────────────────────

type AuthType = 'bearer' | 'cookie_jar' | 'custom_headers' | 'basic';

export interface AddCredentialPayload {
  role_name: string;
  auth_type: AuthType;
  payload: Record<string, unknown>;
  probe_path?: string;
  is_baseline_role: boolean;
}

interface Props {
  targetId: string;
  targetHost: string;
  onSave: (data: AddCredentialPayload) => Promise<void>;
  onClose: () => void;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const AUTH_TYPES: { type: AuthType; label: string; sub: string; icon: React.ElementType }[] = [
  { type: 'bearer',         label: 'Bearer Token',    sub: 'JWT / API key',       icon: Key     },
  { type: 'cookie_jar',     label: 'Cookie Jar',      sub: 'Session cookies',     icon: Cookie  },
  { type: 'custom_headers', label: 'Custom Headers',  sub: 'X-API-Key etc.',      icon: Hash    },
  { type: 'basic',          label: 'Basic Auth',      sub: 'Username / password', icon: User    },
];

const PROBE_DEFAULTS: Record<AuthType, string> = {
  bearer:         '/api/v2/auth/me',
  cookie_jar:     '/api/v2/auth/me',
  custom_headers: '/api/health',
  basic:          '/',
};

interface Guide {
  steps: { text: string; code?: string }[];
  tip: string;
  alt?: string;
}

const GUIDES: Record<AuthType, Guide> = {
  bearer: {
    steps: [
      { text: 'Open DevTools (F12) → Network tab → click the XHR or Fetch filter.' },
      { text: 'Log in or refresh the page, then click any /api/ request in the list.' },
      { text: 'Go to Headers → Request Headers and find the Authorization field — it looks like: ', code: 'Bearer eyJhbGciOiJIUzI1...' },
      { text: 'Copy everything after "Bearer " and paste it into the token field below.' },
    ],
    tip: 'You can paste the full "Bearer eyJ..." header — the prefix is stripped automatically. JWTs show expiry once pasted.',
    alt: 'Can\'t find it? Try Application tab → Local Storage → look for access_token, token, or jwt.',
  },
  cookie_jar: {
    steps: [
      { text: 'Open DevTools (F12) → Application tab (Chrome) or Storage tab (Firefox).' },
      { text: 'Expand Cookies in the left panel → click your domain.' },
      { text: 'Copy the auth cookies (e.g. session_id, auth_token, csrf_token) and paste as:', code: 'session_id=abc123; csrf_token=xyz' },
      { text: 'Include every cookie the site needs — missing one often causes the session to fail.' },
    ],
    tip: 'The scanner sends these cookies as-is with every request. Session cookies expire like normal — update when your session expires.',
    alt: 'Alternative: Network tab → any request → Headers → Request Headers → Cookie row.',
  },
  custom_headers: {
    steps: [
      { text: 'Find the auth header name from your API docs (e.g. X-API-Key, X-Auth-Token).' },
      { text: 'Or check DevTools → Network → any request → Request Headers for X- prefixed fields.' },
      { text: 'Paste one header per line in the field:', code: 'X-API-Key: sk_live_abc123' },
    ],
    tip: 'Do not add Authorization or Cookie here — use Bearer or Cookie Jar types for those instead.',
  },
  basic: {
    steps: [
      { text: 'Enter the username and password for this role.' },
      { text: 'The scanner sends them as HTTP Basic Auth with every request:', code: 'Authorization: Basic <base64>' },
      { text: 'Use a dedicated test account — never a real user\'s credentials.' },
    ],
    tip: 'Basic auth is common for internal tools and legacy APIs. Credentials are base64-encoded in transit.',
  },
};

// ── JWT expiry helper ─────────────────────────────────────────────────────────

function decodeJwtExpiry(token: string): Date | null {
  try {
    const parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload.exp || typeof payload.exp !== 'number') return null;
    return new Date(payload.exp * 1000);
  } catch {
    return null;
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

export function AddCredentialModal({ targetId, targetHost, onSave, onClose }: Props) {
  const [roleName,    setRoleName]    = useState('user');
  const [authType,    setAuthType]    = useState<AuthType>('bearer');
  const [bearerToken, setBearerToken] = useState('');
  const [cookiesRaw,  setCookiesRaw]  = useState('');
  const [headersRaw,  setHeadersRaw]  = useState('');
  const [basicUser,   setBasicUser]   = useState('');
  const [basicPass,   setBasicPass]   = useState('');
  const [probePath,   setProbePath]   = useState(PROBE_DEFAULTS.bearer);
  const [isBaseline,  setIsBaseline]  = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [error,       setError]       = useState('');
  const [mounted,     setMounted]     = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [discoverResult, setDiscoverResult] = useState<{ path: string; confidence: string; method: string } | null>(null);
  const [discoverError,  setDiscoverError]  = useState<string | null>(null);

  useEffect(() => { setMounted(true); }, []);

  // Update probe default when auth type changes
  useEffect(() => {
    setProbePath(PROBE_DEFAULTS[authType]);
  }, [authType]);

  // JWT expiry state
  const jwtExpiry = authType === 'bearer' ? decodeJwtExpiry(bearerToken) : null;
  const jwtExpired  = jwtExpiry !== null && jwtExpiry < new Date();
  const jwtSoonExp  = jwtExpiry !== null && !jwtExpired &&
    (jwtExpiry.getTime() - Date.now()) < 24 * 60 * 60 * 1000;

  // Keyboard close
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const handleDiscover = async () => {
    if (discovering) return;
    setDiscovering(true);
    setDiscoverResult(null);
    setDiscoverError(null);

    // Build a minimal payload to send to the discovery endpoint
    let payload: Record<string, unknown> = {};
    if (authType === 'bearer' && bearerToken.trim()) {
      const clean = bearerToken.trim().replace(/^Bearer\s+/i, '');
      payload = { token: clean, user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined };
    } else if (authType === 'cookie_jar' && cookiesRaw.trim()) {
      try {
        payload = cookiesRaw.trim().startsWith('{')
          ? JSON.parse(cookiesRaw)
          : { cookies: Object.fromEntries(cookiesRaw.split(';').map(c => { const [k,...v] = c.split('='); return [k.trim(), v.join('=').trim()]; }).filter(([k,v]) => k && v)) };
      } catch { payload = {}; }
    } else if (authType === 'basic' && basicUser.trim()) {
      payload = { username: basicUser.trim(), password: basicPass };
    }

    try {
      const res = await ptkClient.post(
        `/api/v2/targets/${targetId}/credentials/probe-discover`,
        { auth_type: authType, payload },
      );
      const data = res.data?.data ?? res.data;
      if (data.discovered_path) {
        setProbePath(data.discovered_path);
        setDiscoverResult({ path: data.discovered_path, confidence: data.confidence, method: data.method });
      } else {
        setDiscoverError(data.error || 'No valid probe endpoint found. Enter one manually.');
      }
    } catch (e: unknown) {
      setDiscoverError(e instanceof Error ? e.message : 'Discovery failed.');
    } finally {
      setDiscovering(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (jwtExpired) {
      setError('This token has already expired — paste a fresh one before saving.');
      return;
    }

    let payload: Record<string, unknown> = {};

    if (authType === 'bearer') {
      if (!bearerToken.trim()) { setError('Bearer token is required.'); return; }
      let clean = bearerToken.trim().replace(/^Bearer\s+/i, '');
      if (clean.startsWith('{')) {
        try {
          const p = JSON.parse(clean);
          clean = (p.bearer_token || p.token || p.access_token || p.session_token || clean) as string;
        } catch {}
      }
      payload = { token: clean, user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined };
    } else if (authType === 'cookie_jar') {
      if (!cookiesRaw.trim()) { setError('Session cookies are required.'); return; }
      try {
        payload = cookiesRaw.trim().startsWith('{')
          ? JSON.parse(cookiesRaw)
          : { cookies: Object.fromEntries(cookiesRaw.split(';').map(c => { const [k,...v] = c.split('='); return [k.trim(), v.join('=').trim()]; }).filter(([k,v]) => k && v)) };
        if (!Object.keys(payload.cookies ?? payload).length) { setError('Provide at least one valid cookie (key=value).'); return; }
      } catch { setError('Invalid format. Use key=val; pairs or JSON.'); return; }
    } else if (authType === 'custom_headers') {
      if (!headersRaw.trim()) { setError('At least one header is required.'); return; }
      try {
        payload = headersRaw.trim().startsWith('{')
          ? JSON.parse(headersRaw)
          : { headers: Object.fromEntries(headersRaw.split('\n').map(h => { const [k,...v] = h.split(':'); return [k.trim(), v.join(':').trim()]; }).filter(([k,v]) => k && v)) };
        if (!Object.keys(payload.headers ?? payload).length) { setError('Provide at least one header (Header-Name: value).'); return; }
      } catch { setError('Invalid format. Use "Header: Value" per line or JSON.'); return; }
    } else {
      if (!basicUser.trim()) { setError('Username is required.'); return; }
      payload = { username: basicUser.trim(), password: basicPass };
    }

    setSaving(true);
    try {
      await onSave({
        role_name:       roleName.trim().toLowerCase(),
        auth_type:       authType,
        payload,
        probe_path:      probePath.trim() || undefined,
        is_baseline_role: isBaseline,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save credential.');
      setSaving(false);
    }
  };

  const guide = GUIDES[authType];

  const inp: React.CSSProperties = {
    width: '100%', padding: '8px 12px', fontSize: 12,
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)', outline: 'none',
    fontFamily: 'var(--font-mono)',
  };

  const content = (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 1100,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16, background: 'rgba(0,0,0,0.45)',
        backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
        animation: 'ptk-fade-in 0.18s ease',
      }}
    >
      <div style={{
        width: '100%', maxWidth: 880,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.3)',
        display: 'flex', flexDirection: 'column',
        height: 'min(660px, calc(100vh - 64px))',
        overflow: 'hidden',
        animation: 'ptk-dialog-in 0.26s cubic-bezier(0.16,1,0.3,1)',
      }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Add Role Credential</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
              Target: <span style={{ fontFamily: 'var(--font-mono)' }}>{targetHost}</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>

          {/* Left — form */}
          <div style={{ flex: 1, minWidth: 0, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Role name */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Role Name</label>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                {['user', 'admin', 'platformadmin', 'auditor'].map(r => (
                  <button key={r} type="button" onClick={() => setRoleName(r)}
                    style={{ padding: '3px 10px', borderRadius: 'var(--radius-sm)', fontSize: 11, cursor: 'pointer', border: `1px solid ${roleName === r ? 'var(--accent-primary)' : 'var(--border-default)'}`, background: roleName === r ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)', color: roleName === r ? 'var(--accent-primary)' : 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    {r}
                  </button>
                ))}
              </div>
              <input type="text" value={roleName} onChange={e => setRoleName(e.target.value)} placeholder="or type a custom role name" style={inp} />
            </div>

            {/* Auth type cards */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Authentication Method</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {AUTH_TYPES.map(({ type, label, sub, icon: Icon }) => {
                  const sel = authType === type;
                  return (
                    <button key={type} type="button" onClick={() => setAuthType(type)}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: `1px solid ${sel ? 'var(--accent-primary)' : 'var(--border-default)'}`, background: sel ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)', textAlign: 'left' }}>
                      <Icon size={16} style={{ color: sel ? 'var(--accent-primary)' : 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: sel ? 'var(--accent-primary)' : 'var(--text-primary)' }}>{label}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auth fields */}
            {authType === 'bearer' && (
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Bearer Token</label>
                <textarea rows={2} value={bearerToken} onChange={e => setBearerToken(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  style={{ ...inp, resize: 'none', fontFamily: 'var(--font-mono)' }} />
                {/* JWT expiry indicator */}
                {jwtExpiry && (
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: jwtExpired ? 'var(--sev-high-text)' : jwtSoonExp ? 'var(--sev-medium-text)' : 'var(--status-success)' }}>
                    {jwtExpired ? <AlertTriangle size={12} /> : jwtSoonExp ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                    {jwtExpired
                      ? `Token expired ${jwtExpiry.toLocaleString()} — paste a fresh one`
                      : jwtSoonExp
                        ? `Token expires ${jwtExpiry.toLocaleString()} — update it soon`
                        : `Token valid until ${jwtExpiry.toLocaleString()}`}
                  </div>
                )}
              </div>
            )}

            {authType === 'cookie_jar' && (
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Session Cookies</label>
                <textarea rows={2} value={cookiesRaw} onChange={e => setCookiesRaw(e.target.value)}
                  placeholder="session_id=abc123; csrf_token=xyz789"
                  style={{ ...inp, resize: 'none', fontFamily: 'var(--font-mono)' }} />
              </div>
            )}

            {authType === 'custom_headers' && (
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Custom Headers</label>
                <textarea rows={2} value={headersRaw} onChange={e => setHeadersRaw(e.target.value)}
                  placeholder={'X-API-Key: secret_key_123\nX-Org-ID: org_456'}
                  style={{ ...inp, resize: 'none', fontFamily: 'var(--font-mono)' }} />
              </div>
            )}

            {authType === 'basic' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Username</label>
                  <input type="text" value={basicUser} onChange={e => setBasicUser(e.target.value)} style={{ ...inp, fontFamily: 'var(--font-sans)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Password</label>
                  <input type="password" value={basicPass} onChange={e => setBasicPass(e.target.value)} style={{ ...inp, fontFamily: 'var(--font-sans)' }} />
                </div>
              </div>
            )}

            {/* Probe path + auto-discover */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                Verification Endpoint
              </label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="text" value={probePath} onChange={e => { setProbePath(e.target.value); setDiscoverResult(null); }} style={{ ...inp, flex: 1 }}
                  placeholder="/api/v2/auth/me" />
                <button
                  type="button"
                  onClick={handleDiscover}
                  disabled={discovering || (!bearerToken.trim() && !cookiesRaw.trim() && !basicUser.trim())}
                  title="Auto-discover the best probe endpoint for this target"
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 11px', fontSize: 11, fontWeight: 600, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: discovering ? 'wait' : 'pointer', color: 'var(--text-secondary)', whiteSpace: 'nowrap', flexShrink: 0, opacity: (!bearerToken.trim() && !cookiesRaw.trim() && !basicUser.trim()) ? 0.4 : 1 }}
                >
                  {discovering
                    ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" />
                    : <Search size={12} aria-hidden="true" />}
                  {discovering ? 'Scanning…' : 'Auto-discover'}
                </button>
              </div>

              {/* Discovery feedback */}
              {discoverResult && (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--status-success)' }}>
                  <CheckCircle2 size={12} aria-hidden="true" />
                  Found via {discoverResult.method.replace('_', ' ')} — confidence: {discoverResult.confidence}
                </div>
              )}
              {discoverError && (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--sev-medium-text)' }}>
                  <AlertTriangle size={12} aria-hidden="true" />
                  {discoverError}
                </div>
              )}
              {!discoverResult && !discoverError && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>
                  A JSON API endpoint returning 200 when authenticated and 401 when not. Use Auto-discover to find it automatically.
                </span>
              )}
            </div>

            {/* Baseline toggle */}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={isBaseline} onChange={e => setIsBaseline(e.target.checked)} style={{ marginTop: 2, flexShrink: 0 }} />
              <span><strong>Set as reference role</strong> — lowest-privilege account used as baseline for BOLA / IDOR cross-testing</span>
            </label>
          </div>

          {/* Right — guide panel (equal width, no scroll) */}
          <div style={{ flex: 1, minWidth: 0, borderLeft: '1px solid var(--border-default)', background: 'var(--bg-elevated)', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>

            {/* Section header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <Info size={12} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>How to extract</span>
            </div>

            {/* Steps — no scroll, compact */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flexShrink: 0 }}>
              {guide.steps.map((step, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 17, height: 17, borderRadius: '50%', background: 'var(--accent-primary-muted)', color: 'var(--accent-primary)', fontSize: 9, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>
                    {i + 1}
                  </span>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                    {step.text}
                    {step.code && (
                      <code style={{ display: 'block', marginTop: 3, padding: '3px 6px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', wordBreak: 'break-all' }}>
                        {step.code}
                      </code>
                    )}
                  </p>
                </div>
              ))}
            </div>

            {/* Tip */}
            <div style={{ padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--accent-primary)', flexShrink: 0 }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 3 }}>Tip</div>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>{guide.tip}</p>
            </div>

            {/* Alt method */}
            {guide.alt && (
              <div style={{ padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--sev-medium-text)', flexShrink: 0 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--sev-medium-text)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 3 }}>Alternative</div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>{guide.alt}</p>
              </div>
            )}

            {/* Clickable probe paths */}
            <div style={{ padding: '8px 10px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Probe paths — click to use</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {['/api/v2/auth/me', '/api/me', '/api/v1/profile', '/auth/session'].map(p => (
                  <button key={p} type="button" onClick={() => setProbePath(p)}
                    style={{ padding: '2px 8px', fontSize: 10, fontFamily: 'var(--font-mono)', color: probePath === p ? 'var(--accent-primary)' : 'var(--text-muted)', background: probePath === p ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)', border: `1px solid ${probePath === p ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer — fixed height, error shown inline left of buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
          {error ? (
            <div role="alert" style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--sev-high-text)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', padding: '5px 10px' }}>
              <AlertTriangle size={13} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{error}</span>
            </div>
          ) : (
            <div style={{ flex: 1 }} />
          )}
          <button type="button" onClick={onClose}
            style={{ padding: '7px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', flexShrink: 0 }}>
            Cancel
          </button>
          <button type="button" onClick={handleSubmit} disabled={saving || jwtExpired}
            style={{ padding: '7px 20px', fontSize: 12, fontWeight: 700, color: '#fff', background: saving || jwtExpired ? 'var(--bg-elevated)' : 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-sm)', cursor: saving || jwtExpired ? 'not-allowed' : 'pointer', opacity: saving || jwtExpired ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {saving && <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save Credential'}
          </button>
        </div>
      </div>
    </div>
  );

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
