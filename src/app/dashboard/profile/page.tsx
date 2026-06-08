// src/app/dashboard/profile/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { authService, getFullName } from '@/features/auth/services/auth.service';
import { ptkClient } from '@/lib/api/client';
import { Check, AlertTriangle, Shield, Mail, Download, Trash2, FileEdit, XCircle } from 'lucide-react';

function formatDate(dateStr?: string | null, short = false): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  if (short) return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface ConsentStatus {
  has_consent: boolean;
  consent_version: string | null;
  last_updated: string | null;
  needs_update: boolean;
}

interface PrivacyRequest {
  id: string;
  request_type: 'export' | 'delete' | 'correct' | 'withdraw';
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  notes: string | null;
  created_at: string;
  completed_at: string | null;
  deletion_scheduled_at: string | null;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label style={{ display: 'block', fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>
        {label}
      </label>
      {children}
      {hint && !error && <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginTop: 6, margin: '6px 0 0' }}>{hint}</p>}
      {error && <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--danger)', marginTop: 6, margin: '6px 0 0' }}>✗ {error}</p>}
    </div>
  );
}

function FormInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [focused, setFocused] = React.useState(false);
  return (
    <input
      {...props}
      style={{
        width: '100%', padding: '9px 12px', fontSize: 13,
        backgroundColor: props.disabled ? 'transparent' : 'var(--bg-input)',
        border: `1px solid ${focused ? 'var(--border-focus)' : 'var(--border-default)'}`,
        color: props.disabled ? 'var(--text-muted)' : 'var(--text-primary)',
        borderRadius: 'var(--radius-sm)', outline: 'none',
        cursor: props.disabled ? 'not-allowed' : 'text',
        opacity: props.disabled ? 0.55 : 1,
        transition: 'border-color var(--transition-fast)',
        fontFamily: 'var(--font-sans)',
      }}
      onFocus={e => { setFocused(true); props.onFocus?.(e); }}
      onBlur={e => { setFocused(false); props.onBlur?.(e); }}
    />
  );
}

function Card({ title, subtitle, accent = false, danger = false, children }: {
  title: string; subtitle: string; accent?: boolean; danger?: boolean; children: React.ReactNode;
}) {
  const borderColor = danger ? 'var(--danger-border)' : accent ? 'var(--accent-border)' : 'var(--border-default)';
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: `1px solid ${borderColor}`, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: `1px solid ${borderColor}`, background: 'var(--bg-elevated)' }}>
        <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: danger ? 'var(--danger)' : accent ? 'var(--accent-primary)' : 'var(--text-primary)', margin: 0 }}>{title}</h3>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>{subtitle}</p>
      </div>
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  );
}

function ActionBtn({ loading, disabled, label, loadingLabel, variant = 'accent', onClick, type = 'submit' }: {
  loading: boolean; disabled: boolean; label: string; loadingLabel: string;
  variant?: 'accent' | 'neutral' | 'danger'; onClick?: () => void; type?: 'submit' | 'button';
}) {
  const colors = {
    accent:  { color: 'var(--accent-primary)', bg: 'var(--accent-subtle)',  border: 'var(--accent-border)'  },
    neutral: { color: 'var(--text-primary)',   bg: 'var(--bg-elevated)',    border: 'var(--border-strong)'  },
    danger:  { color: 'var(--danger)',         bg: 'var(--danger-dim)',     border: 'var(--danger-border)'  },
  }[variant];
  return (
    <button type={type} disabled={disabled || loading} onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      padding: '8px 16px', fontSize: 12, fontWeight: 600,
      borderRadius: 'var(--radius-sm)', color: colors.color,
      backgroundColor: colors.bg, border: `1px solid ${colors.border}`,
      cursor: disabled || loading ? 'not-allowed' : 'pointer',
      opacity: disabled || loading ? 0.4 : 1,
      transition: 'opacity var(--transition-fast)', fontFamily: 'var(--font-sans)',
    }}>
      {loading && <span style={{ width: 12, height: 12, borderRadius: '50%', border: `1.5px solid ${colors.color}`, borderTopColor: 'transparent', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />}
      {loading ? loadingLabel : label}
    </button>
  );
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{label}</p>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', margin: 0 }}>{value}</p>
    </div>
  );
}

