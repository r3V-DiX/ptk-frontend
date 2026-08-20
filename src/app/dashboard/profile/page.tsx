'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { authService, getFullName } from '@/features/auth/services/auth.service';
import { ptkClient, resetConsentAccepted, CONSENT_REQUIRED_EVENT } from '@/lib/api/client';
import { AlertTriangle, Shield, Mail, Download, Trash2, FileEdit, XCircle, CalendarDays, BadgeCheck, Link2 } from 'lucide-react';
import {
  formatDate, Field, FormInput, Card, ActionBtn,
  Avatar, StatusBadge, DeleteConfirmModal, AuthMethodRow, GoogleIcon, MicrosoftIcon,
} from './_components';
import { useToast } from '@/contexts/toast-context';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';

interface ConsentStatus {
  has_consent: boolean;
  consent_version: string | null;
  current_version: string;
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

export default function ProfilePage() {
  const { user, refreshUser, logoutFromAllDevices } = useAuth();
  const { success, error: toastError } = useToast();

  const [firstName,     setFirstName]     = useState('');
  const [lastName,      setLastName]      = useState('');
  const [phone,         setPhone]         = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [loggingOutAll,   setLoggingOutAll]   = useState(false);
  const [logoutAllOpen,   setLogoutAllOpen]   = useState(false);

  const [consentStatus,  setConsentStatus]  = useState<ConsentStatus | null>(null);
  const [privacyReqs,    setPrivacyReqs]    = useState<PrivacyRequest[]>([]);
  const [privacyLoading, setPrivacyLoading] = useState(true);
  const [submitting,     setSubmitting]     = useState('');
  const [exportLoading,  setExportLoading]  = useState(false);
  const [showDeleteModal,    setShowDeleteModal]    = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivating,       setDeactivating]       = useState(false);
  const [correctionNotes,    setCorrectionNotes]    = useState('');
  const [showCorrectForm,    setShowCorrectForm]    = useState(false);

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
        ptkClient.get('/api/v2/privacy/consent/status'),
        ptkClient.get('/api/v1/privacy/requests'),
      ]);
      setConsentStatus(statusRes.data);
      const rawReqs = reqsRes.data;
      if (Array.isArray(rawReqs)) {
        setPrivacyReqs(rawReqs);
      } else if (rawReqs && typeof rawReqs === 'object' && Array.isArray((rawReqs as { requests?: PrivacyRequest[] }).requests)) {
        setPrivacyReqs((rawReqs as { requests: PrivacyRequest[] }).requests);
      } else {
        setPrivacyReqs([]);
      }
    } catch { /* privacy section gracefully skips */ }
    finally { setPrivacyLoading(false); }
  }, []);

  useEffect(() => { loadPrivacy(); }, [loadPrivacy]);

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
      success('Profile updated successfully');
    } catch (err: any) {
      const ex = err as { error?: { detail?: string; message?: string }; message?: string };
      toastError(ex?.error?.detail ?? ex?.error?.message ?? ex?.message ?? 'Failed to update profile');
    } finally { setSavingProfile(false); }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await logoutFromAllDevices();
    } catch {
      toastError('Failed to logout from all devices');
      setLoggingOutAll(false);
    }
  };

  const submitPrivacyRequest = async (type: PrivacyRequest['request_type'], notes?: string) => {
    setSubmitting(type);
    try {
      await ptkClient.post('/api/v1/privacy/request', { request_type: type, notes: notes ?? '' });
      success(
        type === 'delete'
          ? 'Account deletion request submitted. Your data will be erased within 45 days after admin approval. Check your email for details.'
          : 'Request submitted. We will process it within 30 days.',
      );
      await loadPrivacy();
    } catch (e: any) {
      toastError((e as { error?: { detail?: string }; message?: string })?.error?.detail ?? (e as { message?: string })?.message ?? 'Failed to submit request.');
    } finally { setSubmitting(''); }
  };

  const handleGrantConsent = async () => {
    setSubmitting('grant_consent');
    try {
      await ptkClient.post('/api/v2/privacy/consent/accept', {
        source_page: '/dashboard/profile',
        form_name: 'profile_privacy_card',
      });
      success('Privacy consent granted successfully.');
      await loadPrivacy();
    } catch (e: any) {
      toastError((e as { error?: { detail?: string }; message?: string })?.error?.detail ?? (e as { message?: string })?.message ?? 'Failed to grant consent.');
    } finally { setSubmitting(''); }
  };

  const handleWithdrawConsent = async () => {
    setSubmitting('withdraw_consent');
    try {
      await ptkClient.post('/api/v2/privacy/consent/withdraw', {});
      resetConsentAccepted();
      success('Consent withdrawn successfully.');
      await loadPrivacy();
    } catch (e: any) {
      toastError((e as { error?: { detail?: string }; message?: string })?.error?.detail ?? (e as { message?: string })?.message ?? 'Failed to withdraw consent.');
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
      success('Data export downloaded.');
    } catch (e: any) {
      toastError((e as { error?: { detail?: string }; message?: string })?.error?.detail ?? (e as { message?: string })?.message ?? 'Failed to export data.');
    } finally { setExportLoading(false); }
  };

  const handleDeactivate = async () => {
    setDeactivating(true);
    try {
      await ptkClient.post('/api/v1/privacy/deactivate', {});
      success('Account deactivated. You will be logged out now.');
      await logoutFromAllDevices();
    } catch (e: any) {
      toastError((e as { error?: { detail?: string }; message?: string })?.error?.detail ?? (e as { message?: string })?.message ?? 'Failed to deactivate account.');
      setDeactivating(false);
    }
  };

  const handleCancelDelete = async () => {
    setSubmitting('cancel_delete');
    try {
      await ptkClient.post('/api/v1/privacy/request/cancel-delete', {});
      success('Account deletion request cancelled.');
      await loadPrivacy();
    } catch (e: any) {
      toastError((e as { error?: { detail?: string }; message?: string })?.error?.detail ?? (e as { message?: string })?.message ?? 'Failed to cancel deletion.');
    } finally { setSubmitting(''); }
  };

  const reqList = Array.isArray(privacyReqs) ? privacyReqs : [];
  const pendingOf = (type: PrivacyRequest['request_type']) =>
    reqList.some(r => r.request_type === type && ['pending', 'processing'].includes(r.status));

  const deleteReq = reqList.find(r => r.request_type === 'delete' && ['pending', 'processing'].includes(r.status)) ?? null;
  const deletePending = !!deleteReq;
  const canCancelDelete = !!deleteReq && (
    deleteReq.status === 'pending' ||
    (deleteReq.status === 'processing' && !!deleteReq.deletion_scheduled_at && new Date(deleteReq.deletion_scheduled_at) > new Date())
  );
  const deletionDate = deleteReq?.deletion_scheduled_at ? new Date(deleteReq.deletion_scheduled_at) : null;

  const linkedProviders = [
    user.isGoogleLinked    && 'Google',
    user.isMicrosoftLinked && 'Microsoft',
  ].filter(Boolean) as string[];

  return (
    <div className="prof-root" style={{ fontFamily: 'var(--font-sans)', width: '100%', boxSizing: 'border-box' }}>

      {showDeleteModal && (
        <DeleteConfirmModal
          loading={submitting === 'delete'}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={async () => { await submitPrivacyRequest('delete'); setShowDeleteModal(false); }}
        />
      )}

      {showDeactivateModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-md)', padding: 28, maxWidth: 400, width: '100%', boxShadow: 'var(--shadow-lg)' }}>
            <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 700, color: 'var(--danger)', margin: '0 0 12px' }}>Deactivate Account</h3>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.6 }}>
              Your account will be deactivated and you will be logged out of all devices immediately.
            </p>
            <div style={{ backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: 20 }}>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)', margin: 0 }}>
                Your data is <strong>not deleted</strong>. Contact support to reactivate your account.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowDeactivateModal(false)} disabled={deactivating} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                Cancel
              </button>
              <button onClick={async () => { setShowDeactivateModal(false); await handleDeactivate(); }} disabled={deactivating} style={{ padding: '8px 20px', fontSize: 12, fontWeight: 700, borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-dim)', color: 'var(--danger)', cursor: deactivating ? 'not-allowed' : 'pointer', opacity: deactivating ? 0.5 : 1, fontFamily: 'var(--font-sans)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {deactivating && <span style={{ width: 12, height: 12, borderRadius: '50%', border: '1.5px solid var(--danger)', borderTopColor: 'transparent', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />}
                {deactivating ? 'Deactivating…' : 'Deactivate Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── HERO ──────────────────────────────────────────────────── */}
      <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 16 }}>
        {/* accent bar */}
        <div style={{ height: 3, background: 'var(--accent-primary)' }} />

        <div className="prof-hero-body" style={{ padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>

          <Avatar user={user} />

          {/* center: name + email + meta pills */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)', letterSpacing: '-0.015em', lineHeight: 1.2 }}>{fullName}</h1>
              <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, fontFamily: 'var(--font-sans)', color: 'var(--text-muted)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', textTransform: 'capitalize' }}>{user.role}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, fontFamily: 'var(--font-sans)', color: user.status === 'ACTIVE' ? 'var(--accent-primary)' : 'var(--danger)', backgroundColor: user.status === 'ACTIVE' ? 'var(--accent-subtle)' : 'var(--danger-dim)', border: `1px solid ${user.status === 'ACTIVE' ? 'var(--accent-border)' : 'var(--danger-border)'}` }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'currentColor', flexShrink: 0 }} />
                {user.status === 'ACTIVE' ? 'Active' : user.status}
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 16px', fontFamily: 'var(--font-mono)' }}>{user.email}</p>

            {/* metadata strip */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', paddingTop: 14, borderTop: '1px solid var(--border-default)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <CalendarDays size={11} style={{ color: 'var(--text-muted)' }} />
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Member since</span>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{formatDate(user.createdAt, true)}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <BadgeCheck size={11} style={{ color: user.isEmailVerified ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                <span style={{ fontSize: 11, fontWeight: user.isEmailVerified ? 600 : 400, color: user.isEmailVerified ? 'var(--accent-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                  {user.isEmailVerified ? 'Email verified' : 'Email not verified'}
                </span>
              </div>
              {linkedProviders.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Link2 size={11} style={{ color: 'var(--text-muted)' }} />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Linked:</span>
                  {linkedProviders.map(p => (
                    <span key={p} style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, fontFamily: 'var(--font-sans)', color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)', letterSpacing: '0.02em' }}>{p}</span>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── TWO-COLUMN CONTENT ──────────────────────────────────────── */}
      <div className="prof-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>

        {/* LEFT — identity, auth, sessions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>

          <Card title="Edit Profile" subtitle="Update your display name and contact details" accent headingLevel="h2">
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

          <Card title="Authentication" subtitle="Sign-in methods linked to your account" headingLevel="h2">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <AuthMethodRow
                icon={<Mail size={13} style={{ color: 'var(--accent-primary)' }} />}
                name="Email OTP"
                detail={user.email}
                linked
              />
              <AuthMethodRow
                icon={<GoogleIcon />}
                name="Google"
                detail={user.isGoogleLinked ? 'Account linked' : 'Not connected'}
                linked={!!user.isGoogleLinked}
              />
              <AuthMethodRow
                icon={<MicrosoftIcon />}
                name="Microsoft"
                detail={user.isMicrosoftLinked ? 'Account linked' : 'Not connected'}
                linked={!!user.isMicrosoftLinked}
              />
            </div>
          </Card>

        </div>

        {/* RIGHT — data & privacy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>

          <Card title="Privacy & Data" subtitle="Your data rights under DPDP Act 2023" accent headingLevel="h2" bodyStyle={{ padding: 14 }}>
            {privacyLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' }}>
                <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Loading privacy data…</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

                {/* Consent status row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: consentStatus?.has_consent ? 'var(--accent-subtle)' : 'var(--danger-dim)', border: `1px solid ${consentStatus?.has_consent ? 'var(--accent-border)' : 'var(--danger-border)'}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
                      <Shield size={14} style={{ color: consentStatus?.has_consent ? 'var(--accent-primary)' : 'var(--danger)' }} />
                    </div>
                    <div>
                      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, margin: 0, color: consentStatus?.has_consent ? 'var(--text-primary)' : 'var(--danger)' }}>
                        {consentStatus === null ? 'Checking consent…' : consentStatus.has_consent ? 'Data processing consent' : 'No active consent'}
                      </p>
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                        {consentStatus?.last_updated
                          ? `Policy v${consentStatus.consent_version} · Updated ${formatDate(consentStatus.last_updated, true)}`
                          : 'No consent record found'}
                      </p>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, fontFamily: 'var(--font-sans)', flexShrink: 0, marginLeft: 12, color: consentStatus?.has_consent ? 'var(--accent-primary)' : 'var(--danger)', border: `1px solid ${consentStatus?.has_consent ? 'var(--accent-border)' : 'var(--danger-border)'}`, backgroundColor: 'var(--bg-card)' }}>
                    {consentStatus?.needs_update ? 'Re-consent needed' : consentStatus?.has_consent ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {/* Delete pending warning */}
                {deletePending && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)' }}>
                    <AlertTriangle size={14} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 1 }} />
                    <div style={{ flex: 1 }}>
                      {deleteReq?.status === 'pending' ? (
                        <><p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--danger)', margin: '0 0 3px' }}>Deletion request pending review</p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>Your request is awaiting admin approval.</p></>
                      ) : deletionDate ? (
                        <><p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--danger)', margin: '0 0 3px' }}>Account deletion approved</p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                          Permanently erased on <strong style={{ color: 'var(--danger)' }}>{deletionDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.
                          {canCancelDelete ? ' You can still cancel.' : ' This cannot be undone.'}
                        </p></>
                      ) : (
                        <><p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--danger)', margin: '0 0 3px' }}>Account deletion in progress</p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>Your account is being processed for deletion.</p></>
                      )}
                      {canCancelDelete && <ActionBtn type="button" loading={submitting === 'cancel_delete'} disabled={false} label="Cancel Deletion" loadingLabel="Cancelling…" variant="danger" onClick={handleCancelDelete} />}
                    </div>
                  </div>
                )}

                {/* Section label */}
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Data Rights Actions</p>

                {/* Action rows — download, correct, withdraw only */}
                <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>

                  {/* Download */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
                        <Download size={13} style={{ color: 'var(--accent-primary)' }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Download My Data</p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '1px 0 0' }}>Export all personal data as a JSON file</p>
                      </div>
                    </div>
                    <ActionBtn type="button" loading={exportLoading} disabled={false} label="Download" loadingLabel="Preparing…" variant="accent" onClick={handleDownloadData} />
                  </div>

                  {/* Correct — expands inline */}
                  <div style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
                          <FileEdit size={13} style={{ color: 'var(--accent-primary)' }} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Correct My Data</p>
                          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '1px 0 0' }}>Request a correction to inaccurate data</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCorrectForm(v => !v)}
                        disabled={pendingOf('correct')}
                        style={{ fontSize: 12, fontWeight: 600, padding: '6px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-border)', backgroundColor: pendingOf('correct') ? 'var(--bg-elevated)' : 'var(--accent-subtle)', color: pendingOf('correct') ? 'var(--text-muted)' : 'var(--accent-primary)', cursor: pendingOf('correct') ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', flexShrink: 0 }}
                      >
                        {pendingOf('correct') ? 'Pending…' : showCorrectForm ? 'Cancel' : 'Request'}
                      </button>
                    </div>
                    {showCorrectForm && (
                      <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <textarea
                          value={correctionNotes}
                          onChange={e => setCorrectionNotes(e.target.value)}
                          placeholder="Describe the inaccurate data and what it should be corrected to…"
                          rows={3}
                          style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)', resize: 'vertical', boxSizing: 'border-box', outline: 'none', fontFamily: 'var(--font-sans)', lineHeight: 1.5 }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <ActionBtn type="button" loading={submitting === 'correct'} disabled={!correctionNotes.trim()} label="Submit Request" loadingLabel="Submitting…" variant="accent" onClick={async () => { await submitPrivacyRequest('correct', correctionNotes); setShowCorrectForm(false); setCorrectionNotes(''); }} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Consent toggle (Grant or Withdraw) */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', backgroundColor: 'var(--bg-elevated)', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
                        {consentStatus?.has_consent ? <XCircle size={13} style={{ color: 'var(--danger)' }} /> : <Shield size={13} style={{ color: 'var(--accent-primary)' }} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                          {consentStatus?.has_consent ? 'Withdraw Consent' : 'Grant Privacy Consent'}
                        </p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '1px 0 0' }}>
                          {consentStatus?.has_consent ? "Stop data processing — doesn't delete your account" : 'Authorize Pentoolkit to process security scan telemetry'}
                        </p>
                      </div>
                    </div>
                    {consentStatus?.has_consent ? (
                      <ActionBtn type="button" loading={submitting === 'withdraw_consent'} disabled={false} label="Withdraw" loadingLabel="Withdrawing…" variant="danger" onClick={handleWithdrawConsent} />
                    ) : (
                      <ActionBtn type="button" loading={submitting === 'grant_consent'} disabled={false} label="Grant Consent" loadingLabel="Granting…" variant="accent" onClick={handleGrantConsent} />
                    )}
                  </div>

                </div>

                {/* Privacy Center link button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                  <a
                    href="/privacy-center"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--accent-primary)',
                      textDecoration: 'none',
                      fontFamily: 'var(--font-sans)',
                    }}
                  >
                    <span>Open Full Privacy Center &amp; DPDP Hub</span>
                    <span>→</span>
                  </a>
                </div>

                {/* Request history */}
                {reqList.length > 0 && (
                  <div>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Request History</p>
                    <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                      {reqList.slice(0, 5).map((r, i) => (
                        <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: i < Math.min(reqList.length, 5) - 1 ? '1px solid var(--border-default)' : 'none', backgroundColor: 'var(--bg-elevated)', gap: 12, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{r.request_type}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{formatDate(r.created_at, true)}</span>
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

          <Card title="Session Management" subtitle="Control your active sessions" headingLevel="h2" bodyStyle={{ padding: '0 16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', gap: 16 }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Logout all devices</p>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0', lineHeight: 1.5 }}>Immediately invalidates every active session, including this one.</p>
                </div>
                <ActionBtn type="button" loading={loggingOutAll} disabled={false} label="Logout All" loadingLabel="Signing out…" variant="neutral" onClick={() => setLogoutAllOpen(true)} />
                <LogoutConfirmModal open={logoutAllOpen} onCancel={() => setLogoutAllOpen(false)} onLogout={handleLogoutAll} />
              </div>
              <div style={{ borderTop: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', gap: 16 }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--danger)', margin: 0 }}>Deactivate Account</p>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0', lineHeight: 1.5 }}>Suspends your account and logs out all devices. Data is not deleted. Contact support to reactivate.</p>
                </div>
                <ActionBtn type="button" loading={deactivating} disabled={deletePending} label="Deactivate" loadingLabel="Deactivating…" variant="danger" onClick={() => setShowDeactivateModal(true)} />
              </div>
              <div style={{ borderTop: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', gap: 16 }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--danger)', margin: 0 }}>Delete Account</p>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0', lineHeight: 1.5 }}>Permanently erase all your data within 45 days. This cannot be undone.</p>
                </div>
                <ActionBtn type="button" loading={false} disabled={deletePending} label={deletePending ? 'Requested' : 'Delete'} loadingLabel="" variant="danger" onClick={() => setShowDeleteModal(true)} />
              </div>
            </div>
          </Card>

        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 1024px) {
          .prof-root        { padding: 24px 20px !important; }
        }
        @media (max-width: 767px) {
          .prof-root        { padding: 16px !important; }
          .prof-grid        { grid-template-columns: 1fr !important; }
          .prof-hero-body   { padding: 20px 18px !important; gap: 16px !important; align-items: flex-start !important; }
        }
        @media (max-width: 479px) {
          .prof-root        { padding: 12px !important; }
          .prof-name-grid   { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
