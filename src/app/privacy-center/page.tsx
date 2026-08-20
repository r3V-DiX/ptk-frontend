'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ptkClient, resetConsentAccepted, CONSENT_REQUIRED_EVENT } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono','Fira Code',monospace" };

// ─── Types ────────────────────────────────────────────────────────────────────

interface ConsentRecord {
    id: number;
    consent_status: 'granted' | 'withdrawn';
    consent_version: string;
    source_page: string;
    form_name: string;
    created_at: string;
}

interface ConsentStatus {
    has_consent: boolean;
    consent_version: string | null;
    last_updated: string | null;
    current_version: string;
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
    warning_sent_at: string | null;
}

// ─── Small components ─────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
    pending:    'var(--text-muted)',
    processing: 'var(--accent-primary)',
    completed:  'var(--status-success)',
    rejected:   'var(--danger)',
    granted:    'var(--status-success)',
    withdrawn:  'var(--danger)',
};

function StatusBadge({ status }: { status: string }) {
    const color = STATUS_COLORS[status] ?? 'var(--text-muted)';
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, color, backgroundColor: `${color}15`, border: `1px solid ${color}30` }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: color }} />
            {status}
        </span>
    );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 10, padding: '22px 24px', marginBottom: 16 }}>
            <div style={{ marginBottom: 16 }}>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{title}</h2>
                {subtitle && <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0' }}>{subtitle}</p>}
            </div>
            {children}
        </div>
    );
}

function ActionBtn({ onClick, disabled, variant = 'default', children }: { onClick: () => void; disabled?: boolean; variant?: 'default' | 'danger' | 'primary'; children: React.ReactNode }) {
    const colors = {
        default: { bg: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: 'var(--border-default)' },
        primary: { bg: 'var(--accent-primary)', color: 'var(--text-inverse)', border: 'var(--accent-primary)' },
        danger:  { bg: 'var(--status-error-bg)', color: 'var(--danger)', border: 'var(--danger-border)' },
    };
    const c = colors[variant];
    return (
        <button onClick={onClick} disabled={disabled}
            style={{ padding: '8px 16px', fontSize: 13, fontWeight: 600, borderRadius: 6, border: `1px solid ${c.border}`, backgroundColor: c.bg, color: c.color, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1, transition: 'all 0.12s' }}>
            {children}
        </button>
    );
}

function fmt(iso: string | null) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// ─── Main page ────────────────────────────────────────────────────────────────