function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, padding: '10px 16px',
      borderRadius: 'var(--radius-md)', fontSize: 12, fontWeight: 500, zIndex: 50,
      display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-sans)',
      backgroundColor: type === 'success' ? 'var(--accent-subtle)' : 'var(--danger-dim)',
      border: `1px solid ${type === 'success' ? 'var(--accent-border)' : 'var(--danger-border)'}`,
      color: type === 'success' ? 'var(--accent-primary)' : 'var(--danger)',
      boxShadow: 'var(--shadow-lg)',
    }}>
      {type === 'success' ? <Check size={13} /> : <AlertTriangle size={13} />}
      {msg}
    </div>
  );
}

function Avatar({ user }: { user: NonNullable<ReturnType<typeof useAuth>['user']> }) {
  const [imgError, setImgError] = useState(false);
  const fullName = getFullName(user);
  const initials = fullName.charAt(0).toUpperCase() || '?';
  const showImage = !!user.profileImage && !imgError;
  return (
    <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden', backgroundColor: 'var(--accent-subtle)', border: '2px solid var(--accent-border)' }}>
      {showImage
        ? <img src={user.profileImage!} alt={fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={() => setImgError(true)} />
        : <span style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>{initials}</span>
      }
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  pending:    'var(--text-muted)',
  processing: 'var(--accent-primary)',
  completed:  'var(--status-success, #22c55e)',
  rejected:   'var(--danger)',
  granted:    'var(--status-success, #22c55e)',
  withdrawn:  'var(--danger)',
};

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? 'var(--text-muted)';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 600, color, backgroundColor: `${color}15`, border: `1px solid ${color}30`, fontFamily: 'var(--font-sans)', textTransform: 'capitalize' }}>
      <span style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: color }} />
      {status}
    </span>
  );
}

// ── Delete confirmation modal ─────────────────────────────────────────────────

