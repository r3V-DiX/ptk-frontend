'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { authService, getFullName } from '@/features/auth/services/auth.service';
import { ptkClient } from '@/lib/api/client';
import { AlertTriangle, Shield, Mail, Download, Trash2, FileEdit, XCircle, CalendarDays, BadgeCheck, Link2 } from 'lucide-react';
import {
  formatDate, Field, FormInput, Card, ActionBtn, Toast,
  Avatar, StatusBadge, DeleteConfirmModal, AuthMethodRow, GoogleIcon, MicrosoftIcon,
} from './_components';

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

export default function ProfilePage() {
  const { user, refreshUser, logoutFromAllDevices } = useAuth();

  const [firstName,     setFirstName]     = useState('');
  const [lastName,      setLastName]      = useState('');
  const [phone,         setPhone]         = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [consentStatus,  setConsentStatus]  = useState<ConsentStatus | null>(null);
  const [privacyReqs,    setPrivacyReqs]    = useState<PrivacyRequest[]>([]);
  const [privacyLoading, setPrivacyLoading] = useState(true);
  const [submitting,     setSubmitting]     = useState('');
  const [exportLoading,  setExportLoading]  = useState(false);
  const [showDeleteModal,  setShowDeleteModal]  = useState(false);
  const [correctionNotes,  setCorrectionNotes]  = useState('');
  const [showCorrectForm,  setShowCorrectForm]  = useState(false);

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
    } catch { /* privacy section gracefully skips */ }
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
    <div className="prof-root" style={{ padding: '28px 32px', fontFamily: 'var(--font-sans)', width: '100%', boxSizing: 'border-box' }}>

      {showDeleteModal && (
        <DeleteConfirmModal
          loading={submitting === 'delete'}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={async () => { await submitPrivacyRequest('delete'); setShowDeleteModal(false); }}
        />
      )}

      {/* ── HERO ──────────────────────────────────────────────────── */}
      <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 28 }}>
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
      <div className="prof-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

        {/* LEFT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          <Card title="Edit Profile" subtitle="Update your display name and contact details" accent>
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

          <Card title="Authentication" subtitle="Sign-in methods linked to your account">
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

        {/* RIGHT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          <Card title="Privacy & Data" subtitle="Your data rights under DPDP Act 2023" accent>
            {privacyLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' }}>
                <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Loading privacy data…</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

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
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '4px 0 0' }}>Data Rights Actions</p>

                {/* Action rows */}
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

                  {/* Withdraw consent */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
                        <XCircle size={13} style={{ color: 'var(--danger)' }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Withdraw Consent</p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '1px 0 0' }}>Stop data processing — doesn't delete your account</p>
                      </div>
                    </div>
                    <ActionBtn type="button" loading={submitting === 'withdraw_consent'} disabled={!consentStatus?.has_consent} label="Withdraw" loadingLabel="Withdrawing…" variant="danger" onClick={handleWithdrawConsent} />
                  </div>

                  {/* Delete account */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', backgroundColor: deletePending ? 'var(--bg-elevated)' : 'var(--danger-dim)', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)', flexShrink: 0 }}>
                        <Trash2 size={13} style={{ color: 'var(--danger)' }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--danger)', margin: 0 }}>Delete Account</p>
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '1px 0 0' }}>Permanently erase all data within 30 days</p>
                      </div>
                    </div>
                    <ActionBtn type="button" loading={false} disabled={deletePending} label={deletePending ? 'Requested' : 'Delete'} loadingLabel="" variant="danger" onClick={() => setShowDeleteModal(true)} />
                  </div>

                </div>

                {/* Request history */}
                {privacyReqs.length > 0 && (
                  <div style={{ marginTop: 4 }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Request History</p>
                    <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                      {privacyReqs.slice(0, 5).map((r, i) => (
                        <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: i < Math.min(privacyReqs.length, 5) - 1 ? '1px solid var(--border-default)' : 'none', backgroundColor: 'var(--bg-elevated)', gap: 12, flexWrap: 'wrap' }}>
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
        @media (max-width: 1024px) {
          .prof-root      { padding: 24px 20px !important; }
        }
        @media (max-width: 767px) {
          .prof-root      { padding: 16px !important; }
          .prof-grid      { grid-template-columns: 1fr !important; }
          .prof-hero-body { padding: 20px 18px !important; gap: 16px !important; align-items: flex-start !important; }
        }
        @media (max-width: 479px) {
          .prof-root      { padding: 12px !important; }
          .prof-name-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
