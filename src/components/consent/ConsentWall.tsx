'use client';

import React, { useState, useEffect } from 'react';
import { Shield, AlertTriangle, FileText, Lock, Trash2, CheckCircle2, Eye } from 'lucide-react';
import { ptkClient, markConsentAccepted } from '@/lib/api/client';
import { useConsent } from '@/contexts/consent-context';
import { useToast } from '@/contexts/toast-context';
import { useRouter } from 'next/navigation';

const POLICY_SECTIONS = [
  {
    icon: Shield,
    title: 'Data Processing',
    body: 'Pentoolkit processes your scan targets, findings, and usage data exclusively to deliver security scanning services. Your data is never sold or shared with third parties.',
  },
  {
    icon: FileText,
    title: 'Privacy Policy',
    body: 'We collect the minimum data necessary to operate the platform. You can export or permanently delete your data at any time from Profile → Privacy & Data.',
  },
  {
    icon: Lock,
    title: 'Your Rights',
    body: 'Under applicable data protection law you have the right to access, correct, export, and delete your personal data. You can withdraw consent at any time.',
  },
];

export function ConsentWall() {
  const { consentRequired, needsUpdate, gracePeriodUntil, currentVersion } = useConsent();
  const { success, error: toastError } = useToast();
  const router = useRouter();
  const [accepting,   setAccepting]   = useState(false);
  const [accepted,    setAccepted]    = useState(false);
  const [showDelete,  setShowDelete]  = useState(false);
  const [deleteTyped, setDeleteTyped] = useState('');
  const [deleting,    setDeleting]    = useState(false);

  // Block Escape — wall cannot be dismissed
  useEffect(() => {
    if (!consentRequired) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') e.preventDefault(); };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [consentRequired]);

  if (!consentRequired) return null;

  const isUpdate = needsUpdate && gracePeriodUntil !== null;

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await ptkClient.post('/api/v1/privacy/consent/accept', {
        source_page: '/dashboard',
        form_name:   'consent_wall',
      });
      // Silence all further CONSENT_REQUIRED events from stale in-flight requests.
      // Must happen before setAccepted so no 403 can slip through during the 800ms.
      markConsentAccepted();
      setAccepted(true);
      success('Privacy consent accepted. Loading your dashboard…');
      // Reload — the fresh page load re-runs the status check with the new DB record.
      // Do NOT call onConsentAccepted() here: it clears consentRequired which can
      // flip back to true if any in-flight 403 fires the consent:required event
      // during the ~800ms window before reload. Keep the wall showing until reload.
      setTimeout(() => window.location.reload(), 800);
    } catch (e: any) {
      toastError(e?.error?.detail ?? 'Failed to record consent. Please try again.');
      setAccepting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await ptkClient.post('/api/v1/privacy/request', {
        request_type: 'delete',
        notes: 'Requested via consent wall — user declined to accept privacy policy.',
      });
      success('Deletion request submitted. You will receive an email with next steps.');
      router.push('/login');
    } catch (e: any) {
      toastError(e?.error?.detail ?? 'Failed to submit deletion request.');
      setDeleting(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Privacy consent required"
        style={{
          position:        'fixed',
          inset:           0,
          zIndex:          9999,
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'center',
          padding:         '20px',
          overflowY:       'auto',
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter:  'blur(4px)',
        }}
      >
        {/* Modal card */}
        <div style={{
          width:           '100%',
          maxWidth:        520,
          margin:          'auto',
          borderRadius:    'var(--radius-md)',
          overflow:        'hidden',
          backgroundColor: 'var(--bg-card)',
          border:          '1px solid var(--border-default)',
          boxShadow:       '0 24px 60px rgba(0, 0, 0, 0.5)',
        }}>

          {/* Top accent bar */}
          <div style={{
            height:     3,
            background: isUpdate
              ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
              : 'linear-gradient(90deg, var(--accent-primary), #818cf8)',
            flexShrink: 0,
          }} />

          {/* Header */}
          <div style={{
            padding:         '20px 24px 18px',
            borderBottom:    '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-elevated)',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{
                width:           40,
                height:          40,
                borderRadius:    'var(--radius-sm)',
                flexShrink:      0,
                backgroundColor: isUpdate ? 'rgba(245,158,11,0.1)' : 'var(--accent-subtle)',
                border:          `1px solid ${isUpdate ? 'rgba(245,158,11,0.3)' : 'var(--accent-border)'}`,
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
              }}>
                {isUpdate
                  ? <AlertTriangle size={18} style={{ color: '#f59e0b' }} />
                  : <Shield size={18} style={{ color: 'var(--accent-primary)' }} />
                }
              </div>
              <div>
                <h2 style={{
                  fontFamily:    'var(--font-sans)',
                  fontSize:      15,
                  fontWeight:    700,
                  color:         'var(--text-primary)',
                  margin:        '0 0 3px',
                  letterSpacing: '-0.01em',
                }}>
                  {isUpdate ? 'Privacy Policy Updated' : 'Privacy Consent Required'}
                </h2>
                <p style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize:   12,
                  color:      'var(--text-muted)',
                  margin:     0,
                  lineHeight: 1.5,
                }}>
                  {isUpdate
                    ? `Please review Policy v${currentVersion} before continuing.`
                    : 'Pentoolkit needs your consent to process your data before you can continue.'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Policy sections */}
          <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>

            {POLICY_SECTIONS.map(({ icon: Icon, title, body }) => (
              <div key={title} style={{
                display:         'flex',
                alignItems:      'flex-start',
                gap:             12,
                padding:         '12px 14px',
                borderRadius:    'var(--radius-sm)',
                backgroundColor: 'var(--bg-elevated)',
                border:          '1px solid var(--border-default)',
              }}>
                <div style={{
                  width:           30,
                  height:          30,
                  borderRadius:    'var(--radius-sm)',
                  flexShrink:      0,
                  marginTop:       1,
                  backgroundColor: 'var(--accent-subtle)',
                  border:          '1px solid var(--accent-border)',
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'center',
                }}>
                  <Icon size={13} style={{ color: 'var(--accent-primary)' }} />
                </div>
                <div>
                  <p style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize:   12,
                    fontWeight: 600,
                    color:      'var(--text-primary)',
                    margin:     '0 0 3px',
                  }}>
                    {title}
                  </p>
                  <p style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize:   11,
                    color:      'var(--text-muted)',
                    margin:     0,
                    lineHeight: 1.6,
                  }}>
                    {body}
                  </p>
                </div>
              </div>
            ))}

            {/* Grace period warning */}
            {isUpdate && gracePeriodUntil && (
              <div style={{
                display:         'flex',
                alignItems:      'center',
                gap:             10,
                padding:         '10px 14px',
                backgroundColor: 'rgba(245,158,11,0.07)',
                border:          '1px solid rgba(245,158,11,0.25)',
                borderRadius:    'var(--radius-sm)',
              }}>
                <AlertTriangle size={12} style={{ color: '#f59e0b', flexShrink: 0 }} />
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                  You must accept before{' '}
                  <strong style={{ color: '#f59e0b' }}>
                    {new Date(gracePeriodUntil).toLocaleDateString('en-US', {
                      day: 'numeric', month: 'long', year: 'numeric',
                    })}
                  </strong>{' '}
                  to continue using Pentoolkit.
                </p>
              </div>
            )}

            {/* Policy version badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Eye size={10} style={{ color: 'var(--text-muted)' }} />
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize:   10,
                color:      'var(--text-muted)',
              }}>
                Policy v{currentVersion} · DPDP Act 2023 compliant
              </span>
            </div>
          </div>

          {/* Actions */}
          <div style={{
            padding:         '0 24px 20px',
            display:         'flex',
            flexDirection:   'column',
            gap:             8,
            borderTop:       '1px solid var(--border-default)',
            paddingTop:      16,
          }}>

            {/* Accept button */}
            <button
              onClick={handleAccept}
              disabled={accepting || accepted}
              style={{
                width:           '100%',
                padding:         '11px 20px',
                fontSize:        13,
                fontWeight:      700,
                borderRadius:    'var(--radius-sm)',
                fontFamily:      'var(--font-sans)',
                cursor:          accepting || accepted ? 'not-allowed' : 'pointer',
                border:          'none',
                background:      accepted
                  ? 'linear-gradient(135deg, #10b981, #34d399)'
                  : accepting
                    ? 'var(--bg-elevated)'
                    : 'linear-gradient(135deg, var(--accent-primary), #818cf8)',
                color:           accepted ? '#fff' : accepting ? 'var(--text-muted)' : '#fff',
                boxShadow:       accepted || accepting ? 'none' : '0 2px 12px rgba(99,102,241,0.3)',
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
                gap:             8,
                transition:      'all 0.2s',
              }}
            >
              {accepted && <CheckCircle2 size={14} />}
              {accepting && (
                <span style={{
                  width:           12,
                  height:          12,
                  borderRadius:    '50%',
                  border:          '2px solid var(--accent-primary)',
                  borderTopColor:  'transparent',
                  display:         'inline-block',
                  animation:       'cw-spin 0.7s linear infinite',
                }} />
              )}
              {accepted
                ? 'Consent recorded — loading dashboard…'
                : accepting
                  ? 'Recording consent…'
                  : `I Accept — Privacy Policy v${currentVersion}`
              }
            </button>

            {/* Delete flow */}
            {!showDelete ? (
              <button
                onClick={() => setShowDelete(true)}
                style={{
                  width:           '100%',
                  padding:         '9px',
                  fontSize:        11,
                  fontWeight:      500,
                  borderRadius:    'var(--radius-sm)',
                  border:          '1px solid var(--border-default)',
                  backgroundColor: 'transparent',
                  color:           'var(--text-muted)',
                  cursor:          'pointer',
                  fontFamily:      'var(--font-sans)',
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'center',
                  gap:             6,
                }}
              >
                <Trash2 size={11} />
                I do not consent — Delete my account
              </button>
            ) : (
              <div style={{
                padding:         '14px',
                borderRadius:    'var(--radius-sm)',
                backgroundColor: 'var(--danger-dim)',
                border:          '1px solid var(--danger-border)',
                display:         'flex',
                flexDirection:   'column',
                gap:             10,
              }}>
                <p style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize:   12,
                  fontWeight: 700,
                  color:      'var(--danger)',
                  margin:     0,
                }}>
                  Submit an account deletion request
                </p>
                <p style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize:   11,
                  color:      'var(--text-muted)',
                  margin:     0,
                  lineHeight: 1.6,
                }}>
                  Your data will be permanently erased within 45 days after admin approval. Type{' '}
                  <strong style={{ color: 'var(--text-secondary)' }}>DELETE</strong> to confirm.
                </p>
                <input
                  value={deleteTyped}
                  onChange={e => setDeleteTyped(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  autoFocus
                  style={{
                    padding:         '8px 12px',
                    fontSize:        12,
                    borderRadius:    'var(--radius-sm)',
                    border:          '1px solid var(--danger-border)',
                    backgroundColor: 'var(--bg-card)',
                    color:           'var(--text-primary)',
                    fontFamily:      'var(--font-mono)',
                    outline:         'none',
                    width:           '100%',
                    boxSizing:       'border-box',
                  }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => { setShowDelete(false); setDeleteTyped(''); }}
                    style={{
                      flex:            1,
                      padding:         '8px',
                      fontSize:        11,
                      fontWeight:      600,
                      borderRadius:    'var(--radius-sm)',
                      border:          '1px solid var(--border-default)',
                      backgroundColor: 'var(--bg-elevated)',
                      color:           'var(--text-muted)',
                      cursor:          'pointer',
                      fontFamily:      'var(--font-sans)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleteTyped !== 'DELETE' || deleting}
                    style={{
                      flex:            1,
                      padding:         '8px',
                      fontSize:        11,
                      fontWeight:      700,
                      borderRadius:    'var(--radius-sm)',
                      border:          '1px solid var(--danger-border)',
                      backgroundColor: 'var(--danger-dim)',
                      color:           'var(--danger)',
                      cursor:          deleteTyped !== 'DELETE' || deleting ? 'not-allowed' : 'pointer',
                      opacity:         deleteTyped !== 'DELETE' ? 0.45 : 1,
                      fontFamily:      'var(--font-sans)',
                      display:         'flex',
                      alignItems:      'center',
                      justifyContent:  'center',
                      gap:             6,
                    }}
                  >
                    {deleting && (
                      <span style={{
                        width:          10,
                        height:         10,
                        borderRadius:   '50%',
                        border:         '1.5px solid var(--danger)',
                        borderTopColor: 'transparent',
                        display:        'inline-block',
                        animation:      'cw-spin 0.7s linear infinite',
                      }} />
                    )}
                    {deleting ? 'Submitting…' : 'Delete My Account'}
                  </button>
                </div>
              </div>
            )}

            <p style={{
              fontFamily: 'var(--font-sans)',
              fontSize:   10,
              color:      'var(--text-muted)',
              margin:     0,
              textAlign:  'center',
              lineHeight: 1.6,
              opacity:    0.65,
            }}>
              By accepting you agree to our Privacy Policy and Terms of Service.
              You can withdraw consent at any time from Profile → Privacy &amp; Data.
            </p>
          </div>
        </div>
      </div>

      <style>{`@keyframes cw-spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