function DeleteConfirmModal({ onConfirm, onCancel, loading }: {
  onConfirm: () => void; onCancel: () => void; loading: boolean;
}) {
  const [typed, setTyped] = useState('');
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-md)', padding: 28, maxWidth: 420, width: '100%', boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <Trash2 size={18} style={{ color: 'var(--danger)', flexShrink: 0 }} />
          <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 700, color: 'var(--danger)', margin: 0 }}>Delete Account</h3>
        </div>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.6 }}>
          This will permanently delete your account and all associated data — scans, findings, targets, and reports.
        </p>
        <div style={{ backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: 20 }}>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)', margin: 0, fontWeight: 600 }}>
            Your account will be scheduled for deletion and fully erased within 30 days.
          </p>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '6px 0 0' }}>
            You can cancel this request from your profile within 30 days. After that, it cannot be undone.
          </p>
        </div>
        <label style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
          Type <strong style={{ color: 'var(--text-primary)' }}>DELETE</strong> to confirm
        </label>
        <input
          value={typed}
          onChange={e => setTyped(e.target.value)}
          placeholder="DELETE"
          style={{ width: '100%', padding: '9px 12px', fontSize: 13, backgroundColor: 'var(--bg-input)', border: `1px solid ${typed === 'DELETE' ? 'var(--danger)' : 'var(--border-default)'}`, color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', outline: 'none', fontFamily: 'var(--font-mono)', boxSizing: 'border-box', marginBottom: 20 }}
        />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} disabled={loading} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={typed !== 'DELETE' || loading} style={{ padding: '8px 20px', fontSize: 12, fontWeight: 700, borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-dim)', color: 'var(--danger)', cursor: typed !== 'DELETE' || loading ? 'not-allowed' : 'pointer', opacity: typed !== 'DELETE' ? 0.4 : 1, fontFamily: 'var(--font-sans)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {loading && <span style={{ width: 12, height: 12, borderRadius: '50%', border: '1.5px solid var(--danger)', borderTopColor: 'transparent', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />}
            {loading ? 'Submitting…' : 'Delete My Account'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { user, refreshUser, logoutFromAllDevices } = useAuth();

  // Profile form
  const [firstName,     setFirstName]     = useState('');
  const [lastName,      setLastName]      = useState('');
  const [phone,         setPhone]         = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Privacy state
  const [consentStatus,  setConsentStatus]  = useState<ConsentStatus | null>(null);
  const [privacyReqs,    setPrivacyReqs]    = useState<PrivacyRequest[]>([]);
  const [privacyLoading, setPrivacyLoading] = useState(true);
  const [submitting,     setSubmitting]     = useState('');
  const [exportLoading,  setExportLoading]  = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [correctionNotes, setCorrectionNotes] = useState('');

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName ?? '');
      setLastName(user.lastName ?? '');
      setPhone(user.phone ?? '');
    }
  }, [user]);

  const loadPrivacy = useCallback(async () => {
    setPrivacyLoading(true);
    try {
      const [statusRes, reqsRes] = await Promise.all([
        ptkClient.get('/api/v1/privacy/consent/status'),
        ptkClient.get('/api/v1/privacy/requests'),
      ]);
      setConsentStatus(statusRes.data);
      setPrivacyReqs(reqsRes.data ?? []);
    } catch { /* silently fail — privacy section just won't load */ }
    finally { setPrivacyLoading(false); }
  }, []);

  useEffect(() => { loadPrivacy(); }, [loadPrivacy]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  if (!user) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '160px 0', gap: 12 }}>
        <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--border-strong)', borderTopColor: 'var(--accent-primary)', animation: 'spin 0.7s linear infinite' }} />
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>Loading profile...</span>
      </div>
    );
  }

  const fullName = getFullName(user);
  const profileUnchanged =
    firstName.trim() === (user.firstName ?? '') &&
    lastName.trim()  === (user.lastName ?? '') &&
    phone.trim()     === (user.phone ?? '');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    setSavingProfile(true);
    try {
      await authService.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}) });
      await refreshUser();
      showToast('Profile updated successfully');
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.error?.message || 'Failed to update profile', 'error');
    } finally { setSavingProfile(false); }
  };

  const handleLogoutAll = async () => {
    if (!confirm('Log out from all devices? You will need to sign in again.')) return;
    setLoggingOutAll(true);
    try {
      await logoutFromAllDevices();
    } catch {
      showToast('Failed to logout from all devices', 'error');
      setLoggingOutAll(false);
    }
  };

  // Privacy actions
  const submitPrivacyRequest = async (type: PrivacyRequest['request_type'], notes?: string) => {
    setSubmitting(type);
    try {
      await ptkClient.post('/api/v1/privacy/request', { request_type: type, notes: notes ?? '' });
      showToast(
        type === 'delete'
          ? 'Account deletion scheduled. Your data will be erased within 30 days.'
          : 'Request submitted. We will process it within 30 days.',
      );
      await loadPrivacy();
    } catch (e: any) {
      showToast(e?.response?.data?.detail ?? e?.error?.detail ?? 'Failed to submit request.', 'error');
    } finally { setSubmitting(''); }
  };

  const handleWithdrawConsent = async () => {
    setSubmitting('withdraw_consent');
    try {
      await ptkClient.post('/api/v1/privacy/consent/withdraw', {});
      showToast('Consent withdrawn successfully.');
      await loadPrivacy();
    } catch (e: any) {
      showToast(e?.response?.data?.detail ?? 'Failed to withdraw consent.', 'error');
    } finally { setSubmitting(''); }
  };

  const handleDownloadData = async () => {
    setExportLoading(true);
    try {
      const res = await ptkClient.get('/api/v1/privacy/export/data');
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = 'my-pentoolkit-data.json'; a.click();
      URL.revokeObjectURL(url);
      showToast('Data export downloaded.');
    } catch (e: any) {
      showToast(e?.response?.data?.detail ?? 'Failed to export data.', 'error');
    } finally { setExportLoading(false); }
  };

  const handleCancelDelete = async () => {
    setSubmitting('cancel_delete');
    try {
      await ptkClient.post('/api/v1/privacy/request/cancel-delete', {});
      showToast('Account deletion request cancelled.');
      await loadPrivacy();
    } catch (e: any) {
      showToast(e?.response?.data?.detail ?? 'Failed to cancel deletion.', 'error');
    } finally { setSubmitting(''); }
  };

  const pendingOf = (type: PrivacyRequest['request_type']) =>
    privacyReqs.some(r => r.request_type === type && ['pending', 'processing'].includes(r.status));

  const deleteReq = privacyReqs.find(r => r.request_type === 'delete' && ['pending', 'processing'].includes(r.status)) ?? null;
  const deletePending = !!deleteReq;

  // Can cancel if: still PENDING (not yet approved) OR PROCESSING and scheduled date is in the future
  const canCancelDelete = !!deleteReq && (
    deleteReq.status === 'pending' ||
    (deleteReq.status === 'processing' && !!deleteReq.deletion_scheduled_at && new Date(deleteReq.deletion_scheduled_at) > new Date())
  );

  const deletionDate = deleteReq?.deletion_scheduled_at
    ? new Date(deleteReq.deletion_scheduled_at)
    : null;

  return (
    <div className="prof-root" style={{ padding: '32px 24px', fontFamily: 'var(--font-sans)' }}>

      {showDeleteModal && (
        <DeleteConfirmModal
          loading={submitting === 'delete'}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={async () => {
            await submitPrivacyRequest('delete');
            setShowDeleteModal(false);
          }}
        />
      )}

      {/* ── HERO BANNER ──────────────────────────────────────────── */}
      <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 24 }}>
        <div style={{ height: 3, background: 'var(--accent-primary)' }} />
        <div className="prof-hero-body" style={{ padding: 24, display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
          <Avatar user={user} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px', fontFamily: 'var(--font-sans)' }}>{fullName}</h1>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)' }}>{user.email}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {user.isEmailVerified && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-sans)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />
                    Verified
                  </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: 11, fontWeight: 500, fontFamily: 'var(--font-sans)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textTransform: 'capitalize' }}>
                  {user.role}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontSize: 11, fontWeight: 500, fontFamily: 'var(--font-sans)', color: user.status === 'ACTIVE' ? 'var(--accent-primary)' : 'var(--danger)', backgroundColor: user.status === 'ACTIVE' ? 'var(--accent-subtle)' : 'var(--danger-dim)', border: `1px solid ${user.status === 'ACTIVE' ? 'var(--accent-border)' : 'var(--danger-border)'}` }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: user.status === 'ACTIVE' ? 'var(--accent-primary)' : 'var(--danger)' }} />
                  {user.status === 'ACTIVE' ? 'Active' : user.status}
                </span>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px 24px', marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-default)' }}>
              <StatChip label="Member Since" value={formatDate(user.createdAt, true)} />
              <StatChip label="Email" value={user.isEmailVerified ? 'Verified' : 'Unverified'} />
              <StatChip label="Verified On" value={user.emailVerifiedAt ? formatDate(user.emailVerifiedAt, true) : '—'} />
            </div>
          </div>
        </div>
      </div>

      {/* ── TWO-COLUMN CONTENT ───────────────────────────────────── */}
      <div className="prof-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* ── LEFT ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Edit Profile */}
          <Card title="Edit Profile" subtitle="Update your display name and phone" accent>
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="prof-name-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label="First Name">
                  <FormInput type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="John" autoComplete="given-name" />
                </Field>
                <Field label="Last Name">
                  <FormInput type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Doe" autoComplete="family-name" />
                </Field>
              </div>
              <Field label="Phone" hint="Optional — used for account notifications">
                <FormInput type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 555 000 0000" autoComplete="tel" />
              </Field>
              <Field label="Email Address" hint="Email address cannot be changed">
                <FormInput type="email" value={user.email} disabled />
              </Field>
              <ActionBtn loading={savingProfile} disabled={!firstName.trim() || !lastName.trim() || profileUnchanged} label="Save Changes" loadingLabel="Saving..." variant="accent" />
            </form>
          </Card>

          {/* Account Details */}
          <Card title="Account Details" subtitle="Read-only account metadata">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 24px' }}>
              <div>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Role</p>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-secondary)', margin: 0, textTransform: 'capitalize' }}>{user.role}</p>
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Account</p>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, fontFamily: 'var(--font-sans)', color: user.status === 'ACTIVE' ? 'var(--accent-primary)' : 'var(--danger)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: user.status === 'ACTIVE' ? 'var(--accent-primary)' : 'var(--danger)' }} />
                  {user.status}
                </span>
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Email Verified</p>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, fontFamily: 'var(--font-sans)', color: user.isEmailVerified ? 'var(--accent-primary)' : 'var(--status-warning)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: user.isEmailVerified ? 'var(--accent-primary)' : 'var(--status-warning)' }} />
                  {user.isEmailVerified ? `Verified${user.emailVerifiedAt ? ` · ${formatDate(user.emailVerifiedAt, true)}` : ''}` : 'Unverified'}
                </span>
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Google Linked</p>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, fontFamily: 'var(--font-sans)', color: user.isGoogleLinked ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: user.isGoogleLinked ? 'var(--accent-primary)' : 'var(--border-strong)' }} />
                  {user.isGoogleLinked ? 'Linked' : 'Not linked'}
                </span>
              </div>
              {user.updatedAt && (
                <div style={{ gridColumn: 'span 2' }}>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Last Updated</p>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>{formatDate(user.updatedAt)}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Authentication */}
          <Card title="Authentication" subtitle="How you sign in to Pentoolkit">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
                    <Mail size={13} style={{ color: 'var(--accent-primary)' }} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)', margin: 0 }}>Email OTP</p>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</p>
                  </div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', fontFamily: 'var(--font-sans)' }}>Active</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 'var(--radius-sm)', backgroundColor: user.isGoogleLinked ? 'var(--accent-subtle)' : 'var(--bg-elevated)', border: `1px solid ${user.isGoogleLinked ? 'var(--accent-border)' : 'var(--border-default)'}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                  </div>
                  <div>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: user.isGoogleLinked ? 'var(--accent-primary)' : 'var(--text-secondary)', margin: 0 }}>Google OAuth</p>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>{user.isGoogleLinked ? 'Account linked' : 'Not connected'}</p>
                  </div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 500, padding: '3px 8px', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)', color: user.isGoogleLinked ? 'var(--accent-primary)' : 'var(--text-muted)', border: `1px solid ${user.isGoogleLinked ? 'var(--accent-border)' : 'var(--border-default)'}` }}>
                  {user.isGoogleLinked ? 'Linked' : 'Not linked'}
                </span>
              </div>
            </div>
          </Card>

        </div>

        {/* ── RIGHT ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── PRIVACY & DATA ─────────────────────────────────────── */}
          <Card title="Privacy & Data" subtitle="Your data rights under DPDP Act 2023" accent>
            {privacyLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' }}>
                <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Loading privacy data…</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                {/* Consent status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: consentStatus?.has_consent ? 'var(--accent-subtle)' : 'var(--danger-dim)', border: `1px solid ${consentStatus?.has_consent ? 'var(--accent-border)' : 'var(--danger-border)'}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shield size={13} style={{ color: consentStatus?.has_consent ? 'var(--accent-primary)' : 'var(--danger)', flexShrink: 0 }} />
                    <div>
                      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, margin: 0, color: consentStatus?.has_consent ? 'var(--accent-primary)' : 'var(--danger)' }}>
                        {consentStatus === null ? 'Checking consent…' : consentStatus.has_consent ? 'Consent active' : 'No active consent'}
                      </p>
                      {consentStatus?.last_updated && (
                        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                          Policy v{consentStatus.consent_version} · {formatDate(consentStatus.last_updated, true)}
                        </p>
                      )}
                    </div>
                  </div>
                  {consentStatus?.needs_update && (
                    <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 4, backgroundColor: 'var(--warn-bg)', color: 'var(--warn)', border: '1px solid var(--warn-border)', fontFamily: 'var(--font-sans)' }}>
                      Re-consent needed
                    </span>
                  )}
                </div>

                {/* Delete pending warning */}
                {deletePending && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)' }}>
                    <AlertTriangle size={14} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 1 }} />
                    <div style={{ flex: 1 }}>
                      {deleteReq?.status === 'pending' ? (
                        <>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--danger)', margin: '0 0 3px' }}>Deletion request pending review</p>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                            Your request is awaiting admin approval. You can withdraw it now.
                          </p>
                        </>
                      ) : deletionDate ? (
                        <>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--danger)', margin: '0 0 3px' }}>Account deletion approved</p>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                            Your account and all data will be permanently erased on{' '}
                            <strong style={{ color: 'var(--danger)' }}>
                              {deletionDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </strong>.
                            {canCancelDelete ? ' You can still cancel before that date.' : ' This can no longer be undone.'}
                          </p>
                        </>
                      ) : (
                        <>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--danger)', margin: '0 0 3px' }}>Account deletion in progress</p>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                            Your account is being processed for deletion.
                          </p>
                        </>
                      )}
                      {canCancelDelete && (
                        <ActionBtn type="button" loading={submitting === 'cancel_delete'} disabled={false} label="Cancel Deletion" loadingLabel="Cancelling…" variant="danger" onClick={handleCancelDelete} />
                      )}
                    </div>
                  </div>
                )}

                {/* Action tiles */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>

                  {/* Download */}
                  <div style={{ padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Download size={13} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Download My Data</p>
                    </div>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>Export all personal data as JSON.</p>
                    <ActionBtn type="button" loading={exportLoading} disabled={false} label="Download" loadingLabel="Preparing…" variant="accent" onClick={handleDownloadData} />
                  </div>

                  {/* Correct */}
                  <div style={{ padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FileEdit size={13} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Correct My Data</p>
                    </div>
                    <textarea
                      value={correctionNotes}
                      onChange={e => setCorrectionNotes(e.target.value)}
                      placeholder="Describe the correction needed…"
                      rows={2}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 11, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)', resize: 'none', boxSizing: 'border-box', outline: 'none', fontFamily: 'var(--font-sans)' }}
                    />
                    <ActionBtn type="button" loading={submitting === 'correct'} disabled={!correctionNotes.trim() || pendingOf('correct')} label={pendingOf('correct') ? 'Pending…' : 'Submit'} loadingLabel="Submitting…" variant="accent" onClick={() => submitPrivacyRequest('correct', correctionNotes)} />
                  </div>

                  {/* Withdraw consent */}
                  <div style={{ padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <XCircle size={13} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Withdraw Consent</p>
                    </div>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>Stop processing of your data. Doesn't delete your account.</p>
                    <ActionBtn type="button" loading={submitting === 'withdraw_consent'} disabled={!consentStatus?.has_consent} label="Withdraw" loadingLabel="Withdrawing…" variant="danger" onClick={handleWithdrawConsent} />
                  </div>

                  {/* Delete account */}
                  <div style={{ padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-dim)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Trash2 size={13} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--danger)', margin: 0 }}>Delete Account</p>
                    </div>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>Permanently erase all data within 30 days.</p>
                    <ActionBtn type="button" loading={false} disabled={deletePending} label={deletePending ? 'Deletion Pending' : 'Delete Account'} loadingLabel="" variant="danger" onClick={() => setShowDeleteModal(true)} />
                  </div>

                </div>

                {/* Request history */}
                {privacyReqs.length > 0 && (
                  <div>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Request History</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                      {privacyReqs.slice(0, 5).map((r, i) => (
                        <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 14px', borderBottom: i < Math.min(privacyReqs.length, 5) - 1 ? '1px solid var(--border-default)' : 'none', backgroundColor: 'var(--bg-elevated)', gap: 12, flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{r.request_type}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginLeft: 8 }}>{formatDate(r.created_at, true)}</span>
                          </div>
                          <StatusBadge status={r.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}
          </Card>

          {/* Session Management */}
          <Card title="Session Management" subtitle="Control your active sessions" danger>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, lineHeight: 1.6, color: 'var(--text-muted)', margin: 0 }}>
                Signing out from all devices will immediately invalidate all active sessions, including this one.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border-default)' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>Logout all devices</p>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>Ends all active sessions</p>
                </div>
                <ActionBtn type="button" loading={loggingOutAll} disabled={false} label="Logout All" loadingLabel="Logging out..." variant="danger" onClick={handleLogoutAll} />
              </div>
            </div>
          </Card>

        </div>
      </div>

      {toast && <Toast msg={toast.msg} type={toast.type} />}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 767px) {
          .prof-root      { padding: 16px !important; }
          .prof-grid      { grid-template-columns: 1fr !important; }
          .prof-hero-body { padding: 16px !important; gap: 14px !important; }
        }
        @media (max-width: 479px) {
          .prof-root      { padding: 12px !important; }
          .prof-name-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