function PrivacyCenterContent() {
    const { success, error: toastError } = useToast();
    const [consentStatus,  setConsentStatus]  = useState<ConsentStatus | null>(null);
    const [consentHistory, setConsentHistory] = useState<ConsentRecord[]>([]);
    const [requests,       setRequests]       = useState<PrivacyRequest[]>([]);
    const [loading,        setLoading]        = useState(true);
    const [unauthenticated, setUnauthenticated] = useState(false);
    const [submitting,     setSubmitting]     = useState('');
    const [notes,          setNotes]          = useState('');
    const [exportLoading,  setExportLoading]  = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTyped,    setDeleteTyped]    = useState('');
    const router = useRouter();
    const searchParams = useSearchParams();

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [statusRes, historyRes, reqRes] = await Promise.all([
                ptkClient.get('/api/v2/privacy/consent/status'),
                ptkClient.get('/api/v2/privacy/consent/history'),
                ptkClient.get('/api/v1/privacy/requests'),
            ]);
            setConsentStatus(statusRes.data);
            setConsentHistory(historyRes.data ?? []);
            setRequests(reqRes.data ?? []);
        } catch (e: any) {
            if (e?.error?.status_code === 401) {
                setUnauthenticated(true);
                const cancelToken = searchParams.get('cancel_token');
                const redirectTarget = cancelToken
                    ? `/privacy-center?cancel_token=${encodeURIComponent(cancelToken)}`
                    : '/privacy-center';
                router.replace(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
                return;
            }
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Process cancel_token from email link — fires once after initial load
    useEffect(() => {
        const token = searchParams.get('cancel_token');
        if (!token || loading) return;
        (async () => {
            try {
                await ptkClient.post(`/api/v1/privacy/request/cancel-delete/token/${encodeURIComponent(token)}`, {});
                success('Account deletion cancelled successfully. Your account is safe.');
                // Remove the token from the URL so a refresh doesn't re-fire
                router.replace('/privacy-center');
                await load();
            } catch (e: any) {
                toastError(e?.response?.data?.detail ?? e?.error?.detail ?? 'Cancellation link is invalid or has expired.');
                router.replace('/privacy-center');
            }
        })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading]);

    const cancelDelete = async () => {
        setSubmitting('cancel_delete');
        try {
            await ptkClient.post('/api/v1/privacy/request/cancel-delete', {});
            success('Account deletion request cancelled.');
            await load();
        } catch (e: any) {
            toastError(e?.response?.data?.detail ?? e?.error?.detail ?? 'Failed to cancel deletion.');
        } finally { setSubmitting(''); }
    };

    const submitRequest = async (type: PrivacyRequest['request_type'], customNotes?: string) => {
        setSubmitting(type);
        try {
            await ptkClient.post('/api/v1/privacy/request', { request_type: type, notes: customNotes ?? '' });
            success(
                type === 'delete'
                    ? 'Deletion request submitted. Your data will be erased within 45 days after admin approval.'
                    : 'Request submitted. We will process it within 30 days.'
            );
            await load();
        } catch (e: any) {
            toastError(e?.error?.detail ?? 'Failed to submit request.');
        } finally { setSubmitting(''); }
    };

    const withdrawConsent = async () => {
        setSubmitting('withdraw_consent');
        try {
            await ptkClient.post('/api/v2/privacy/consent/withdraw', {});
            resetConsentAccepted();
            success('Consent withdrawn. Your data will not be processed going forward.');
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent(CONSENT_REQUIRED_EVENT, { detail: { code: 'CONSENT_REQUIRED' } }));
            }
            await load();
        } catch (e: any) {
            toastError(e?.error?.detail ?? 'Failed to withdraw consent.');
        } finally { setSubmitting(''); }
    };

    const downloadExport = async () => {
        setExportLoading(true);
        try {
            const res = await ptkClient.get('/api/v1/privacy/export/data');
            const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'my-pentoolkit-data.json'; a.click();
            URL.revokeObjectURL(url);
            success('Data export downloaded.');
        } catch (e: any) {
            toastError(e?.error?.detail ?? 'Failed to export data.');
        } finally { setExportLoading(false); }
    };

    const pendingOf = (type: PrivacyRequest['request_type']) =>
        requests.some(r => r.request_type === type && ['pending', 'processing'].includes(r.status));

    // ── Render ────────────────────────────────────────────────────────────────

    if (loading) return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-elevated)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'pc-spin 0.7s linear infinite' }} />
                <span style={{ fontSize: 13, color: 'var(--text-muted)', ...mono }}>Loading your privacy data…</span>
            </div>
            <style>{`@keyframes pc-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (unauthenticated) return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-elevated)' }}>
            <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px' }}>Sign in required</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>You must be signed in to view your Privacy Center.</p>
                <Link href="/login" style={{ padding: '8px 20px', backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
                    Sign In
                </Link>
            </div>
        </div>
    );

    return (
        <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-elevated)' }}>

            {/* Header */}
            <div style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)', padding: '20px 0' }}>
                <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Privacy Center</h1>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0' }}>
                            Manage your personal data and exercise your DPDP rights
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <Link href="/privacy-policy" style={{ fontSize: 12, color: 'var(--accent-primary)', textDecoration: 'none' }}>Privacy Policy</Link>
                        <span style={{ color: 'var(--border-strong)' }}>·</span>
                        <Link href="/dashboard" style={{ fontSize: 12, color: 'var(--text-muted)', textDecoration: 'none' }}>← Dashboard</Link>
                    </div>
                </div>
            </div>

            <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 24px 80px' }}>

                {/* Consent status banner */}
                {consentStatus && (
                    <div style={{ marginBottom: 24, padding: '14px 20px', borderRadius: 8, backgroundColor: consentStatus.has_consent ? 'var(--status-success-bg)' : 'var(--status-error-bg)', border: `1px solid ${consentStatus.has_consent ? 'var(--success-border)' : 'var(--danger-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                        <div>
                            <p style={{ fontSize: 13, fontWeight: 700, color: consentStatus.has_consent ? 'var(--status-success)' : 'var(--danger)', margin: 0 }}>
                                {consentStatus.has_consent ? '✓ Consent active' : '✗ No active consent'}
                            </p>
                            {consentStatus.last_updated && (
                                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0', ...mono }}>
                                    Policy v{consentStatus.consent_version} · {fmt(consentStatus.last_updated)}
                                </p>
                            )}
                        </div>
                        {consentStatus.needs_update && (
                            <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 4, backgroundColor: 'var(--warn-bg)', color: 'var(--warn)', border: '1px solid var(--warn-border)' }}>
                                Policy updated — re-consent required
                            </span>
                        )}
                    </div>
                )}

                {/* ── Data rights actions ───────────────────────────────────── */}
                <Card title="Your Data Rights" subtitle="DPDP Act 2023 — Articles 11–13">

                    {/* Delete pending / approved banner */}
                    {(() => {
                        const deleteReq = requests.find(r => r.request_type === 'delete' && ['pending', 'processing'].includes(r.status));
                        if (!deleteReq) return null;
                        const scheduledDate = deleteReq.deletion_scheduled_at ? new Date(deleteReq.deletion_scheduled_at) : null;
                        const canCancel = deleteReq.status === 'pending' || (deleteReq.status === 'processing' && !!scheduledDate && scheduledDate > new Date());
                        return (
                            <div style={{ marginBottom: 16, padding: '14px 16px', borderRadius: 8, backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)' }}>
                                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--danger)', margin: '0 0 4px' }}>
                                    {deleteReq.status === 'pending' ? 'Deletion request pending review' : 'Account deletion approved'}
                                </p>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.5 }}>
                                    {deleteReq.status === 'pending'
                                        ? 'Your request is awaiting admin approval.'
                                        : scheduledDate
                                            ? `Your account and all data will be permanently erased on ${scheduledDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}.${deleteReq.warning_sent_at ? ' A 48-hour warning email has been sent.' : ''}`
                                            : 'Your account is being processed for deletion.'}
                                </p>
                                {canCancel && (
                                    <ActionBtn onClick={cancelDelete} disabled={submitting === 'cancel_delete'} variant="danger">
                                        {submitting === 'cancel_delete' ? 'Cancelling…' : 'Cancel Deletion'}
                                    </ActionBtn>
                                )}
                            </div>
                        );
                    })()}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>

                        {/* Download data */}
                        <div style={{ padding: '16px', border: '1px solid var(--border-subtle)', borderRadius: 8, backgroundColor: 'var(--bg-elevated)' }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>Download My Data</p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.5 }}>
                                Export all personal data we hold — scans, findings, consent history.
                            </p>
                            <ActionBtn onClick={downloadExport} disabled={exportLoading} variant="primary">
                                {exportLoading ? 'Preparing…' : '⬇ Download JSON'}
                            </ActionBtn>
                        </div>

                        {/* Correct data */}
                        <div style={{ padding: '16px', border: '1px solid var(--border-subtle)', borderRadius: 8, backgroundColor: 'var(--bg-elevated)' }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>Correct My Data</p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.5 }}>
                                Request correction of inaccurate personal data in our systems.
                            </p>
                            <ActionBtn onClick={() => submitRequest('correct', notes)} disabled={!!submitting || pendingOf('correct')}>
                                {pendingOf('correct') ? '⏳ Pending' : 'Request Correction'}
                            </ActionBtn>
                        </div>

                        {/* Delete account */}
                        <div style={{ padding: '16px', border: '1px solid var(--danger-border)', borderRadius: 8, backgroundColor: 'var(--status-error-bg)' }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)', margin: '0 0 4px' }}>Delete My Account</p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.5 }}>
                                Permanently delete all your data within 45 days after admin approval. This cannot be undone.
                            </p>
                            <ActionBtn onClick={() => { setDeleteTyped(''); setShowDeleteModal(true); }} disabled={!!submitting || pendingOf('delete')} variant="danger">
                                {pendingOf('delete') ? '⏳ Pending' : 'Request Deletion'}
                            </ActionBtn>
                        </div>

                        {/* Withdraw consent */}
                        <div style={{ padding: '16px', border: '1px solid var(--border-subtle)', borderRadius: 8, backgroundColor: 'var(--bg-elevated)' }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>Withdraw Consent</p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.5 }}>
                                Stop further processing of your personal data. Does not delete your account.
                            </p>
                            <ActionBtn onClick={withdrawConsent} disabled={submitting === 'withdraw_consent' || !consentStatus?.has_consent} variant="danger">
                                {submitting === 'withdraw_consent' ? 'Processing…' : 'Withdraw Consent'}
                            </ActionBtn>
                        </div>

                    </div>

                    {/* Notes field for correction requests */}
                    <div style={{ marginTop: 16 }}>
                        <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                            Notes (optional — describe what to correct)
                        </label>
                        <textarea
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder="e.g. My name is spelled incorrectly — it should be..."
                            rows={3}
                            style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)', resize: 'vertical', boxSizing: 'border-box', outline: 'none' }}
                        />
                    </div>
                </Card>

                {/* ── Delete confirmation modal ─────────────────────────────── */}
                {showDeleteModal && (
                    <div style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)', borderRadius: 10, padding: 28, maxWidth: 420, width: '100%', boxShadow: '0 24px 64px rgba(0,0,0,0.4)' }}>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--danger)', margin: '0 0 12px' }}>Delete Account</h3>
                            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.6 }}>
                                This will permanently delete your account and all associated data — scans, findings, targets, and reports.
                            </p>
                            <div style={{ backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)', borderRadius: 6, padding: '10px 14px', marginBottom: 20 }}>
                                <p style={{ fontSize: 12, color: 'var(--danger)', margin: '0 0 4px', fontWeight: 600 }}>
                                    Your account will be fully erased within 45 days after admin approval.
                                </p>
                                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                                    You will receive an email with a cancel link. You can also cancel from your profile or this page within the 45-day window.
                                </p>
                            </div>
                            <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                                Type <strong style={{ color: 'var(--text-primary)', ...mono }}>DELETE</strong> to confirm
                            </label>
                            <input
                                value={deleteTyped}
                                onChange={e => setDeleteTyped(e.target.value)}
                                placeholder="DELETE"
                                style={{ width: '100%', padding: '9px 12px', fontSize: 13, backgroundColor: 'var(--bg-input)', border: `1px solid ${deleteTyped === 'DELETE' ? 'var(--danger)' : 'var(--border-default)'}`, color: 'var(--text-primary)', borderRadius: 6, outline: 'none', ...mono, boxSizing: 'border-box', marginBottom: 20 }}
                            />
                            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                                <button onClick={() => setShowDeleteModal(false)} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, borderRadius: 6, border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: 'pointer' }}>
                                    Cancel
                                </button>
                                <button
                                    onClick={async () => { setShowDeleteModal(false); await submitRequest('delete'); }}
                                    disabled={deleteTyped !== 'DELETE' || !!submitting}
                                    style={{ padding: '8px 20px', fontSize: 12, fontWeight: 700, borderRadius: 6, border: '1px solid var(--danger-border)', backgroundColor: 'var(--status-error-bg)', color: 'var(--danger)', cursor: deleteTyped !== 'DELETE' ? 'not-allowed' : 'pointer', opacity: deleteTyped !== 'DELETE' ? 0.4 : 1 }}>
                                    {submitting === 'delete' ? 'Submitting…' : 'Delete My Account'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── Request history ───────────────────────────────────────── */}
                <Card title="Request History" subtitle="Track the status of your submitted data rights requests">
                    {requests.length === 0 ? (
                        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>No requests submitted yet.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                            {requests.map((r, i) => (
                                <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: i < requests.length - 1 ? '1px solid var(--border-subtle)' : 'none', gap: 12, flexWrap: 'wrap' }}>
                                    <div>
                                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{r.request_type}</span>
                                        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8, ...mono }}>{fmt(r.created_at)}</span>
                                    </div>
                                    <StatusBadge status={r.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* ── Consent history ───────────────────────────────────────── */}
                <Card title="Consent History" subtitle="Immutable record of all consent actions on your account">
                    {consentHistory.length === 0 ? (
                        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>No consent records found.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                            {consentHistory.map((c, i) => (
                                <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: i < consentHistory.length - 1 ? '1px solid var(--border-subtle)' : 'none', gap: 12, flexWrap: 'wrap' }}>
                                    <div>
                                        <StatusBadge status={c.consent_status} />
                                        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8, ...mono }}>
                                            v{c.consent_version} · {c.form_name} · {fmt(c.created_at)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* ── Grievance ─────────────────────────────────────────────── */}
                <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 10, padding: '22px 24px' }}>
                    <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px' }}>Grievance Officer</h2>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.6 }}>
                        If your request is not resolved to your satisfaction within 30 days, you can contact our
                        Grievance Officer or approach the Data Protection Board of India.
                    </p>
                    <a href="mailto:privacy@rkavach.com" style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent-primary)', textDecoration: 'none', ...mono }}>
                        privacy@rkavach.com
                    </a>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 12 }}>· Response within 7 business days</span>
                </div>

            </div>
        </div>
    );
}

export default function PrivacyCenterPage() {
    return (
        <Suspense fallback={
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-elevated)' }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)' }} />
            </div>
        }>
            <PrivacyCenterContent />
        </Suspense>
    );
}