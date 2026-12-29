'use client';
// src/features/targets/components/AddCredentialModal.tsx
// Refined Add Role Credential modal matching docs/ui-reference/add-role-credential.html
// UI ONLY: Preserves exact backend payloads, API endpoints, and handler contracts.

import React, { useState, useEffect, useRef, useMemo, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Key, Cookie, Hash, User, Shield, Lock, Eye, EyeOff,
  ChevronDown, AlertCircle, AlertTriangle, Search, Loader2,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { CredentialGuide, GUIDE_ICONS as G, type GuideContent } from './CredentialGuide';
import './add-role-credential.css';
import {
  BUILTIN_ROLE_PRIVILEGE,
  PRIVILEGE_LEVEL_OPTIONS,
  normalizeRoleName,
  privilegeLevelLabel,
  validateRoleName,
  type PrivilegeLevel,
} from '../lib/role-privilege';
import { otpError, sanitizeOtp, OTP_MAX_LENGTH } from '../lib/static-otp';

// ── Types ─────────────────────────────────────────────────────────────────────

export type AuthType = 'bearer' | 'cookie_jar' | 'custom_headers' | 'basic';

export interface AddCredentialPayload {
  role_name: string;
  auth_type: AuthType;
  payload: Record<string, unknown>;
  probe_path?: string;
  is_baseline_role: boolean;
  /** Only sent for custom roles; built-in roles keep their fixed mapping on the backend. */
  privilege_level?: PrivilegeLevel;
}

export interface Props {
  targetId: string;
  targetHost: string;
  onSave: (data: AddCredentialPayload) => Promise<void>;
  onClose: () => void;
  existingRoles?: readonly string[];
  hasBaselineRole?: boolean;
}

// ── Role Definitions ──────────────────────────────────────────────────────────

interface RoleOption {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
}

const BUILTIN_ROLES: RoleOption[] = [
  { id: 'user',          label: 'user',          description: 'Standard account',     icon: User   },
  { id: 'admin',         label: 'admin',         description: 'Elevated privileges',  icon: Shield },
  { id: 'platformadmin', label: 'platformadmin', description: 'Platform-wide control', icon: Lock   },
  { id: 'auditor',       label: 'auditor',       description: 'Read-only review',     icon: Eye    },
];

// ── Auth Method Definitions ───────────────────────────────────────────────────

interface AuthMethodOption {
  type: AuthType;
  name: string;
  description: string;
  icon: React.ElementType;
}

const AUTH_METHODS: AuthMethodOption[] = [
  { type: 'bearer',         name: 'Bearer',  description: 'JWT or API key',            icon: Key    },
  { type: 'cookie_jar',     name: 'Cookie',  description: 'Session cookies',           icon: Cookie },
  { type: 'custom_headers', name: 'Headers', description: 'Custom headers like X-API-Key', icon: Hash },
  { type: 'basic',          name: 'Basic',   description: 'Username and password',     icon: User   },
];

// ── Extraction Guides ─────────────────────────────────────────────────────────

const GUIDES: Record<AuthType, GuideContent> = {
  bearer: {
    title: 'Where do I find the token?',
    steps: [
      'Open DevTools (F12), go to the Network tab and pick the XHR or Fetch filter.',
      'Log in or refresh, then click any /api/ request.',
      'Under Request Headers, find Authorization: Bearer eyJhbGciOiJIUzI1...',
      'Copy what follows “Bearer ” and paste it above.',
    ],
    flow: [{ label: 'DevTools', icon: G.Terminal }, { label: 'Request', icon: G.MousePointerClick }, { label: 'Header', icon: G.Key }, { label: 'Paste', icon: G.ClipboardPaste }],
    code: 'Bearer eyJhbGciOiJIUzI1...',
    tip: 'Pasting the full “Bearer eyJ…” header works; the prefix is removed for you. Not in the headers? Check Application → Local Storage for access_token, token or jwt.',
  },
  cookie_jar: {
    title: 'Where do I find the cookies?',
    steps: [
      'Open DevTools (F12) and go to the Application tab.',
      'Select Cookies, then your target’s domain.',
      'Copy the session cookies (like session or JSESSIONID) as name=value pairs separated by semicolons.',
    ],
    flow: [{ label: 'Application', icon: G.Database }, { label: 'Cookies', icon: G.Cookie }, { label: 'Copy', icon: G.ClipboardPaste }],
    tip: 'Or copy the whole Cookie request header from the Network tab.',
  },
  custom_headers: {
    title: 'Where do I find the header?',
    steps: [
      'Open the Network tab and click an authenticated request.',
      'Under Request Headers, find the custom header, for example X-API-Key.',
      'Add its name and value above.',
    ],
    flow: [{ label: 'Network', icon: G.Activity }, { label: 'Header', icon: G.Key }, { label: 'Add', icon: G.Plus }],
    tip: 'Empty rows are ignored when you save.',
  },
  basic: {
    title: 'What do I enter?',
    steps: [
      'Enter the username and password for this role.',
      'They are sent as a Base64 Authorization header on every request.',
      'If the site asks for a one-time code at login, add the fixed test OTP. It is stored encrypted and never shown again.',
    ],
    flow: [{ label: 'Username', icon: G.User }, { label: 'Encoded', icon: G.Lock }],
    tip: 'Use a dedicated test account, not a real user’s login. For form-based logins, use Cookie or Bearer instead.',
  },
};

// ── Suggested Verification Paths ──────────────────────────────────────────────

const SUGGESTED_PATHS: { path: string; desc: string }[] = [
  { path: '/api/v2/auth/me', desc: 'Current user, API v2' },
  { path: '/api/me',         desc: 'Current user' },
  { path: '/api/v1/profile', desc: 'User profile, API v1' },
  { path: '/auth/session',   desc: 'Session check' },
];

const PROBE_DEFAULTS: Record<AuthType, string> = {
  bearer:         '/api/v2/auth/me',
  cookie_jar:     '/api/v2/auth/me',
  custom_headers: '/api/v2/auth/me',
  basic:          '/api/v2/auth/me',
};

// ── JWT Helper ────────────────────────────────────────────────────────────────

interface JwtDecoded {
  exp?: number;
  [key: string]: unknown;
}

function decodeJwt(token: string): JwtDecoded | null {
  try {
    const parts = token.trim().replace(/^\s*(authorization:\s*)?bearer\s+/i, '').split('.');
    if (parts.length < 2) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const decoded = atob(padded);
    return JSON.parse(decodeURIComponent(escape(decoded)));
  } catch {
    return null;
  }
}

function formatDuration(seconds: number): string {
  const abs = Math.abs(seconds);
  const d = Math.floor(abs / 86400);
  const h = Math.floor((abs % 86400) / 3600);
  const m = Math.floor((abs % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function AddCredentialModal({
  targetId,
  targetHost,
  onSave,
  onClose,
  existingRoles = [],
  hasBaselineRole = false,
}: Props) {
  // Role selection state
  const [roleIndex, setRoleIndex] = useState(0); // 0..3 builtin, 4 custom
  const [customRole, setCustomRole] = useState('');
  const [customLevel, setCustomLevel] = useState<PrivilegeLevel | null>(null);
  const [customTouched, setCustomTouched] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [roleHi, setRoleHi] = useState(-1);

  // Auth method state
  const [authType, setAuthType] = useState<AuthType>('bearer');

  // Fields
  const [bearerToken, setBearerToken] = useState('');
  const [maskToken, setMaskToken] = useState(true);

  const [cookieJar, setCookieJar] = useState('');

  const [headers, setHeaders] = useState<{ id: string; key: string; value: string }[]>([
    { id: 'h-1', key: 'X-API-Key', value: '' },
  ]);

  const [basicUser, setBasicUser] = useState('');
  const [basicPass, setBasicPass] = useState('');
  const [maskBasicPass, setMaskBasicPass] = useState(true);
  const [basicOtp, setBasicOtp] = useState('');
  const [maskBasicOtp, setMaskBasicOtp] = useState(true);
  const basicOtpError = otpError(basicOtp);
  // Exactly {username, password}; `otp` is added only when filled.
  const basicPayload = { username: basicUser.trim(), password: basicPass, ...(basicOtp ? { otp: basicOtp } : {}) };

  // Guide accordion
  const [guideOpen, setGuideOpen] = useState(false);

  // Verification endpoint
  const [probePath, setProbePath] = useState(PROBE_DEFAULTS.bearer);
  const [probeMenuOpen, setProbeMenuOpen] = useState(false);
  const [probeHi, setProbeHi] = useState(-1);

  // Auto-discover state
  const [discovering, setDiscovering] = useState(false);
  const [discoverResult, setDiscoverResult] = useState<{
    path: string;
    method: string;
    confidence?: string;
    latencyMs?: number;
    statusCode?: number;
  } | null>(null);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  // Reference role
  const [isBaseline, setIsBaseline] = useState(false);

  // Save / Lifecycle states
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Refs for accessibility & focus trap
  const modalRef = useRef<HTMLDivElement>(null);
  const roleSelRef = useRef<HTMLDivElement>(null);
  const roleTrigRef = useRef<HTMLButtonElement>(null);
  const customRoleInputRef = useRef<HTMLInputElement>(null);
  const probeSelRef = useRef<HTMLDivElement>(null);
  const probeInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<Element | null>(null);

  // Store trigger element on mount to restore focus on close
  useEffect(() => {
    if (typeof document !== 'undefined') {
      triggerRef.current = document.activeElement;
    }
    return () => {
      if (triggerRef.current instanceof HTMLElement) {
        triggerRef.current.focus();
      }
    };
  }, []);

  // Close menus on click outside
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (roleSelRef.current && !roleSelRef.current.contains(target)) {
        setRoleMenuOpen(false);
      }
      if (probeSelRef.current && !probeSelRef.current.contains(target)) {
        setProbeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleDocumentClick);
    return () => document.removeEventListener('mousedown', handleDocumentClick);
  }, []);

  const handleSelectAuthType = (type: AuthType) => {
    setAuthType(type);
    setProbePath(PROBE_DEFAULTS[type]);
  };

  // Derived role name
  const effectiveRoleName = useMemo(() => {
    if (roleIndex < BUILTIN_ROLES.length) {
      return BUILTIN_ROLES[roleIndex].id;
    }
    return normalizeRoleName(customRole);
  }, [roleIndex, customRole]);

  const isCustomRole = roleIndex >= BUILTIN_ROLES.length;

  // Custom role name rules (shared with the backend): format, length, reserved names.
  const customRoleError = useMemo(
    () => (isCustomRole ? validateRoleName(customRole) : null),
    [isCustomRole, customRole],
  );

  // Duplicate role check
  const isDuplicateRole = useMemo(() => {
    const targetName = effectiveRoleName.toLowerCase();
    if (!targetName) return false;
    return existingRoles.some((r) => r.toLowerCase() === targetName);
  }, [effectiveRoleName, existingRoles]);

  // Clean bearer token
  const cleanedBearer = useMemo(() => {
    return bearerToken.trim().replace(/^\s*(authorization:\s*)?bearer\s+/i, '');
  }, [bearerToken]);

  // JWT analysis
  const jwtDecoded = useMemo(() => {
    if (authType !== 'bearer' || !cleanedBearer) return null;
    return decodeJwt(cleanedBearer);
  }, [authType, cleanedBearer]);

  const jwtStatus = useMemo(() => {
    if (authType !== 'bearer') return null;
    if (!cleanedBearer) return { state: 'empty', label: 'Paste the token to check its expiry.' };
    if (!jwtDecoded) return { state: 'opaque', label: 'Opaque token', sub: 'Not a JWT, so there’s no expiry to check.' };
    if (typeof jwtDecoded.exp === 'number') {
      const remainingSeconds = jwtDecoded.exp - now / 1000;
      if (remainingSeconds <= 0) {
        return {
          state: 'expired',
          label: 'Expired',
          sub: `${formatDuration(remainingSeconds)} ago. Grab a fresh token.`,
        };
      }
      return {
        state: 'valid',
        label: 'Valid JWT',
        sub: `Expires in ${formatDuration(remainingSeconds)}`,
      };
    }
    return { state: 'no_exp', label: 'JWT', sub: 'No expiry claim.' };
  }, [authType, cleanedBearer, jwtDecoded, now]);

  // Validation
  const isValid = useMemo(() => {
    if (!effectiveRoleName || isDuplicateRole) return false;
    // Custom roles need a valid name and an explicitly selected privilege level.
    if (isCustomRole && (customRoleError !== null || customLevel === null)) return false;
    if (authType === 'bearer') {
      if (!cleanedBearer || cleanedBearer.length < 8) return false;
      if (jwtStatus?.state === 'expired') return false;
      return true;
    }
    if (authType === 'cookie_jar') {
      return cookieJar.trim().includes('=') || cookieJar.trim().startsWith('{');
    }
    if (authType === 'custom_headers') {
      return headers.some((h) => h.key.trim().length > 0 && h.value.trim().length > 0);
    }
    if (authType === 'basic') {
      return basicUser.trim().length > 0 && basicPass.length > 0 && basicOtpError === null;
    }
    return false;
  }, [effectiveRoleName, isDuplicateRole, isCustomRole, customRoleError, customLevel, authType, cleanedBearer, jwtStatus, cookieJar, headers, basicUser, basicPass, basicOtpError]);

  // Close helper
  const handleClose = useCallback(() => {
    if (saving) return;
    onClose();
  }, [saving, onClose]);

  // Keyboard navigation & Esc ordering
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (roleMenuOpen) {
          e.stopPropagation();
          setRoleMenuOpen(false);
          return;
        }
        if (probeMenuOpen) {
          e.stopPropagation();
          setProbeMenuOpen(false);
          return;
        }
        handleClose();
      }

      // Focus trap
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const list = Array.from(focusables).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [roleMenuOpen, probeMenuOpen, handleClose]);

  // Role selector handlers
  const handleSelectRole = (idx: number) => {
    setRoleIndex(idx);
    setRoleMenuOpen(false);
    setRoleHi(-1);
    if (idx === BUILTIN_ROLES.length) {
      setTimeout(() => customRoleInputRef.current?.focus(), 150);
    } else {
      roleTrigRef.current?.focus();
    }
  };

  const handleRoleKeyDown = (e: React.KeyboardEvent) => {
    const totalOptions = BUILTIN_ROLES.length + 1;
    if (!roleMenuOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setRoleMenuOpen(true);
        setRoleHi(roleIndex);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setRoleHi((prev) => (prev + 1) % totalOptions);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setRoleHi((prev) => (prev - 1 + totalOptions) % totalOptions);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (roleHi >= 0 && roleHi < totalOptions) {
        handleSelectRole(roleHi);
      }
    }
  };

  // Probe selector handlers
  const handleSelectProbe = (path: string) => {
    setProbePath(path);
    setProbeMenuOpen(false);
    setProbeHi(-1);
    setDiscoverResult(null);
    probeInputRef.current?.focus();
  };

  const handleProbeKeyDown = (e: React.KeyboardEvent) => {
    const total = SUGGESTED_PATHS.length;
    if (!probeMenuOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setProbeMenuOpen(true);
        setProbeHi(0);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setProbeHi((prev) => (prev + 1) % total);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setProbeHi((prev) => (prev - 1 + total) % total);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (probeHi >= 0 && probeHi < total) {
        handleSelectProbe(SUGGESTED_PATHS[probeHi].path);
      }
    }
  };

  // Custom Headers dynamic rows
  const handleAddHeader = () => {
    setHeaders((prev) => [...prev, { id: `h-${Date.now()}`, key: '', value: '' }]);
  };

  const handleRemoveHeader = (id: string) => {
    setHeaders((prev) => (prev.length > 1 ? prev.filter((h) => h.id !== id) : [{ id: `h-${Date.now()}`, key: '', value: '' }]));
  };

  const handleUpdateHeader = (id: string, field: 'key' | 'value', val: string) => {
    setHeaders((prev) => prev.map((h) => (h.id === id ? { ...h, [field]: val } : h)));
  };

  // Auto-discover execution
  const handleAutoDiscover = async () => {
    if (discovering) return;
    setDiscovering(true);
    setDiscoverError(null);
    setDiscoverResult(null);

    let payload: Record<string, unknown> = {};
    if (authType === 'bearer' && cleanedBearer) {
      payload = { token: cleanedBearer, user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined };
    } else if (authType === 'cookie_jar' && cookieJar.trim()) {
      try {
        payload = cookieJar.trim().startsWith('{')
          ? JSON.parse(cookieJar)
          : {
              cookies: Object.fromEntries(
                cookieJar
                  .split(';')
                  .map((c) => {
                    const [k, ...v] = c.split('=');
                    return [k.trim(), v.join('=').trim()];
                  })
                  .filter(([k, v]) => k && v)
              ),
            };
      } catch {
        payload = {};
      }
    } else if (authType === 'custom_headers') {
      const activeHeaders = Object.fromEntries(
        headers.filter((h) => h.key.trim() && h.value.trim()).map((h) => [h.key.trim(), h.value.trim()])
      );
      payload = { headers: activeHeaders };
    } else if (authType === 'basic' && basicUser.trim()) {
      payload = basicPayload;
    }

    const startTs = Date.now();
    try {
      const res = await ptkClient.post(`/api/v2/targets/${targetId}/credentials/probe-discover`, {
        auth_type: authType,
        payload,
      });
      const data = res.data?.data ?? res.data;
      const latency = Date.now() - startTs;

      if (data?.discovered_path) {
        setProbePath(data.discovered_path);
        setDiscoverResult({
          path: data.discovered_path,
          method: data.method || 'GET',
          confidence: data.confidence,
          latencyMs: latency,
          statusCode: 200,
        });
      } else {
        setDiscoverError(data?.error || 'No valid probe endpoint found. Enter one manually.');
      }
    } catch (err: unknown) {
      setDiscoverError(err instanceof Error ? err.message : 'Discovery probe failed.');
    } finally {
      setDiscovering(false);
    }
  };

  // Submission handler
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValid || saving) return;

    setSaveError(null);

    let payload: Record<string, unknown> = {};

    if (authType === 'bearer') {
      let token = cleanedBearer;
      if (token.startsWith('{')) {
        try {
          const parsed = JSON.parse(token);
          token = (parsed.bearer_token || parsed.token || parsed.access_token || token) as string;
        } catch {
          // ignore
        }
      }
      payload = {
        token,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      };
    } else if (authType === 'cookie_jar') {
      try {
        payload = cookieJar.trim().startsWith('{')
          ? JSON.parse(cookieJar)
          : {
              cookies: Object.fromEntries(
                cookieJar
                  .split(';')
                  .map((c) => {
                    const [k, ...v] = c.split('=');
                    return [k.trim(), v.join('=').trim()];
                  })
                  .filter(([k, v]) => k && v)
              ),
            };
      } catch {
        setSaveError('Invalid cookie format. Use name=value; pairs or JSON.');
        return;
      }
    } else if (authType === 'custom_headers') {
      const validHeaders = headers.filter((h) => h.key.trim() && h.value.trim());
      if (validHeaders.length === 0) {
        setSaveError('At least one header name and value is required.');
        return;
      }
      payload = {
        headers: Object.fromEntries(validHeaders.map((h) => [h.key.trim(), h.value.trim()])),
      };
    } else if (authType === 'basic') {
      payload = basicPayload;
    }

    setSaving(true);
    try {
      await onSave({
        role_name: effectiveRoleName,
        auth_type: authType,
        payload,
        probe_path: probePath.trim() || undefined,
        is_baseline_role: isBaseline,
        ...(isCustomRole && customLevel ? { privilege_level: customLevel } : {}),
      });

      // Show "Saved ✓" feedback before closing
      setSavedSuccess(true);
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err: unknown) {
      setSaving(false);
      setSaveError(err instanceof Error ? err.message : 'Failed to save credential.');
    }
  };

  const activeMethodIndex = AUTH_METHODS.findIndex((m) => m.type === authType);
  const guide = GUIDES[authType];

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div className="arc-root">
      <div
        className="arc-scrim arc-on"
        onClick={(e) => {
          if (e.target === e.currentTarget && !saving) handleClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="arc-ttl"
      >
        <div className="arc-modal" ref={modalRef}>
          {/* ── Header ── */}
          <div className="arc-head">
            <div>
              <h2 id="arc-ttl">Add Role Credential</h2>
              <div className="arc-target">
                Target: <code>{targetHost}</code>
              </div>
            </div>
            <button
              className="arc-x"
              type="button"
              onClick={handleClose}
              disabled={saving}
              aria-label="Close"
              title="Close (Esc)"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* ── Form Body ── */}
          <form className="arc-form" onSubmit={handleSubmit} noValidate>
            {/* 1. Role Section */}
            <section style={{ '--d': 0 } as React.CSSProperties}>
              <div className="arc-lbl">
                <span>Role</span>
                {isDuplicateRole && (
                  <small style={{ color: 'var(--arc-bad)', fontWeight: 600 }}>Role already exists</small>
                )}
              </div>

              <div className={`arc-rsel ${roleMenuOpen ? 'arc-open' : ''}`} ref={roleSelRef}>
                <button
                  type="button"
                  className="arc-rtrig"
                  ref={roleTrigRef}
                  onClick={() => setRoleMenuOpen((o) => !o)}
                  onKeyDown={handleRoleKeyDown}
                  aria-haspopup="listbox"
                  aria-expanded={roleMenuOpen}
                  aria-label="Role"
                >
                  <span className="arc-rico">
                    {roleIndex < BUILTIN_ROLES.length ? (
                      React.createElement(BUILTIN_ROLES[roleIndex].icon, { size: 16 })
                    ) : (
                      <User size={16} />
                    )}
                  </span>
                  <span className="arc-rtx">
                    <b>
                      {roleIndex < BUILTIN_ROLES.length
                        ? BUILTIN_ROLES[roleIndex].label
                        : customRole.trim() || 'Custom role'}
                    </b>
                    <small>
                      {roleIndex < BUILTIN_ROLES.length
                        ? BUILTIN_ROLES[roleIndex].description
                        : 'Name your own'}
                    </small>
                  </span>
                  <ChevronDown className="arc-rchev" aria-hidden="true" />
                </button>

                {/* Dropdown Menu */}
                <ul className="arc-rmenu" role="listbox" aria-label="Role choices">
                  {BUILTIN_ROLES.map((r, i) => {
                    const isSel = roleIndex === i;
                    const isHi = roleHi === i;
                    return (
                      <li
                        key={r.id}
                        role="option"
                        aria-selected={isSel}
                        style={{ '--k': i } as React.CSSProperties}
                        className={`${isSel ? 'arc-sel' : ''} ${isHi ? 'arc-hi' : ''}`}
                        onClick={() => handleSelectRole(i)}
                      >
                        <span className="arc-rico">
                          <r.icon size={15} />
                        </span>
                        <span className="arc-rtx">
                          <b>{r.label}</b>
                          <small>{r.description}</small>
                        </span>
                      </li>
                    );
                  })}

                  {/* Custom Role Option */}
                  <li
                    role="option"
                    aria-selected={roleIndex === BUILTIN_ROLES.length}
                    style={{ '--k': BUILTIN_ROLES.length } as React.CSSProperties}
                    className={`arc-cu ${roleIndex === BUILTIN_ROLES.length ? 'arc-sel' : ''} ${
                      roleHi === BUILTIN_ROLES.length ? 'arc-hi' : ''
                    }`}
                    onClick={() => handleSelectRole(BUILTIN_ROLES.length)}
                  >
                    <span className="arc-rico">
                      <User size={15} />
                    </span>
                    <span className="arc-rtx">
                      <b>Custom role</b>
                      <small>Name your own</small>
                    </span>
                  </li>
                </ul>
              </div>

              {/* Custom Role Input Accordion */}
              <div className={`arc-rcustom ${roleIndex === BUILTIN_ROLES.length ? 'arc-on' : ''}`}>
                <div>
                  <input
                    ref={customRoleInputRef}
                    className="arc-field"
                    type="text"
                    placeholder="Enter custom role name (e.g. billing_admin)"
                    value={customRole}
                    onChange={(e) => { setCustomRole(e.target.value); setCustomTouched(true); }}
                    onBlur={() => setCustomTouched(true)}
                    tabIndex={isCustomRole ? 0 : -1}
                    maxLength={64}
                    spellCheck={false}
                    autoComplete="off"
                    aria-label="Custom role name"
                    aria-invalid={isCustomRole && customTouched && customRoleError !== null}
                    aria-describedby={isCustomRole && customTouched && customRoleError ? 'arc-role-err' : undefined}
                  />
                  {isCustomRole && customTouched && customRoleError && (
                    <small id="arc-role-err" role="alert" className="arc-priv-err">{customRoleError}</small>
                  )}
                  <div className="arc-priv" role="radiogroup" aria-label="Privilege level" aria-required="true">
                    <span className="arc-priv-ttl">Privilege level <em>required</em></span>
                    {PRIVILEGE_LEVEL_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={customLevel === opt.id}
                        className={`arc-priv-opt ${customLevel === opt.id ? 'arc-sel' : ''}`}
                        disabled={!isCustomRole}
                        onClick={() => setCustomLevel(opt.id)}
                      >
                        <b>{opt.label}</b>
                        <span>{opt.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {!isCustomRole && (
                <p className="arc-priv-fixed">
                  Privilege level: <b>{privilegeLevelLabel(BUILTIN_ROLE_PRIVILEGE[effectiveRoleName])}</b> (fixed for built-in roles)
                </p>
              )}
            </section>

            {/* 2. Authentication Tabs */}
            <section style={{ '--d': 1 } as React.CSSProperties}>
              <div className="arc-lbl">
                <span>Authentication</span>
              </div>
              <div
                className="arc-seg"
                style={{ '--i': Math.max(0, activeMethodIndex) } as React.CSSProperties}
                role="tablist"
                aria-label="Authentication method"
              >
                {AUTH_METHODS.map((m) => {
                  const on = authType === m.type;
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.type}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      className={on ? 'arc-on' : ''}
                      onClick={() => handleSelectAuthType(m.type)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{m.name}</span>
                    </button>
                  );
                })}
              </div>
              <div className="arc-mdesc">{AUTH_METHODS[activeMethodIndex]?.description}</div>
            </section>

            {/* 3. Method Form Panels & Extraction Guide */}
            <section style={{ '--d': 2 } as React.CSSProperties}>
              {/* Bearer Panel */}
              <div className={`arc-panel ${authType === 'bearer' ? 'arc-on' : ''}`}>
                <div className="arc-lbl">
                  <span>Bearer token</span>
                </div>
                <div className="arc-wrap">
                  <textarea
                    className={`arc-field ${maskToken ? 'arc-mask' : ''}`}
                    rows={3}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                    value={bearerToken}
                    onChange={(e) => {
                      const v = e.target.value.replace(/^\s*(authorization:\s*)?bearer\s+/i, '');
                      setBearerToken(v);
                    }}
                    spellCheck={false}
                    style={{ paddingRight: 46 }}
                  />
                  <button
                    className="arc-eye"
                    type="button"
                    onClick={() => setMaskToken((m) => !m)}
                    aria-label={maskToken ? 'Show token' : 'Hide token'}
                    title={maskToken ? 'Show token' : 'Hide token'}
                  >
                    {maskToken ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                </div>

                {/* Expiry / status */}
                <div className="arc-status">
                  {jwtStatus?.state === 'valid' && (
                    <span className="arc-pill arc-ok">
                      <span>Valid JWT</span>
                    </span>
                  )}
                  {jwtStatus?.state === 'expired' && (
                    <span className="arc-pill arc-bad">
                      <span>Expired</span>
                    </span>
                  )}
                  {jwtStatus?.state === 'opaque' && (
                    <span className="arc-pill arc-n">
                      <span>Opaque token</span>
                    </span>
                  )}
                  {jwtStatus?.state === 'no_exp' && (
                    <span className="arc-pill arc-n">
                      <span>JWT</span>
                    </span>
                  )}
                  <span>{jwtStatus?.sub || jwtStatus?.label}</span>
                </div>
              </div>

              {/* Cookie Panel */}
              <div className={`arc-panel ${authType === 'cookie_jar' ? 'arc-on' : ''}`}>
                <div className="arc-lbl">
                  <span>Session cookies</span>
                  <small>name=value; name2=value2</small>
                </div>
                <textarea
                  className="arc-field"
                  rows={3}
                  placeholder="sessionid=9f2c1a…; csrftoken=7b3e…"
                  value={cookieJar}
                  onChange={(e) => setCookieJar(e.target.value)}
                  spellCheck={false}
                />
              </div>

              {/* Custom Headers Panel */}
              <div className={`arc-panel ${authType === 'custom_headers' ? 'arc-on' : ''}`}>
                <div className="arc-lbl">
                  <span>Headers</span>
                </div>
                <div className="flex flex-col gap-2">
                  {headers.map((h, i) => (
                    <div key={h.id} className="arc-kv">
                      <input
                        className="arc-field"
                        placeholder="Header name"
                        value={h.key}
                        onChange={(e) => handleUpdateHeader(h.id, 'key', e.target.value)}
                        spellCheck={false}
                        aria-label={`Header name ${i + 1}`}
                      />
                      <input
                        className="arc-field"
                        placeholder="Value"
                        value={h.value}
                        onChange={(e) => handleUpdateHeader(h.id, 'value', e.target.value)}
                        spellCheck={false}
                        aria-label={`Header value ${i + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveHeader(h.id)}
                        aria-label="Remove header"
                        title="Remove header"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <button className="arc-link" type="button" onClick={handleAddHeader}>
                  + Add header
                </button>
              </div>

              {/* Basic Auth Panel */}
              <div className={`arc-panel ${authType === 'basic' ? 'arc-on' : ''}`}>
                <div className="arc-lbl">
                  <span>Credentials</span>
                </div>
                <div className="arc-two">
                  <div>
                    <div className="arc-lbl"><span>Login ID</span></div>
                    <input
                      className="arc-field"
                      type="text"
                      placeholder="Username"
                      value={basicUser}
                      onChange={(e) => setBasicUser(e.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  <div>
                    <div className="arc-lbl"><span>Password</span></div>
                    <div className="arc-wrap">
                    <input
                      className="arc-field"
                      type={maskBasicPass ? 'password' : 'text'}
                      placeholder="Password"
                      value={basicPass}
                      onChange={(e) => setBasicPass(e.target.value)}
                      autoComplete="off"
                      style={{ paddingRight: 40 }}
                    />
                    <button
                      className="arc-eye"
                      type="button"
                      onClick={() => setMaskBasicPass((m) => !m)}
                      aria-label={maskBasicPass ? 'Show password' : 'Hide password'}
                      title={maskBasicPass ? 'Show password' : 'Hide password'}
                    >
                      {maskBasicPass ? <Eye size={17} /> : <EyeOff size={17} />}
                    </button>
                    </div>
                  </div>
                </div>
                <div className="arc-lbl arc-otp-lbl">
                  <span>Static OTP</span>
                  <small>Optional</small>
                </div>
                <div className="arc-wrap">
                  <input
                    className="arc-field"
                    type={maskBasicOtp ? 'password' : 'text'}
                    inputMode="numeric"
                    placeholder="123456"
                    value={basicOtp}
                    onChange={(e) => setBasicOtp(sanitizeOtp(e.target.value))}
                    maxLength={OTP_MAX_LENGTH}
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Static OTP"
                    aria-invalid={basicOtpError !== null}
                    aria-describedby="arc-otp-help"
                    style={{ paddingRight: 40 }}
                  />
                  <button
                    className="arc-eye"
                    type="button"
                    onClick={() => setMaskBasicOtp((m) => !m)}
                    aria-label={maskBasicOtp ? 'Show OTP' : 'Hide OTP'}
                    title={maskBasicOtp ? 'Show OTP' : 'Hide OTP'}
                  >
                    {maskBasicOtp ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                </div>
                {basicOtpError ? (
                  <small role="alert" className="arc-priv-err">{basicOtpError}</small>
                ) : null}
                <small id="arc-otp-help" className="arc-otp-help">
                  Optional. A fixed OTP the site accepts for testing. Leave empty if the site has no OTP.
                </small>
              </div>

              {/* Collapsible "Where do I find this?" Guide */}
              <div className={`arc-acc ${guideOpen ? 'arc-open' : ''}`}>
                <button
                  type="button"
                  className="arc-acc-trigger"
                  onClick={() => setGuideOpen((o) => !o)}
                  aria-expanded={guideOpen}
                >
                  <span>{guideOpen ? 'Hide steps' : guide.title}</span>
                  <ChevronDown aria-hidden="true" />
                </button>

                <div className="arc-acc-b">
                  <div>
                    <CredentialGuide key={authType} guide={guide} open={guideOpen} onHide={() => setGuideOpen(false)} />
                  </div>
                </div>
              </div>
            </section>

            {/* 4. Verification Endpoint Section */}
            <section style={{ '--d': 3 } as React.CSSProperties}>
              <div className="arc-lbl">
                <span>Verification endpoint</span>
              </div>
              <div className="arc-verify">
                <div
                  className={`arc-rsel arc-epsel ${probeMenuOpen ? 'arc-open' : ''}`}
                  ref={probeSelRef}
                >
                  <span className="arc-mth">GET</span>
                  <input
                    ref={probeInputRef}
                    className="arc-field"
                    type="text"
                    value={probePath}
                    onChange={(e) => {
                      setProbePath(e.target.value);
                      setDiscoverResult(null);
                      setDiscoverError(null);
                      setProbeMenuOpen(true);
                    }}
                    onFocus={() => setProbeMenuOpen(true)}
                    onClick={() => setProbeMenuOpen(true)}
                    onKeyDown={handleProbeKeyDown}
                    spellCheck={false}
                    autoComplete="off"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-haspopup="listbox"
                    aria-expanded={probeMenuOpen}
                    aria-controls="arc-probe-menu"
                    aria-label="Verification endpoint"
                  />
                  <button
                    className="arc-eb"
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      setProbeMenuOpen((o) => !o);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    aria-label="Show suggested paths"
                    title={probeMenuOpen ? 'Hide suggested paths' : 'Show suggested paths'}
                  >
                    <ChevronDown aria-hidden="true" />
                  </button>

                  {/* Suggested Paths Menu */}
                  <ul
                    id="arc-probe-menu"
                    className="arc-rmenu"
                    role="listbox"
                    aria-label="Suggested verification paths"
                  >
                    {SUGGESTED_PATHS.map((p, i) => {
                      const isSel = probePath === p.path;
                      const isHi = probeHi === i;
                      return (
                        <li
                          key={p.path}
                          role="option"
                          aria-selected={isSel}
                          style={{ '--k': i } as React.CSSProperties}
                          className={`${isSel ? 'arc-sel' : ''} ${isHi ? 'arc-hi' : ''}`}
                          onMouseDown={(e) => {
                            e.preventDefault(); // Prevent input blur before click
                            handleSelectProbe(p.path);
                          }}
                          onClick={() => handleSelectProbe(p.path)}
                        >
                          <span className="arc-mth">GET</span>
                          <span className="arc-rtx">
                            <b>{p.path}</b>
                            <small>{p.desc}</small>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <button
                  className={`arc-disc ${discovering ? 'arc-busy' : ''}`}
                  type="button"
                  onClick={handleAutoDiscover}
                  disabled={discovering || !effectiveRoleName}
                  title="Auto-discover endpoint for this target"
                >
                  {discovering ? <Loader2 size={16} /> : <Search size={16} />}
                  <span>{discovering ? 'Scanning…' : 'Auto-discover'}</span>
                </button>
              </div>

              {/* Status Line */}
              <div className="arc-hint">
                {discovering && (
                  <>
                    <span className="arc-sp" />
                    <span>Checking common probe endpoints…</span>
                  </>
                )}
                {!discovering && discoverResult && (
                  <>
                    <span className="arc-pill arc-ok">
                      <span>Verified</span>
                    </span>
                    <span>
                      GET <code>{discoverResult.path}</code> returned {discoverResult.statusCode || 200}
                      {discoverResult.latencyMs ? ` in ${discoverResult.latencyMs} ms` : ''}
                      {discoverResult.confidence ? ` (${discoverResult.confidence} confidence)` : ''}
                    </span>
                  </>
                )}
                {!discovering && discoverError && (
                  <>
                    <span className="arc-pill arc-bad">
                      <span>Check failed</span>
                    </span>
                    <span>{discoverError}</span>
                  </>
                )}
                {!discovering && !discoverResult && !discoverError && (
                  <span>Should return 200 when signed in and 401 when not.</span>
                )}
              </div>
            </section>

            {/* 5. Reference Role Switch */}
            <section style={{ '--d': 4 } as React.CSSProperties}>
              <label className="arc-sw">
                <div>
                  <b>Set as reference role</b>
                  <span>Lowest-privilege account, used as the baseline for BOLA / IDOR cross-testing.</span>
                </div>
                <input
                  type="checkbox"
                  checked={isBaseline}
                  onChange={(e) => setIsBaseline(e.target.checked)}
                />
                <span className="arc-track" />
              </label>

              {/* Baseline overwrite warning if another role is already baseline */}
              {isBaseline && hasBaselineRole && (
                <div className="arc-warn-banner mt-2">
                  <AlertTriangle aria-hidden="true" />
                  <span>
                    Another role is already configured as the baseline. Enabling this will set this role as the new reference role.
                  </span>
                </div>
              )}
            </section>

            {/* Inline Save Error Banner */}
            {saveError && (
              <div className="arc-error-banner" role="alert">
                <AlertCircle aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}
          </form>

          {/* ── Footer ── */}
          <div className="arc-foot">
            <p>
              <Lock aria-hidden="true" />
              Credentials stay scoped to this target.
            </p>
            <div className="arc-btns">
              <button
                className="arc-btn"
                type="button"
                onClick={handleClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className={`arc-btn arc-btn-pri ${saving ? 'arc-busy' : ''} ${savedSuccess ? 'arc-done' : ''}`}
                type="button"
                onClick={() => handleSubmit()}
                disabled={!isValid || saving || savedSuccess}
              >
                {savedSuccess ? 'Saved ✓' : saving ? 'Saving…' : 'Save Credential'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
