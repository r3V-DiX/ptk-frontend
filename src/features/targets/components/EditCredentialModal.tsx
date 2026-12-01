'use client';
// src/features/targets/components/EditCredentialModal.tsx
// Edit an existing credential — pre-populated form, secret field optional
// (leave blank to keep current secrets, paste new to rotate).

import React, { useState, useEffect } from 'react';
import {
  X, Key, Cookie, Hash, User, Loader2,
  AlertTriangle, CheckCircle2, Info, Search, Eye,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import './edit-credential-modal.css';
import { ptkClient } from '@/lib/api/client';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { TargetCredential } from './TargetCredentialsTab';
import {
  BUILTIN_ROLE_PRIVILEGE,
  PRIVILEGE_LEVEL_OPTIONS,
  isBuiltinRole,
  isPrivilegeLevel,
  normalizeRoleName,
  privilegeLevelLabel,
  validateRoleName,
  type PrivilegeLevel,
} from '../lib/role-privilege';

// ── Types ─────────────────────────────────────────────────────────────────────

type AuthType = 'bearer' | 'cookie_jar' | 'custom_headers' | 'basic';

const AUTH_ICONS: Record<AuthType, React.ElementType> = {
  bearer: Key, cookie_jar: Cookie, custom_headers: Hash, basic: User,
};

const PROBE_DEFAULTS: Record<AuthType, string> = {
  bearer: '/api/v2/auth/me', cookie_jar: '/api/v2/auth/me',
  custom_headers: '/api/health', basic: '/',
};

interface Props {
  targetId: string;
  targetHost: string;
  credential: TargetCredential;
  onSaved: () => void;
  onClose: () => void;
}

// ── JWT expiry helper ─────────────────────────────────────────────────────────

function decodeJwtExpiry(token: string): Date | null {
  try {
    const parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload.exp || typeof payload.exp !== 'number') return null;
    return new Date(payload.exp * 1000);
  } catch { return null; }
}

// ── Component ─────────────────────────────────────────────────────────────────

