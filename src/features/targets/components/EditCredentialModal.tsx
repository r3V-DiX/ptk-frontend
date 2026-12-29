'use client';
// src/features/targets/components/EditCredentialModal.tsx
// Edit an existing credential — pre-populated form, secret field optional
// (leave blank to keep current secrets, paste new to rotate).

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import {
  X, Key, Cookie, Hash, User, Loader2, Shield, Lock, ChevronDown, Activity, KeyRound, Crosshair, Flag,
  AlertTriangle, AlertCircle, CheckCircle2, Search, Eye, EyeOff,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import './add-role-credential.css';
import './edit-credential-modal.css';
import { ptkClient } from '@/lib/api/client';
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
import { otpError, sanitizeOtp, OTP_MAX_LENGTH } from '../lib/static-otp';

// ── Types ─────────────────────────────────────────────────────────────────────

type AuthType = 'bearer' | 'cookie_jar' | 'custom_headers' | 'basic';

const AUTH_ICONS: Record<AuthType, React.ElementType> = {
  bearer: Key, cookie_jar: Cookie, custom_headers: Hash, basic: User,
};

const PROBE_DEFAULTS: Record<AuthType, string> = {
  bearer: '/api/v2/auth/me', cookie_jar: '/api/v2/auth/me',
  custom_headers: '/api/health', basic: '/',
};

/** What the modal reads from a credential: satisfied by the full API record and by the AI Pentest list item. */
export type EditableCredential = Pick<
  TargetCredential,
  'id' | 'role_name' | 'auth_type' | 'is_baseline_role' | 'privilege_level' | 'privilege_source' | 'has_otp'
> & {
  validation_status: string;
  validation_error?: string | null;
  last_validated_at?: string | null;
  credentials?: Record<string, unknown>;
};

interface Props {
  targetId: string;
  targetHost: string;
  credential: EditableCredential;
  onSaved: () => void;
  onClose: () => void;
}

// ── Static option lists (same as the Add Credential modal) ────────────────────

const BUILTIN_ROLES: { id: string; label: string; description: string; icon: React.ElementType }[] = [
  { id: 'user',          label: 'user',          description: 'Standard account',      icon: User   },
  { id: 'admin',         label: 'admin',         description: 'Elevated privileges',   icon: Shield },
  { id: 'platformadmin', label: 'platformadmin', description: 'Platform-wide control', icon: Lock   },
  { id: 'auditor',       label: 'auditor',       description: 'Read-only review',      icon: Eye    },
];

const AUTH_INFO: Record<AuthType, { name: string; description: string }> = {
  bearer:         { name: 'Bearer',  description: 'JWT or API key' },
  cookie_jar:     { name: 'Cookie',  description: 'Session cookies' },
  custom_headers: { name: 'Headers', description: 'Custom headers like X-API-Key' },
  basic:          { name: 'Basic',   description: 'Username and password' },
};

const SUGGESTED_PATHS: { path: string; desc: string }[] = [
  { path: '/api/v2/auth/me', desc: 'Current user, API v2' },
  { path: '/api/me',         desc: 'Current user' },
  { path: '/api/v1/profile', desc: 'User profile, API v1' },
  { path: '/auth/session',   desc: 'Session check' },
];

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
  const [basicUser,   setBasicUser]   = useState('');
  const [basicPass,   setBasicPass]   = useState('');
  const [basicOtp,    setBasicOtp]    = useState('');
  const [removeOtp,   setRemoveOtp]   = useState(false);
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
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [customMode, setCustomMode] = useState(() => !isBuiltinRole(credential.role_name));
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [roleHi, setRoleHi] = useState(-1);
  const [probeMenuOpen, setProbeMenuOpen] = useState(false);
  const [probeHi, setProbeHi] = useState(-1);
  const [guideOpen, setGuideOpen] = useState(false);
  const [maskPass, setMaskPass] = useState(true);
  const [maskOtp, setMaskOtp] = useState(true);
  const roleSelRef = useRef<HTMLDivElement>(null);
  const roleTrigRef = useRef<HTMLButtonElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);
  const probeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (roleMenuOpen || probeMenuOpen) { setRoleMenuOpen(false); setProbeMenuOpen(false); return; }
      onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose, roleMenuOpen, probeMenuOpen]);

  // Close an open dropdown when clicking outside it.
  useEffect(() => {
    if (!roleMenuOpen && !probeMenuOpen) return;
    const h = (e: MouseEvent) => {
      const t = e.target as Node;
      if (roleMenuOpen && roleSelRef.current && !roleSelRef.current.contains(t)) setRoleMenuOpen(false);
      if (probeMenuOpen && !(t as Element).closest?.('.arc-epsel')) setProbeMenuOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [roleMenuOpen, probeMenuOpen]);

  // JWT expiry for new token (if pasted)
  const jwtExpiry  = authType === 'bearer' && newSecret ? decodeJwtExpiry(newSecret) : null;
  const jwtExpired = jwtExpiry !== null && jwtExpiry < new Date();

  const normalizedRole = normalizeRoleName(roleName);
  const roleIsBuiltin = isBuiltinRole(roleName);
  const roleChanged = roleName.trim() !== credential.role_name;
  // An unchanged stored name is never re-validated (legacy names predate the naming rules).
  const roleError = roleChanged ? validateRoleName(roleName) : null;
  const levelMissing = !roleIsBuiltin && level === null;
  const basicOtpError = otpError(basicOtp);
  const invalid = roleError !== null || levelMissing || basicOtpError !== null;

  // Only fields the user changed. Blank keeps the stored value; `otp: ""` is sent only by "Remove OTP".
  const basicChanges: Record<string, string> = {
    ...(basicUser.trim() ? { username: basicUser.trim() } : {}),
    ...(basicPass ? { password: basicPass } : {}),
    ...(removeOtp ? { otp: '' } : basicOtp ? { otp: basicOtp } : {}),
  };
  const hasNewSecret = authType === 'basic' ? Boolean(basicUser.trim() && basicPass) : Boolean(newSecret.trim());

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
    } else if (authType === 'basic' && hasNewSecret) {
      payload = { username: basicUser.trim(), password: basicPass, ...(basicOtp ? { otp: basicOtp } : {}) };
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

      // Only include payload if the user entered a new secret
      if (authType === 'basic') {
        if (Object.keys(basicChanges).length > 0) body.payload = basicChanges;
      } else if (newSecret.trim()) {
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

  const AuthIcon = AUTH_ICONS[authType] || Key;
  const authInfo = AUTH_INFO[authType] ?? AUTH_INFO.bearer;
  const roleIndex = customMode ? BUILTIN_ROLES.length : Math.max(0, BUILTIN_ROLES.findIndex(r => r.id === normalizedRole));
  const totalRoleOptions = BUILTIN_ROLES.length + 1;
  const status = credential.validation_status;

  const selectRole = (idx: number) => {
    setRoleMenuOpen(false); setRoleHi(-1);
    if (idx === BUILTIN_ROLES.length) {
      setCustomMode(true);
      if (isBuiltinRole(roleName)) setRoleName('');
      setTimeout(() => customInputRef.current?.focus(), 150);
    } else {
      setCustomMode(false);
      setRoleName(BUILTIN_ROLES[idx].id);
      roleTrigRef.current?.focus();
    }
  };
  const onRoleKey = (e: React.KeyboardEvent) => {
    if (!roleMenuOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRoleMenuOpen(true); setRoleHi(roleIndex); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setRoleHi(p => (p + 1) % totalRoleOptions); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setRoleHi(p => (p - 1 + totalRoleOptions) % totalRoleOptions); }
    else if (e.key === 'Enter' && roleHi >= 0) { e.preventDefault(); selectRole(roleHi); }
  };
  const selectProbe = (path: string) => {
    setProbePath(path); setProbeMenuOpen(false); setProbeHi(-1); setDiscoverOk(false); setDiscoverErr(null);
    probeInputRef.current?.focus();
  };
  const onProbeKey = (e: React.KeyboardEvent) => {
    const n = SUGGESTED_PATHS.length;
    if (!probeMenuOpen) { if (e.key === 'ArrowDown') { e.preventDefault(); setProbeMenuOpen(true); setProbeHi(0); } return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setProbeHi(p => (p + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setProbeHi(p => (p - 1 + n) % n); }
    else if (e.key === 'Enter' && probeHi >= 0) { e.preventDefault(); selectProbe(SUGGESTED_PATHS[probeHi].path); }
  };

  const secretDisabled = saving || jwtExpired || invalid;

  if (!mounted) return null;

  return createPortal(
    <div className="arc-root">
      <div
        className="arc-scrim arc-on"
        onClick={e => { if (e.target === e.currentTarget && !saving) onClose(); }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ecm-ttl"
      >
        <div className="arc-modal">
          {/* Header */}
          <div className="arc-head">
            <div>
              <h2 id="ecm-ttl">Edit Credential</h2>
              <div className="arc-target">
                <code>{credential.role_name}</code> · {credential.auth_type.replace('_', ' ')} · <code>{targetHost}</code>
              </div>
            </div>
            <button className="arc-x" type="button" onClick={onClose} disabled={saving} aria-label="Close" title="Close (Esc)">
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <form className="arc-form" onSubmit={e => { e.preventDefault(); void handleSave(); }} noValidate>
            {/* Current status */}
            <section style={{ '--d': 0 } as React.CSSProperties}>
              <div className="ecm-status" data-s={status}>
                <span className="ecm-sec-ic" aria-hidden="true"><Activity /></span>
                <div className="ecm-status-b">
                  <b>{status === 'valid' ? 'Verified' : status === 'failed' ? 'Rejected' : status === 'untested' ? 'Not tested yet' : status.charAt(0).toUpperCase() + status.slice(1)}</b>
                  {credential.validation_error && <span>{credential.validation_error}</span>}
                  {credential.last_validated_at && <small>Last tested {new Date(credential.last_validated_at).toLocaleString()}</small>}
                </div>
              </div>
            </section>

            {/* 1. Role */}
            <section className="ecm-sec" style={{ '--d': 1 } as React.CSSProperties}>
              <div className="ecm-sec-h">
                <span className="ecm-sec-ic" aria-hidden="true"><Shield /></span>
                <div><h3 className="ecm-sec-t">Role &amp; access</h3><p className="ecm-sec-s">Who this account acts as during an assessment.</p></div>
              </div>
              <div className="ecm-fl">Role</div>
              <div className={`arc-rsel ${roleMenuOpen ? 'arc-open' : ''}`} ref={roleSelRef}>
                <button
                  type="button" className="arc-rtrig" ref={roleTrigRef}
                  onClick={() => setRoleMenuOpen(o => !o)} onKeyDown={onRoleKey}
                  aria-haspopup="listbox" aria-expanded={roleMenuOpen} aria-label="Role"
                >
                  <span className="arc-rico">
                    {roleIndex < BUILTIN_ROLES.length ? React.createElement(BUILTIN_ROLES[roleIndex].icon, { size: 16 }) : <User size={16} />}
                  </span>
                  <span className="arc-rtx">
                    <b>{roleIndex < BUILTIN_ROLES.length ? BUILTIN_ROLES[roleIndex].label : roleName.trim() || 'Custom role'}</b>
                    <small>{roleIndex < BUILTIN_ROLES.length ? BUILTIN_ROLES[roleIndex].description : 'Name your own'}</small>
                  </span>
                  <ChevronDown className="arc-rchev" aria-hidden="true" />
                </button>
                <ul className="arc-rmenu" role="listbox" aria-label="Role choices">
                  {BUILTIN_ROLES.map((r, i) => (
                    <li
                      key={r.id} role="option" aria-selected={roleIndex === i} style={{ '--k': i } as React.CSSProperties}
                      className={`${roleIndex === i ? 'arc-sel' : ''} ${roleHi === i ? 'arc-hi' : ''}`}
                      onClick={() => selectRole(i)}
                    >
                      <span className="arc-rico"><r.icon size={15} /></span>
                      <span className="arc-rtx"><b>{r.label}</b><small>{r.description}</small></span>
                    </li>
                  ))}
                  <li
                    role="option" aria-selected={roleIndex === BUILTIN_ROLES.length} style={{ '--k': BUILTIN_ROLES.length } as React.CSSProperties}
                    className={`arc-cu ${roleIndex === BUILTIN_ROLES.length ? 'arc-sel' : ''} ${roleHi === BUILTIN_ROLES.length ? 'arc-hi' : ''}`}
                    onClick={() => selectRole(BUILTIN_ROLES.length)}
                  >
                    <span className="arc-rico"><User size={15} /></span>
                    <span className="arc-rtx"><b>Custom role</b><small>Name your own</small></span>
                  </li>
                </ul>
              </div>

              <div className={`arc-rcustom ${customMode ? 'arc-on' : ''}`}>
                <div>
                  <input
                    ref={customInputRef} className="arc-field" type="text" maxLength={64} spellCheck={false} autoComplete="off"
                    placeholder="Enter custom role name (e.g. billing_admin)" value={roleName}
                    onChange={e => setRoleName(e.target.value)} tabIndex={customMode ? 0 : -1}
                    aria-label="Custom role name" aria-invalid={roleError !== null}
                  />
                  {roleError && <small role="alert" className="arc-priv-err">{roleError}</small>}
                  {/* Built-in names have a fixed level (shown below), so explicit choice is for custom names only. */}
                  {!roleIsBuiltin && (
                    <div className="arc-priv" role="radiogroup" aria-label="Privilege level" aria-required="true">
                      <span className="arc-priv-ttl">Privilege level <em>required</em></span>
                      {PRIVILEGE_LEVEL_OPTIONS.map(opt => (
                        <button
                          key={opt.id} type="button" role="radio" aria-checked={level === opt.id}
                          className={`arc-priv-opt ${level === opt.id ? 'arc-sel' : ''}`}
                          onClick={() => { setLevel(opt.id); setLevelTouched(true); }}
                        >
                          <b>{opt.label}</b>
                          <span>{opt.description}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!roleIsBuiltin && isLegacy && !levelTouched && (
                    <small className="arc-otp-help">Legacy role: the engine still infers privilege from the role name until you set a level.</small>
                  )}
                </div>
              </div>
              {roleIsBuiltin && (
                <p className="ecm-fixed">
                  Privilege level: <b>{privilegeLevelLabel(BUILTIN_ROLE_PRIVILEGE[normalizedRole])}</b> (fixed for built-in roles)
                </p>
              )}
            </section>

            {/* 2. Authentication (fixed) + secrets */}
            <section className="ecm-sec" style={{ '--d': 2 } as React.CSSProperties}>
              <div className="ecm-sec-h">
                <span className="ecm-sec-ic" aria-hidden="true"><KeyRound /></span>
                <div><h3 className="ecm-sec-t">Authentication</h3><p className="ecm-sec-s">Rotate secrets here. Blank fields keep the saved value.</p></div><span className="ecm-sec-aside">Method is fixed</span>
              </div>
              <div className="ecm-fl">Method</div>
              <div className="arc-rtrig" style={{ cursor: 'default', pointerEvents: 'none' }}>
                <span className="arc-rico"><AuthIcon size={16} /></span>
                <span className="arc-rtx"><b>{authInfo.name}</b><small>{authInfo.description}</small></span>
              </div>

              <div className="ecm-gap">
                {authType === 'basic' ? (
                  <>
                    <div className="ecm-fl">Credentials <em>Leave blank to keep current</em></div>
                    <div className="arc-two">
                      <div>
                        <div className="ecm-fl">Login ID</div>
                        <input
                          className="arc-field" type="text" placeholder="New username" value={basicUser}
                          onChange={e => setBasicUser(e.target.value)} autoComplete="off" spellCheck={false} aria-label="Username"
                        />
                      </div>
                      <div>
                        <div className="ecm-fl">Password</div>
                        <div className="arc-wrap">
                          <input
                            className="arc-field" type={maskPass ? 'password' : 'text'} placeholder="New password" value={basicPass}
                            onChange={e => setBasicPass(e.target.value)} autoComplete="off" spellCheck={false} aria-label="Password"
                            style={{ paddingRight: 40 }}
                          />
                          <button className="arc-eye" type="button" onClick={() => setMaskPass(m => !m)}
                            aria-label={maskPass ? 'Show password' : 'Hide password'} title={maskPass ? 'Show password' : 'Hide password'}>
                            {maskPass ? <Eye size={17} /> : <EyeOff size={17} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="ecm-fl ecm-gap">
                      <span>Static OTP</span>
                      <em>Optional</em>
                      {credential.has_otp && !removeOtp && (
                        <span className="ecm-fl-r">
                          <small data-testid="otp-set" style={{ color: 'var(--arc-brand)', fontWeight: 600 }}>OTP is set</small>
                          <button type="button" className="arc-link" style={{ color: 'var(--arc-bad)' }} onClick={() => { setRemoveOtp(true); setBasicOtp(''); }}>Remove OTP</button>
                        </span>
                      )}
                      {removeOtp && (
                        <span className="ecm-fl-r">
                          <small data-testid="otp-removing" style={{ fontWeight: 600 }}>OTP will be removed on save</small>
                          <button type="button" className="arc-link" onClick={() => setRemoveOtp(false)}>Undo</button>
                        </span>
                      )}
                    </div>
                    <div className="arc-wrap">
                      <input
                        className="arc-field" type={maskOtp ? 'password' : 'text'} inputMode="numeric" autoComplete="off" spellCheck={false}
                        placeholder={credential.has_otp ? 'New OTP (leave blank to keep)' : '123456'} value={basicOtp}
                        onChange={e => setBasicOtp(sanitizeOtp(e.target.value))} maxLength={OTP_MAX_LENGTH} disabled={removeOtp}
                        aria-label="Static OTP" aria-invalid={basicOtpError !== null} aria-describedby="ecm-otp-help"
                        style={{ paddingRight: 40 }}
                      />
                      <button className="arc-eye" type="button" onClick={() => setMaskOtp(m => !m)} disabled={removeOtp}
                        aria-label={maskOtp ? 'Show OTP' : 'Hide OTP'} title={maskOtp ? 'Show OTP' : 'Hide OTP'}>
                        {maskOtp ? <Eye size={17} /> : <EyeOff size={17} />}
                      </button>
                    </div>
                    {basicOtpError && <small role="alert" className="arc-priv-err">{basicOtpError}</small>}
                    <small id="ecm-otp-help" className="arc-otp-help">A fixed OTP the site accepts for testing. The saved value is never shown.</small>
                  </>
                ) : (
                  <>
                    <div className="ecm-fl">
                      <span>{authType === 'bearer' ? 'New token' : authType === 'cookie_jar' ? 'New cookies' : 'New headers'}</span>
                      <em>Leave blank to keep current</em>
                    </div>
                    {maskedValue && !newSecret && (
                      <div className="arc-field" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--arc-ink-3)' }}>
                        <Lock size={13} aria-hidden="true" style={{ flexShrink: 0 }} />
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{maskedValue}</span>
                        <span style={{ fontSize: 11, color: 'var(--arc-brand)', fontWeight: 600 }}>Saved</span>
                      </div>
                    )}
                    <textarea
                      className="arc-field" rows={3} value={newSecret} onChange={e => setNewSecret(e.target.value)} spellCheck={false}
                      placeholder={authType === 'bearer' ? 'Paste new token to rotate...' : authType === 'cookie_jar' ? 'Paste new cookies: key=val; key2=val2' : 'Paste new headers: Header: value'}
                    />
                    {jwtExpiry && (
                      <div className="arc-hint" style={{ color: jwtExpired ? 'var(--arc-bad)' : 'var(--arc-ok)' }}>
                        {jwtExpired ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                        <span>{jwtExpired ? `Token expired ${jwtExpiry.toLocaleString()} — paste a fresh one` : `Token valid until ${jwtExpiry.toLocaleString()}`}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* 3. Verification endpoint */}
            <section className="ecm-sec" style={{ '--d': 3 } as React.CSSProperties}>
              <div className="ecm-sec-h">
                <span className="ecm-sec-ic" aria-hidden="true"><Crosshair /></span>
                <div><h3 className="ecm-sec-t">Verification endpoint</h3><p className="ecm-sec-s">A page that returns 200 when signed in and 401 when not.</p></div>
              </div>
              <div className="ecm-fl">Endpoint path</div>
              <div className="arc-verify">
                <div className={`arc-rsel arc-epsel ${probeMenuOpen ? 'arc-open' : ''}`}>
                  <span className="arc-mth">GET</span>
                  <input
                    ref={probeInputRef} className="arc-field" type="text" value={probePath} spellCheck={false} autoComplete="off"
                    onChange={e => { setProbePath(e.target.value); setDiscoverOk(false); setDiscoverErr(null); setProbeMenuOpen(true); }}
                    onFocus={() => setProbeMenuOpen(true)} onClick={() => setProbeMenuOpen(true)} onKeyDown={onProbeKey}
                    role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={probeMenuOpen}
                    aria-controls="ecm-probe-menu" aria-label="Verification endpoint"
                  />
                  <button
                    className="arc-eb" type="button" tabIndex={-1} onMouseDown={e => e.preventDefault()}
                    onClick={e => { e.stopPropagation(); setProbeMenuOpen(o => !o); }}
                    aria-label="Show suggested paths" title={probeMenuOpen ? 'Hide suggested paths' : 'Show suggested paths'}
                  >
                    <ChevronDown aria-hidden="true" />
                  </button>
                  <ul id="ecm-probe-menu" className="arc-rmenu" role="listbox" aria-label="Suggested verification paths">
                    {SUGGESTED_PATHS.map((p, i) => (
                      <li
                        key={p.path} role="option" aria-selected={probePath === p.path} style={{ '--k': i } as React.CSSProperties}
                        className={`${probePath === p.path ? 'arc-sel' : ''} ${probeHi === i ? 'arc-hi' : ''}`}
                        onMouseDown={e => { e.preventDefault(); selectProbe(p.path); }}
                      >
                        <span className="arc-mth">GET</span>
                        <span className="arc-rtx"><b>{p.path}</b><small>{p.desc}</small></span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  className={`arc-disc ${discovering ? 'arc-busy' : ''}`} type="button" onClick={handleDiscover}
                  disabled={discovering || !hasNewSecret}
                  title={!hasNewSecret ? 'Enter a new secret first, then auto-discover' : 'Auto-discover probe endpoint'}
                >
                  {discovering ? <Loader2 size={16} /> : <Search size={16} />}
                  <span>{discovering ? 'Scanning…' : 'Auto-discover'}</span>
                </button>
              </div>
              <div className="arc-hint">
                {discovering && <><span className="arc-sp" /><span>Checking common probe endpoints…</span></>}
                {!discovering && discoverOk && <><span className="arc-pill arc-ok"><span>Found</span></span><span>Discovered automatically</span></>}
                {!discovering && discoverErr && <><span className="arc-pill arc-bad"><span>Check failed</span></span><span>{discoverErr}</span></>}
                {!discovering && !discoverOk && !discoverErr && <span>Should return 200 when signed in and 401 when not.</span>}
              </div>
            </section>

            {/* 4. Reference role */}
            <section className="ecm-sec" style={{ '--d': 4 } as React.CSSProperties}>
              <div className="ecm-sec-h">
                <span className="ecm-sec-ic" aria-hidden="true"><Flag /></span>
                <div><h3 className="ecm-sec-t">Baseline</h3><p className="ecm-sec-s">Use this account as the comparison point for access-control tests.</p></div>
              </div>
              <label className="arc-sw" style={{ borderTop: 0, paddingTop: 0 }}>
                <div>
                  <b>Set as reference role</b>
                  <span>Lowest-privilege account, used as the baseline for BOLA / IDOR cross-testing.</span>
                </div>
                <input type="checkbox" checked={isBaseline} onChange={e => setIsBaseline(e.target.checked)} />
                <span className="arc-track" />
              </label>
            </section>

            {/* 5. What changes */}
            <section style={{ '--d': 5 } as React.CSSProperties}>
              <div className={`arc-acc ${guideOpen ? 'arc-open' : ''}`}>
                <button type="button" className="arc-acc-trigger" onClick={() => setGuideOpen(o => !o)} aria-expanded={guideOpen}>
                  <span>{guideOpen ? 'Hide details' : 'What changes when I save?'}</span>
                  <ChevronDown aria-hidden="true" />
                </button>
                <div className="arc-acc-b">
                  <div>
                    <ul style={{ margin: '4px 0 0', padding: '0 0 0 18px', fontSize: 13, lineHeight: 1.65, color: 'var(--arc-ink-2)', display: 'grid', gap: 4 }}>
                      <li>Role name and probe path are always updated.</li>
                      <li>Secrets (token, cookies, headers, username, password, OTP) are only updated if you enter a new value. Leave a field blank to keep the existing one.</li>
                      <li>Updating secrets resets the health status to <em>Untested</em>.</li>
                      {authType === 'bearer' && <li>Fresh token: DevTools → Network → any <code>/api/</code> request → copy the Authorization header value.</li>}
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {error && (
              <div className="arc-error-banner" role="alert">
                <AlertCircle aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Footer */}
          <div className="arc-foot">
            <p><Lock aria-hidden="true" />Credentials stay scoped to this target.</p>
            <div className="arc-btns">
              <button className="arc-btn" type="button" onClick={onClose} disabled={saving}>Cancel</button>
              <button
                className={`arc-btn arc-btn-pri ${saving ? 'arc-busy' : ''}`} type="button"
                onClick={() => void handleSave()} disabled={secretDisabled}
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