export function EditCredentialModal({ targetId, targetHost, credential, onSaved, onClose }: Props) {
  const authType = (credential.auth_type as AuthType) || 'bearer';
  const existingProbe = (credential.credentials as Record<string, string>)?.probe_path || PROBE_DEFAULTS[authType];

  const [roleName,    setRoleName]    = useState(credential.role_name);
  const [newSecret,   setNewSecret]   = useState('');
  const [probePath,   setProbePath]   = useState(existingProbe);
  const [isBaseline,  setIsBaseline]  = useState(credential.is_baseline_role);
  // Built-in credentials have no editable level; null forces an explicit choice if the role is
  // renamed to a custom name. Legacy credentials show their stored value but only send a level
  // once the user changes it (so merely opening and saving never converts a legacy credential).
  const isLegacy = credential.privilege_source === 'legacy' || !credential.privilege_source;
  const [level, setLevel] = useState<PrivilegeLevel | null>(
    credential.privilege_source === 'builtin' || !isPrivilegeLevel(credential.privilege_level)
      ? null
      : credential.privilege_level,
  );
  const [levelTouched, setLevelTouched] = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [error,       setError]       = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [discoverOk,  setDiscoverOk]  = useState(false);
  const [discoverErr, setDiscoverErr] = useState<string | null>(null);
  const [mounted,     setMounted]     = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  // JWT expiry for new token (if pasted)
  const jwtExpiry  = authType === 'bearer' && newSecret ? decodeJwtExpiry(newSecret) : null;
  const jwtExpired = jwtExpiry !== null && jwtExpiry < new Date();

  const normalizedRole = normalizeRoleName(roleName);
  const roleIsBuiltin = isBuiltinRole(roleName);
  const roleChanged = roleName.trim() !== credential.role_name;
  // An unchanged stored name is never re-validated (legacy names predate the naming rules).
  const roleError = roleChanged ? validateRoleName(roleName) : null;
  const levelMissing = !roleIsBuiltin && level === null;
  const invalid = roleError !== null || levelMissing;

  const handleDiscover = async () => {
    setDiscovering(true); setDiscoverOk(false); setDiscoverErr(null);
    let payload: Record<string, unknown> = {};
    if (authType === 'bearer' && newSecret.trim()) {
      payload = { token: newSecret.trim().replace(/^Bearer\s+/i, ''), user_agent: navigator.userAgent };
    } else if (authType === 'cookie_jar' && newSecret.trim()) {
      try {
        payload = newSecret.trim().startsWith('{') ? JSON.parse(newSecret)
          : { cookies: Object.fromEntries(newSecret.split(';').map(c => { const [k,...v] = c.split('='); return [k.trim(), v.join('=').trim()]; }).filter(([k,v]) => k && v)) };
      } catch { payload = {}; }
    } else if (authType === 'basic') {
      payload = {}; // basic handled differently
    }
    try {
      const res = await ptkClient.post(`/api/v2/targets/${targetId}/credentials/probe-discover`,
        { auth_type: authType, payload });
      const data = res.data?.data ?? res.data;
      if (data.discovered_path) { setProbePath(data.discovered_path); setDiscoverOk(true); }
      else setDiscoverErr(data.error || 'No endpoint found. Enter manually.');
    } catch (e) {
      setDiscoverErr(e instanceof Error ? e.message : 'Discovery failed.');
    } finally { setDiscovering(false); }
  };

  const handleSave = async () => {
    setError(''); setSaving(true);
    try {
      if (invalid) { setSaving(false); return; }
      const body: Record<string, unknown> = {
        role_name:        roleChanged ? normalizedRole : credential.role_name,
        probe_path:       probePath.trim() || null,
        is_baseline_role: isBaseline,
      };
      // Built-in roles keep their fixed mapping; legacy credentials only send a level once edited.
      if (!roleIsBuiltin && level !== null && (!isLegacy || levelTouched || roleChanged)) {
        body.privilege_level = level;
      }

      // Only include payload if user pasted a new secret
      if (newSecret.trim()) {
        if (jwtExpired) { setError('New token is already expired — paste a fresh one.'); setSaving(false); return; }
        let payload: Record<string, unknown> = {};
        if (authType === 'bearer') {
          const clean = newSecret.trim().replace(/^Bearer\s+/i, '');
          payload = { token: clean, user_agent: navigator.userAgent };
        } else if (authType === 'cookie_jar') {
          payload = newSecret.trim().startsWith('{') ? JSON.parse(newSecret)
            : { cookies: Object.fromEntries(newSecret.split(';').map(c => { const [k,...v] = c.split('='); return [k.trim(), v.join('=').trim()]; }).filter(([k,v]) => k && v)) };
        } else if (authType === 'custom_headers') {
          payload = newSecret.trim().startsWith('{') ? JSON.parse(newSecret)
            : { headers: Object.fromEntries(newSecret.split('\n').map(h => { const [k,...v] = h.split(':'); return [k.trim(), v.join(':').trim()]; }).filter(([k,v]) => k && v)) };
        }
        body.payload = payload;
      }
      // If no new secret → omit payload → backend keeps existing secrets

      await ptkClient.put(`/api/v2/targets/${targetId}/credentials/${credential.id}`, body);
      onSaved();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save.');
      setSaving(false);
    }
  };

  // ── Masked current value display ──────────────────────────────────────────
  const maskedValue = (() => {
    const creds = credential.credentials as Record<string, string>;
    if (authType === 'bearer')         return creds?.token        || null;
    if (authType === 'cookie_jar')     return creds?.cookies      ? JSON.stringify(creds.cookies) : null;
    if (authType === 'custom_headers') return creds?.headers      ? JSON.stringify(creds.headers) : null;
    return null;
  })();

  const Icon = AUTH_ICONS[authType] || Key;
  const inp: React.CSSProperties = {
    width: '100%', padding: '7px 12px', fontSize: 12,
    background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
    outline: 'none', fontFamily: 'var(--font-mono)',
  };

  if (!mounted) return null;

  return createPortal(
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)', animation: 'ptk-fade-in 0.18s ease' }}>

      <div style={{ width: '100%', maxWidth: 820, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', boxShadow: '0 24px 60px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', height: 'min(600px, calc(100vh - 64px))', overflow: 'hidden', animation: 'ptk-dialog-in 0.26s cubic-bezier(0.16,1,0.3,1)' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', background: 'var(--accent-primary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={16} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Edit Credential</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{credential.role_name}</span>
                {' · '}{credential.auth_type.replace('_', ' ')}
                {' · '}<span style={{ fontFamily: 'var(--font-mono)' }}>{targetHost}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="ecm-body" style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>

          {/* Left — form */}
          <div className="ecm-form" style={{ flex: 1, minWidth: 0, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>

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
              <input type="text" value={roleName} onChange={e => setRoleName(e.target.value)} maxLength={64}
                aria-invalid={roleError !== null} style={inp} />
              {roleError && (
                <div role="alert" style={{ marginTop: 5, fontSize: 11, color: 'var(--sev-high-text)' }}>{roleError}</div>
              )}
            </div>

            {/* Privilege level */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                Privilege Level{!roleIsBuiltin && <span style={{ fontWeight: 400, textTransform: 'none', marginLeft: 6 }}>(required)</span>}
              </label>
              {roleIsBuiltin ? (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  <b>{privilegeLevelLabel(BUILTIN_ROLE_PRIVILEGE[normalizedRole])}</b> — fixed for built-in roles
                </div>
              ) : (
                <>
                  <div role="radiogroup" aria-label="Privilege level" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {PRIVILEGE_LEVEL_OPTIONS.map(opt => (
                      <button key={opt.id} type="button" role="radio" aria-checked={level === opt.id}
                        onClick={() => { setLevel(opt.id); setLevelTouched(true); }}
                        title={opt.description}
                        style={{ padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: 12, cursor: 'pointer', border: `1px solid ${level === opt.id ? 'var(--accent-primary)' : 'var(--border-default)'}`, background: level === opt.id ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)', color: level === opt.id ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: level === opt.id ? 600 : 500 }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ marginTop: 5, fontSize: 11, color: 'var(--text-muted)' }}>
                    {level ? PRIVILEGE_LEVEL_OPTIONS.find(o => o.id === level)?.description : 'Select the access this account is expected to have.'}
                    {isLegacy && !levelTouched && ' Legacy role: the engine still infers privilege from the role name until you set a level.'}
                  </div>
                </>
              )}
            </div>

            {/* Secret rotation */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                {authType === 'bearer' ? 'New Token' : authType === 'cookie_jar' ? 'New Cookies' : authType === 'custom_headers' ? 'New Headers' : 'Credentials'}
                <span style={{ fontWeight: 400, textTransform: 'none', marginLeft: 6, color: 'var(--text-muted)' }}>(leave blank to keep current)</span>
              </label>

              {/* Current masked value */}
              {maskedValue && !newSecret && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, padding: '6px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
                  <Eye size={11} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {maskedValue}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--accent-primary)', flexShrink: 0 }}>Saved</span>
                </div>
              )}

              <textarea rows={2} value={newSecret} onChange={e => setNewSecret(e.target.value)}
                placeholder={authType === 'bearer' ? 'Paste new token to rotate...' : authType === 'cookie_jar' ? 'Paste new cookies: key=val; key2=val2' : 'Paste new headers: Header: value'}
                style={{ ...inp, resize: 'none' }} />

              {/* JWT expiry on new token */}
              {jwtExpiry && (
                <div style={{ marginTop: 5, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: jwtExpired ? 'var(--sev-high-text)' : 'var(--status-success)' }}>
                  {jwtExpired ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                  {jwtExpired ? `Token expired ${jwtExpiry.toLocaleString()} — paste a fresh one` : `Token valid until ${jwtExpiry.toLocaleString()}`}
                </div>
              )}
            </div>

            {/* Probe path */}
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Verification Endpoint</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input type="text" value={probePath} onChange={e => { setProbePath(e.target.value); setDiscoverOk(false); }} style={{ ...inp, flex: 1 }} />
                <button type="button" onClick={handleDiscover} disabled={discovering || !newSecret.trim()}
                  title={!newSecret.trim() ? 'Paste a new secret first, then auto-discover' : 'Auto-discover probe endpoint'}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 11px', fontSize: 11, fontWeight: 600, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: discovering ? 'wait' : 'pointer', color: 'var(--text-secondary)', flexShrink: 0, opacity: !newSecret.trim() ? 0.4 : 1 }}>
                  {discovering ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={12} />}
                  {discovering ? 'Scanning…' : 'Auto-discover'}
                </button>
              </div>
              {discoverOk && (
                <div style={{ marginTop: 5, fontSize: 11, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <CheckCircle2 size={11} /> Discovered automatically
                </div>
              )}
              {discoverErr && (
                <div style={{ marginTop: 5, fontSize: 11, color: 'var(--sev-medium-text)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={11} /> {discoverErr}
                </div>
              )}
            </div>

            {/* Baseline toggle */}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={isBaseline} onChange={e => setIsBaseline(e.target.checked)} style={{ marginTop: 2, flexShrink: 0 }} />
              <span><strong>Set as reference role</strong> — lowest-privilege account used as baseline for BOLA / IDOR cross-testing</span>
            </label>
          </div>

          {/* Right — context panel */}
          <div className="ecm-side" style={{ flex: 1, minWidth: 0, borderLeft: '1px solid var(--border-default)', background: 'var(--bg-elevated)', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Info size={12} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Editing credential</span>
            </div>

            {/* What changes */}
            <div style={{ padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--accent-primary)' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>What changes</div>
              <ul style={{ margin: 0, padding: '0 0 0 14px', fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                <li>Role name and probe path are always updated.</li>
                <li>Secrets (token/cookies/headers) are only updated if you paste a new value — leave the field blank to keep the existing credential.</li>
                <li>Updating secrets resets the health status to <em>Untested</em>.</li>
              </ul>
            </div>

            {/* Token rotation tip */}
            {authType === 'bearer' && (
              <div style={{ padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--sev-medium-text)' }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sev-medium-text)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Token rotation</div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                  Session tokens expire with your browser session. To get a fresh token: DevTools → Network → any <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', padding: '1px 3px', borderRadius: 2 }}>/api/</code> request → copy the Authorization header value.
                </p>
              </div>
            )}

            {/* Current health */}
            <div style={{ padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Current status</div>
              <div style={{ fontSize: 12, color: credential.validation_status === 'valid' ? 'var(--status-success)' : credential.validation_status === 'failed' ? 'var(--sev-high-text)' : 'var(--text-muted)', fontWeight: 600 }}>
                {credential.validation_status === 'valid' ? '✓ Verified' : credential.validation_status === 'failed' ? '✗ Rejected / Failed' : credential.validation_status === 'untested' ? '— Not tested yet' : credential.validation_status}
              </div>
              {credential.validation_error && (
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0', lineHeight: 1.4 }}>{credential.validation_error}</p>
              )}
              {credential.last_validated_at && (
                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  Last tested: {new Date(credential.last_validated_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
          {error ? (
            <div role="alert" style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--sev-high-text)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', padding: '5px 10px' }}>
              <AlertTriangle size={13} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{error}</span>
            </div>
          ) : (
            <div style={{ flex: 1 }} />
          )}
          <button type="button" onClick={onClose}
            style={{ padding: '7px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', flexShrink: 0 }}>
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={saving || jwtExpired || invalid}
            style={{ padding: '7px 20px', fontSize: 12, fontWeight: 700, color: '#fff', background: saving || jwtExpired || invalid ? 'var(--bg-elevated)' : 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-sm)', cursor: saving || jwtExpired || invalid ? 'not-allowed' : 'pointer', opacity: saving || jwtExpired || invalid ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {saving && <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
